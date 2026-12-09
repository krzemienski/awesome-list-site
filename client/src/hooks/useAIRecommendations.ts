import { useMutation } from "@tanstack/react-query";
import { apiRequest, ApiError, renewSessionToken } from "@/lib/queryClient";
import { useState, useEffect, useRef } from "react";
import { safeGetItem, safeSetItem, safeRemoveItem } from "@/lib/safeStorage";
import type {
  RecommendationExplanation,
  RecommendationFeedbackValue,
} from "@shared/recommendations";
import type { ResourceKind } from "@shared/resourceKinds-core";

export interface UserProfile {
  userId: string;
  preferredCategories: string[];
  skillLevel: 'beginner' | 'intermediate' | 'advanced';
  learningGoals: string[];
  preferredResourceTypes: string[];
  timeCommitment: 'daily' | 'weekly' | 'flexible';
  viewHistory: string[];
  bookmarks: string[];
  completedResources: string[];
  ratings: Record<string, number>;
}

export interface Resource {
  id: number;
  title: string;
  url: string;
  description: string;
  category?: string;
  subcategory?: string;
  subSubcategory?: string;
  /** Public resource resolver fields used by ResourceCard badges. */
  kind?: ResourceKind | null;
  resolvedKind?: ResourceKind;
  metadata?: Record<string, unknown>;
}

export interface RecommendationResult {
  resource: Resource;
  confidence: number; // 0-100
  reason: string;
  type: 'ai_powered' | 'rule_based' | 'hybrid';
  score?: number;
  explanation: RecommendationExplanation;
  feedback: RecommendationFeedbackValue | null;
  personalized: boolean;
}

export interface RecommendationsResponse {
  recommendations: RecommendationResult[];
}

interface UseAIRecommendationsOptions {
  limit?: number;
  autoLoad?: boolean;
  cacheTime?: number;
  cacheUserId?: string;
  /** Inputs that shaped the results; stored with the device cache entry. */
  cacheFingerprint?: string;
}

const RECOMMENDATIONS_CACHE_PREFIX = "ai_recommendations_cache:";
const DEFAULT_CACHE_TIME = 5 * 60 * 1000;

/**
 * True when this device holds results younger than `cacheTime` that were
 * generated for exactly `fingerprint`. Read synchronously so a newly mounted
 * surface can decide not to ask the server again: every signed-in panel mount
 * used to POST, and those POSTs share the AI rate limit (10 per 15 minutes),
 * so ordinary navigation between Home, Profile and Recommendations ran into
 * "Too many AI requests" without a single model call.
 */
export function hasFreshRecommendationsCache(
  cacheUserId: string,
  fingerprint: string,
  cacheTime: number = DEFAULT_CACHE_TIME,
): boolean {
  const raw = safeGetItem(`${RECOMMENDATIONS_CACHE_PREFIX}${cacheUserId}`);
  if (!raw) return false;
  try {
    const parsed: unknown = JSON.parse(raw);
    return (
      isRecord(parsed)
      && parsed.fingerprint === fingerprint
      && typeof parsed.timestamp === "number"
      && Date.now() - parsed.timestamp < cacheTime
      && parseCachedRecommendations(raw) !== null
    );
  } catch {
    return false;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isRecommendationResult(value: unknown): value is RecommendationResult {
  if (!isRecord(value) || !isRecord(value.resource)) return false;
  return (
    typeof value.resource.id === "number"
    && typeof value.resource.title === "string"
    && typeof value.resource.url === "string"
    && typeof value.confidence === "number"
    && typeof value.reason === "string"
  );
}

function normalizeRecommendationsResponse(raw: unknown): RecommendationsResponse {
  if (Array.isArray(raw)) {
    return {
      recommendations: raw.filter(isRecommendationResult),
    };
  }
  if (!isRecord(raw)) return { recommendations: [] };
  return {
    recommendations: Array.isArray(raw.recommendations)
      ? raw.recommendations.filter(isRecommendationResult)
      : [],
  };
}

function parseCachedRecommendations(
  raw: string,
): { data: RecommendationsResponse; timestamp: number } | null {
  const parsed: unknown = JSON.parse(raw);
  if (
    !isRecord(parsed)
    || typeof parsed.timestamp !== "number"
    || !isRecord(parsed.data)
  ) {
    return null;
  }
  return {
    data: normalizeRecommendationsResponse(parsed.data),
    timestamp: parsed.timestamp,
  };
}

// Main hook for AI recommendations
export function useAIRecommendations(
  userProfile?: UserProfile,
  options: UseAIRecommendationsOptions = {}
) {
  const {
    limit = 10,
    autoLoad = false,
    cacheTime = DEFAULT_CACHE_TIME,
    cacheUserId,
    cacheFingerprint,
  } = options;
  const [localCache, setLocalCache] = useState<RecommendationsResponse | null>(null);
  const [isStale, setIsStale] = useState(false);
  const [isFromCache, setIsFromCache] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);
  const cacheKey = `${RECOMMENDATIONS_CACHE_PREFIX}${cacheUserId ?? userProfile?.userId ?? 'anonymous'}`;

  // Fetch recommendations mutation
  const recommendationsMutation = useMutation({
    // The panel shows "Waiting for connection…" while paused, so keep the
    // pause-and-resume behaviour the global default no longer has.
    networkMode: "online",
    mutationFn: async ({
      profile,
      forceRefresh = false,
      useAI = false,
    }: {
      profile?: UserProfile;
      forceRefresh?: boolean;
      useAI?: boolean;
    }): Promise<RecommendationsResponse> => {
      const url = `/api/recommendations?limit=${limit}${forceRefresh ? '&refresh=true' : ''}`;
      const finalProfile = profile ?? userProfile;
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 20_000);

      try {
        // Authenticated profile fields are ignored by the server except as the
        // signal to use POST; saved account preferences remain authoritative.
        const send = () =>
          finalProfile
            ? apiRequest(url, {
                method: 'POST',
                body: JSON.stringify(useAI ? { useAI: true } : {}),
                signal: controller.signal,
              })
            : apiRequest(url, { method: 'GET', signal: controller.signal });
        // C6-V2-06: the first request after a reconnect can carry an expired
        // Clerk token and 401. Renew the session and ask once more instead of
        // leaving "latest refresh failed" until the user presses Try again.
        const raw: unknown = await send().catch(async (error) => {
          if (error instanceof ApiError && error.status === 401 && (await renewSessionToken())) {
            return send();
          }
          throw error;
        });

        return normalizeRecommendationsResponse(raw);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          // Only promise saved results when there are some on screen; a first
          // load that times out has nothing to fall back on.
          throw new Error(
            localCache
              ? 'Recommendation refresh timed out. Your saved results are still available.'
              : 'Recommendations took too long to load. Please try again.',
          );
        }
        throw error;
      } finally {
        window.clearTimeout(timeout);
      }
    },
    onSuccess: (data) => {
      setLocalCache(data);
      setIsStale(false);
      setIsFromCache(false);
      setLastUpdatedAt(Date.now());
      if (typeof window !== 'undefined') {
        safeSetItem(cacheKey, JSON.stringify({
          data,
          timestamp: Date.now(),
          fingerprint: cacheFingerprint,
        }));
      }
    }
  });

  // A stale user-scoped cache is still useful: render it immediately, label it,
  // and refresh in the background rather than replacing the panel with blanks.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setLocalCache(null);
    setLastUpdatedAt(null);
    setIsStale(false);
    setIsFromCache(false);
    const cached = safeGetItem(cacheKey);
    if (cached) {
      try {
        const parsed = parseCachedRecommendations(cached);
        if (parsed) {
          setLocalCache(parsed.data);
          setLastUpdatedAt(parsed.timestamp);
          setIsStale(Date.now() - parsed.timestamp >= cacheTime);
          setIsFromCache(true);
        } else {
          safeRemoveItem(cacheKey);
        }
      } catch {
        safeRemoveItem(cacheKey);
      }
    }
  }, [cacheKey, cacheTime]);

  // Keep concurrently mounted recommendation surfaces' cached feedback in
  // sync. The panel controls immediate visibility for every removing value.
  // Only "hidden" is removed from this local list; its position is retained
  // so the toast's Undo (feedback cleared) can put the card back in place.
  const hiddenCardsRef = useRef(new Map<number, { recommendation: RecommendationResult; index: number }>());

  useEffect(() => {
    const handleFeedbackSaved = (event: Event) => {
      const detail = (event as CustomEvent<{
        resourceId?: unknown;
        feedback?: unknown;
      }>).detail;
      if (typeof detail?.resourceId !== "number") return;
      const resourceId = detail.resourceId;
      setLocalCache((current) => {
        if (!current) return current;
        if (detail.feedback === "hidden") {
          const index = current.recommendations.findIndex(
            (recommendation) => recommendation.resource.id === resourceId,
          );
          if (index === -1) return current;
          hiddenCardsRef.current.set(resourceId, {
            recommendation: current.recommendations[index],
            index,
          });
          return {
            ...current,
            recommendations: current.recommendations.filter(
              (_, i) => i !== index,
            ),
          };
        }
        const hidden = hiddenCardsRef.current.get(resourceId);
        if (hidden && detail.feedback == null) {
          hiddenCardsRef.current.delete(resourceId);
          if (current.recommendations.some((r) => r.resource.id === resourceId)) return current;
          const recommendations = [...current.recommendations];
          recommendations.splice(
            Math.min(hidden.index, recommendations.length),
            0,
            { ...hidden.recommendation, feedback: null },
          );
          return { ...current, recommendations };
        }
        return {
          ...current,
          recommendations: current.recommendations.map((recommendation) =>
            recommendation.resource.id === resourceId
              ? {
                  ...recommendation,
                  feedback:
                    typeof detail.feedback === "string"
                      ? detail.feedback as RecommendationFeedbackValue
                      : null,
                }
              : recommendation,
          ),
        };
      });
    };
    window.addEventListener("recommendation-feedback-saved", handleFeedbackSaved);
    return () => {
      window.removeEventListener(
        "recommendation-feedback-saved",
        handleFeedbackSaved,
      );
    };
  }, []);

  useEffect(() => {
    if (autoLoad && userProfile && !localCache && !recommendationsMutation.isPending) {
      recommendationsMutation.mutate({ profile: userProfile });
    }
  }, [autoLoad, userProfile, localCache, recommendationsMutation]);

  const recommendations =
    localCache?.recommendations
    ?? recommendationsMutation.data?.recommendations
    ?? [];

  return {
    // Data
    recommendations,
    
    // Actions
    generateRecommendations: (profile?: UserProfile) =>
      recommendationsMutation.mutate({ profile }),
    generateRecommendationsAsync: (profile?: UserProfile) =>
      recommendationsMutation.mutateAsync({ profile }),
    refreshRecommendations: (profile?: UserProfile, useAI = false) =>
      recommendationsMutation.mutate({ profile, forceRefresh: true, useAI }),
    clearCache: () => {
      setLocalCache(null);
      setIsStale(false);
      setIsFromCache(false);
      setLastUpdatedAt(null);
      if (typeof window !== 'undefined') {
        safeRemoveItem(cacheKey);
      }
    },
    
    // State
    isLoading: recommendationsMutation.isPending,
    // Offline, React Query pauses the request instead of failing it; it
    // resumes on reconnect. Surfaces explain the wait instead of spinning.
    isPaused: recommendationsMutation.isPaused,
    isError: recommendationsMutation.isError,
    error: recommendationsMutation.error,
    isSuccess: recommendationsMutation.isSuccess || recommendations.length > 0,
    hasUsefulResults: recommendations.length > 0,
    isStale,
    isFromCache,
    lastUpdatedAt,
    
    // Utils
    reset: recommendationsMutation.reset,
  };
}
