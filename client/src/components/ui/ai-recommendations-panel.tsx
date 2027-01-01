import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { focusElement, focusPageHeading, handoffFocusOnUnmount } from "@/hooks/focus-handoff";
import {
  AlertCircle,
  EyeOff,
  RefreshCw,
  Sparkles,
  Target,
  WifiOff,
  Zap,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { REMOVING_FEEDBACK_LABELS, isRemovingFeedback } from "@/components/ui/recommendation-feedback";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import RecommendationCard from "@/components/ai/RecommendationCard";
import { hasFreshRecommendationsCache, useAIRecommendations } from "@/hooks/useAIRecommendations";
import {
  useRecommendationFeedback,
  useRecommendationFeedbackStates,
} from "@/hooks/useRecommendationFeedback";
import { useLearningPreferences } from "@/hooks/use-learning-preferences";
import { useUserProfile } from "@/hooks/use-user-profile";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import type { Resource } from "@/types/awesome-list";
import {
  DEFAULT_LEARNING_PREFERENCES,
  LEARNING_FORMAT_OPTIONS,
  LEARNING_GOAL_OPTIONS,
  TIME_COMMITMENT_OPTIONS,
  hasMeaningfulLearningPreferences,
} from "@shared/onboarding-values";
import type { RecommendationFeedbackValue } from "@shared/recommendations";
import { describeLoadError } from "@/lib/apiError";
import {
  trackRecommendationRestored,
  trackRecommendationSignInClicked,
  trackRecommendationsRefreshed,
  trackRecommendationsViewed,
} from "@/lib/analytics-recommendations";
import { RetryButton } from "@/components/layout/StatePanel";

interface AIRecommendationsPanelProps {
  resources?: Resource[];
  showHeader?: boolean;
  /** Holds room for the results while they load; one screen once there are none. */
  bodyClassName?: string;
}

export default function AIRecommendationsPanel({
  showHeader = true,
  bodyClassName = "",
}: AIRecommendationsPanelProps) {
  const { user, isAuthenticated, isAuthPending: authLoading } = useAuth();
  const { toast } = useToast();
  const { userProfile: localProfile, isLoaded: localProfileLoaded } = useUserProfile();
  const { preferences, isLoading: preferencesLoading } = useLearningPreferences();
  const {
    data: feedbackStatesData,
    isError: feedbackStatesError,
    isLoading: feedbackStatesLoading,
    refetch: refetchFeedbackStates,
  } = useRecommendationFeedbackStates(user?.id, isAuthenticated);
  const feedbackStates = feedbackStatesData ?? [];
  const { recordFeedbackAsync, isLoading: isRestoring } = useRecommendationFeedback();
  const [locallyHidden, setLocallyHidden] = useState<Set<number>>(new Set());
  // C6-V2-04: where keyboard focus goes once Hide / Restore unmounts the
  // control that had it (resource ids in preference order).
  const hideFocusRef = useRef<number[] | null>(null);
  const restoreFocusRef = useRef<number[] | null>(null);

  const hasSavedPreferences = isAuthenticated && hasMeaningfulLearningPreferences(preferences);
  const effectiveProfile = useMemo(
    () => ({
      userId: user?.id ?? localProfile.userId,
      preferredCategories:
        preferences?.preferredCategories
        ?? DEFAULT_LEARNING_PREFERENCES.preferredCategories,
      skillLevel:
        preferences?.skillLevel ?? DEFAULT_LEARNING_PREFERENCES.skillLevel,
      learningGoals:
        preferences?.learningGoals ?? DEFAULT_LEARNING_PREFERENCES.learningGoals,
      preferredResourceTypes:
        preferences?.preferredResourceTypes
        ?? DEFAULT_LEARNING_PREFERENCES.preferredResourceTypes,
      timeCommitment:
        preferences?.timeCommitment ?? DEFAULT_LEARNING_PREFERENCES.timeCommitment,
      viewHistory: localProfile.viewHistory,
      bookmarks: localProfile.bookmarks,
      completedResources: localProfile.completedResources,
      ratings: localProfile.ratings,
    }),
    [user?.id, localProfile, preferences],
  );

  const generationKey = JSON.stringify({
    userId: effectiveProfile.userId,
    categories: effectiveProfile.preferredCategories,
    skill: effectiveProfile.skillLevel,
    goals: effectiveProfile.learningGoals,
    formats: effectiveProfile.preferredResourceTypes,
    time: effectiveProfile.timeCommitment,
  });

  const {
    generateRecommendations,
    refreshRecommendations,
    recommendations,
    isLoading,
    isPaused,
    isError,
    error,
    isSuccess,
    hasUsefulResults,
    isStale,
    isFromCache,
    lastUpdatedAt,
  } = useAIRecommendations(undefined, {
    limit: 10,
    cacheUserId: user?.id,
    cacheFingerprint: generationKey,
  });

  const generatedKeyRef = useRef<string | null>(null);
  const [reusedKey, setReusedKey] = useState<string | null>(null);

  useEffect(() => {
    if (
      authLoading
      || !localProfileLoaded
      || (isAuthenticated && preferencesLoading)
      || !effectiveProfile.userId
      || generatedKeyRef.current === generationKey
    ) {
      return;
    }
    // A surface mounting right after another one (Home → Profile →
    // Recommendations) reuses this device's fresh results for the same
    // profile instead of spending another rate-limited AI request; stale
    // results still refresh in the background, and Refresh always asks.
    const cacheOwner = user?.id;
    const reuseFreshCache =
      generatedKeyRef.current === null
      && isAuthenticated
      && typeof cacheOwner === "string"
      && hasFreshRecommendationsCache(cacheOwner, generationKey);
    generatedKeyRef.current = generationKey;
    if (reuseFreshCache) return setReusedKey(generationKey);
    generateRecommendations(isAuthenticated ? effectiveProfile : undefined);
  }, [
    authLoading,
    isAuthenticated,
    localProfileLoaded,
    preferencesLoading,
    effectiveProfile,
    generationKey,
    generateRecommendations,
    user?.id,
  ]);

  const goalLabels = useMemo(
    () => new Map(LEARNING_GOAL_OPTIONS.map((option) => [option.value, option.label])),
    [],
  );
  const formatLabels = useMemo(
    () => new Map(LEARNING_FORMAT_OPTIONS.map((option) => [option.value, option.label])),
    [],
  );
  const timeLabel = TIME_COMMITMENT_OPTIONS.find((option) => option.value === effectiveProfile.timeCommitment)?.label;

  const authoritativeExcludedIds = new Set(
    feedbackStates
      .filter((state) => isRemovingFeedback(state.feedback))
      .map((state) => state.resourceId),
  );
  // C6-V2-06: cached cards are only held back until hidden choices are known
  // at least once. A later failed re-check (e.g. around a reconnect) keeps the
  // last known choices, so the saved cards stay on screen instead of vanishing.
  const canRenderRecommendations =
    !isFromCache || (feedbackStatesData !== undefined) || (!feedbackStatesLoading && !feedbackStatesError);
  const visibleRecommendations = canRenderRecommendations
    ? recommendations.filter(
        (recommendation) =>
          !locallyHidden.has(recommendation.resource.id)
          && !authoritativeExcludedIds.has(recommendation.resource.id),
      )
    : [];
  const hiddenStates = feedbackStates.filter((state) => isRemovingFeedback(state.feedback) && state.resource);

  // One view per panel load: a fresh device cache reused without a request,
  // a finished request (including an empty result), or saved results kept
  // after a failed refresh. A stale cache, or an empty one about to be asked
  // again, waits for that request.
  const viewTrackedRef = useRef(false);
  const resultsSettled =
    !authLoading
    && !isLoading
    && canRenderRecommendations
    && (isFromCache ? isError || (!isStale && (recommendations.length > 0 || reusedKey === generationKey)) : isSuccess);
  const nothingToList = recommendations.length === 0 && (resultsSettled || isError);
  useEffect(() => {
    if (!resultsSettled || viewTrackedRef.current) return;
    viewTrackedRef.current = true;
    trackRecommendationsViewed({
      recommendationCount: visibleRecommendations.length,
      signedIn: isAuthenticated,
      fromCache: isFromCache,
    });
  }, [resultsSettled, visibleRecommendations.length, isAuthenticated, isFromCache]);

  useEffect(() => {
    const candidates = hideFocusRef.current;
    if (!candidates) return;
    hideFocusRef.current = null;
    for (const id of candidates) {
      const summary = document.querySelector<HTMLElement>(
        `[data-testid="recommendation-explanation-${id}"] > summary`,
      );
      if (focusElement(summary)) return;
    }
    if (!focusElement(document.querySelector<HTMLElement>('[data-testid="recommendations-list"] h2'))) {
      focusPageHeading();
    }
  }, [visibleRecommendations.length]);

  useEffect(() => {
    const candidates = restoreFocusRef.current;
    if (!candidates) {
      // The hidden list opens above the cards and can push the focused one off screen.
      const focused = document.activeElement?.closest('[data-testid="recommendations-list"]') && document.activeElement;
      if (focused) void focused.scrollIntoView({ block: "nearest" });
      return;
    }
    restoreFocusRef.current = null;
    for (const id of candidates) {
      if (focusElement(document.querySelector<HTMLElement>(`[data-testid="restore-hidden-${id}"]`))) return;
    }
    focusPageHeading();
  }, [hiddenStates.length]);

  const handleFeedbackChange = (
    resourceId: number,
    feedback: RecommendationFeedbackValue | null,
  ) => {
    if (
      isRemovingFeedback(feedback)
      && document.activeElement?.closest(`[data-testid^="recommendation-feedback-"]`)
    ) {
      const index = visibleRecommendations.findIndex((r) => r.resource.id === resourceId);
      hideFocusRef.current = [
        visibleRecommendations[index + 1]?.resource.id,
        visibleRecommendations[index - 1]?.resource.id,
      ].filter((id): id is number => id !== undefined);
    }
    setLocallyHidden((current) => {
      const next = new Set(current);
      if (isRemovingFeedback(feedback)) next.add(resourceId);
      else next.delete(resourceId);
      return next;
    });
  };

  const restoreHidden = async (resourceId: number) => {
    if (isRestoring) return; // aria-disabled: a restore is already saving
    const index = hiddenStates.findIndex((state) => state.resourceId === resourceId);
    const hadFocus = document.activeElement?.matches(`[data-testid="restore-hidden-${resourceId}"]`);
    if (hadFocus) {
      restoreFocusRef.current = [
        hiddenStates[index + 1]?.resourceId,
        hiddenStates[index - 1]?.resourceId,
      ].filter((id): id is number => id !== undefined);
    }
    try {
      await recordFeedbackAsync({ resourceId, feedback: null });
      trackRecommendationRestored(resourceId);
      setLocallyHidden((current) => {
        const next = new Set(current);
        next.delete(resourceId);
        return next;
      });
      toast({
        title: "Recommendation restored",
        description: "It can appear the next time recommendations are refreshed.",
      });
    } catch {
      restoreFocusRef.current = null;
      toast({
        title: "Couldn’t restore recommendation",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  // Anonymous visitors have no account: their refresh must hit the anon-safe
  // GET path (POST /api/recommendations is auth-gated and 401s). Passing no
  // profile makes the hook use GET; a profile forces the authed POST.
  const retry = (trigger: "refresh" | "retry" = "retry") => {
    if (isLoading) return; // aria-disabled: a refresh is already running
    trackRecommendationsRefreshed({
      trigger,
      signedIn: isAuthenticated,
      recommendationCount: visibleRecommendations.length,
    });
    // Only the Refresh button is an explicit request for the paid AI ranking.
    refreshRecommendations(
      isAuthenticated ? effectiveProfile : undefined,
      trigger === "refresh",
    );
  };

  // Same safe-return pattern the legacy /login redirect uses: only an internal
  // absolute path (not "//" or "/\") is carried back as redirect_url.
  const currentPath =
    typeof window !== "undefined"
      ? window.location.pathname + window.location.search
      : "/advanced";
  const signInHref = /^\/(?![/\\])/.test(currentPath)
    ? `/sign-in?redirect_url=${encodeURIComponent(currentPath)}`
    : "/sign-in";

  const refreshButton = (
    <Button
      type="button"
      variant="ghost"
      onClick={() => retry("refresh")}
      aria-disabled={isLoading}
      aria-busy={isLoading}
      data-testid="button-generate-recommendations"
    >
      <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
      {isPaused
        ? "Waiting for connection…"
        : isLoading
          ? "Refreshing…"
          : isAuthenticated
            ? "Refresh with AI"
            : "Refresh recommendations"}
    </Button>
  );

  /**
   * Task #379 (uxv2-11): guests used to meet two stacked explanations of what
   * they could not do — the header card and this one — before a single
   * recommendation. Signed-in visitors keep it above the list, because it
   * summarises the profile driving the results and is where they change it.
   * Guests get a compact version after the list instead, so the useful part
   * comes first.
   */
  const preferenceCard = (
    <Card className="no-print">
      <CardHeader>
        <CardTitle className="text-lg">
          {hasSavedPreferences
            ? "Using your saved learning profile"
            : "Using your account activity"}
        </CardTitle>
        <CardDescription>
          {hasSavedPreferences
            ? "These results use your saved topics, goals, formats, skill level, and available time."
            : "Add learning preferences for more precise matches. Existing activity and feedback still shape your results."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {hasSavedPreferences ? (
          <div className="flex flex-wrap gap-2" data-testid="active-preference-summary">
            <Badge variant="secondary">{effectiveProfile.skillLevel}</Badge>
            {effectiveProfile.preferredCategories.map((category) => (
              <Badge key={category} variant="outline">{category}</Badge>
            ))}
            {effectiveProfile.learningGoals.map((goal) => (
              <Badge key={goal} variant="outline">
                {goalLabels.get(goal) ?? goal}
              </Badge>
            ))}
            {effectiveProfile.preferredResourceTypes.map((format) => (
              <Badge key={format} variant="outline">
                {formatLabels.get(format) ?? format}
              </Badge>
            ))}
            {timeLabel ? (
              <Badge variant="outline" data-testid="active-preference-time">{timeLabel}</Badge>
            ) : null}
          </div>
        ) : null}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button asChild variant="outline">
            <Link href="/settings#learning-preferences">
              {hasSavedPreferences
                ? "Edit learning preferences"
                : "Choose learning preferences"}
            </Link>
          </Button>
          {refreshButton}
        </div>
      </CardContent>
    </Card>
  );

  const guestFooterCard = (
    <Card className="no-print">
      <CardContent className="flex flex-col gap-3 p-6 sm:flex-row sm:flex-wrap sm:items-center">
        <p className="min-w-0 flex-1 text-sm text-muted-foreground">
          These picks are popularity-based. Sign in to tailor them to your topics,
          goals, and activity.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button asChild variant="outline">
            <Link
              href={signInHref}
              data-testid="link-sign-in-personalize"
              onClick={() => trackRecommendationSignInClicked("panel_footer")}
            >
              Sign in to personalize
            </Link>
          </Button>
          {refreshButton}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {showHeader ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              {isAuthenticated ? "Personalized Recommendations" : "Popular Recommendations"}
            </CardTitle>
            <CardDescription>
              {isAuthenticated
                ? "Account preferences, learning activity, and your feedback shape these picks."
                : "Popular picks from across the catalog. Sign in to personalize them with your preferences and activity."}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}

      <div className={`space-y-6 ${bodyClassName && nothingToList ? "min-h-screen" : bodyClassName}`} data-testid="recommendations-body">
      {isAuthenticated ? preferenceCard : null}

      {hiddenStates.length > 0 ? (
        <details className="no-print rounded-lg border bg-card p-4">
          {/* Inline content only: an inline-flex wrapper is one atomic box, which
              drops below the disclosure triangle when the label wraps. */}
          <summary className="cursor-pointer font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-lg:min-h-11 max-lg:py-2.5">
            <EyeOff className="mr-2 inline h-4 w-4 align-text-bottom" />
            Hidden and dismissed recommendations ({hiddenStates.length})
          </summary>
          <ul className="mt-3 space-y-2">
            {hiddenStates.map((state) => (
              <li
                key={state.resourceId}
                className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="min-w-0 break-words text-sm font-medium">
                  {state.resource?.title}
                  <Badge variant="secondary" className="ml-2 align-middle">
                    {REMOVING_FEEDBACK_LABELS[state.feedback]}
                  </Badge>
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  aria-disabled={isRestoring}
                  aria-busy={isRestoring}
                  aria-label={`Restore: ${state.resource?.title ?? "recommendation"}`}
                  onClick={() => void restoreHidden(state.resourceId)}
                  data-testid={`restore-hidden-${state.resourceId}`}
                >
                  Restore
                </Button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {feedbackStatesError && !canRenderRecommendations ? (
        <Alert live="polite">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Saved feedback is temporarily unavailable</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>
              Saved cards are paused until hidden choices can be checked, so no
              dismissed resource is shown by mistake.
            </p>
            <RetryButton label="Try again" onRetry={() => void refetchFeedbackStates()} />
          </AlertDescription>
        </Alert>
      ) : null}

      {isFromCache && feedbackStatesLoading ? (
        <Card aria-busy="true" data-testid="feedback-sync-state">
          <CardContent className="flex items-center gap-3 p-4 text-sm text-muted-foreground">
            <RefreshCw className="h-4 w-4 animate-spin" />
            Syncing saved recommendation choices…
          </CardContent>
        </Card>
      ) : null}

      {(isStale || (isError && hasUsefulResults)) && visibleRecommendations.length > 0 ? (
        <Alert data-testid="stale-recommendations-state" live="polite">
          <RefreshCw className="h-4 w-4" />
          <AlertTitle>Showing your last useful recommendations</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>
              {isError
                ? "The latest refresh failed, so these saved results were kept."
                : "These saved results may be out of date."}
              {lastUpdatedAt
                ? ` Last updated ${new Date(lastUpdatedAt).toLocaleString()}.`
                : ""}
            </p>
            <RetryButton label="Try again" onRetry={() => retry()} />
          </AlertDescription>
        </Alert>
      ) : null}

      {isPaused ? (
        <Alert data-testid="offline-refresh-state" live="polite">
          <WifiOff className="h-4 w-4" />
          <AlertTitle>You’re offline</AlertTitle>
          <AlertDescription>
            {hasUsefulResults
              ? "Your refresh will finish when you reconnect. The recommendations below are your saved results."
              : "Recommendations will load when you reconnect."}
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Also before the first request starts; offline has its own message alone. */}
      {!isPaused && !isError && !hasUsefulResults && !resultsSettled && canRenderRecommendations ? (
        <Card data-testid="loading-state">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 animate-pulse text-primary" />
              Building your recommendations…
            </CardTitle>
            <CardDescription>
              {isAuthenticated
                ? "Matching saved preferences and feedback with catalog resources."
                : "Finding popular resources from across the catalog."}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="space-y-3 rounded-lg border p-4">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {isError && !hasUsefulResults ? (
        <Alert variant="destructive" data-testid="error-state">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Recommendations couldn’t load</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>{describeLoadError(error)}</p>
            <RetryButton label="Try again" onRetry={() => retry()} />
          </AlertDescription>
        </Alert>
      ) : null}

      {visibleRecommendations.length > 0 ? (
        <section className="space-y-4" data-testid="recommendations-list">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <Target className="h-5 w-5 text-primary" />
              {isAuthenticated
                ? "Your personalized recommendations"
                : "Popular recommendations"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {isAuthenticated
                ? `${visibleRecommendations.length} resources selected from real profile and catalog signals.`
                : `${visibleRecommendations.length} popular resources from across the catalog. Sign in to personalize them.`}
            </p>
          </div>
          <div className="grid items-stretch gap-4 md:grid-cols-2">
            {visibleRecommendations.map((recommendation, index) => (
              <RecommendationCard
                key={recommendation.resource.id}
                className="min-w-0"
                position={index + 1}
                recommendationType={recommendation.type}
                signedIn={isAuthenticated}
                resource={{
                  id: String(recommendation.resource.id),
                  name: recommendation.resource.title,
                  url: recommendation.resource.url,
                  description: recommendation.resource.description,
                  category: recommendation.resource.category ?? "Catalog",
                  tags: [
                    recommendation.resource.subcategory,
                    recommendation.resource.subSubcategory,
                  ].filter((value): value is string => Boolean(value)),
                  confidence: recommendation.confidence,
                  isAIBased: recommendation.type === "ai_powered",
                  personalized: recommendation.personalized !== false,
                  explanation: recommendation.explanation ?? {
                    summary: recommendation.reason,
                    signals: [],
                  },
                  feedback: recommendation.feedback,
                }}
                onFeedbackChange={(feedback) =>
                  handleFeedbackChange(recommendation.resource.id, feedback)
                }
              />
            ))}
          </div>
        </section>
      ) : null}

      {!isAuthenticated && visibleRecommendations.length > 0 ? guestFooterCard : null}

      {resultsSettled && !isError && recommendations.length === 0 ? (
        <Alert data-testid="no-recommendations" live="polite">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>No unseen recommendations right now</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>
              {isAuthenticated
                ? "Restore hidden items, update your preferences, or try again to look for new catalog matches."
                : "Try again to look for new catalog matches, or sign in to personalize these picks with your preferences and activity."}
            </p>
            {isAuthenticated ? (
              <Button type="button" size="sm" variant="outline" onClick={(e) => { handoffFocusOnUnmount(e.currentTarget); retry(); }}>
                Try again
              </Button>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button type="button" size="sm" variant="outline" onClick={(e) => { handoffFocusOnUnmount(e.currentTarget); retry(); }}>
                  Try again
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link
                    href={signInHref}
                    data-testid="link-sign-in-empty-state"
                    onClick={() => trackRecommendationSignInClicked("panel_empty_state")}
                  >
                    Sign in to personalize
                  </Link>
                </Button>
              </div>
            )}
          </AlertDescription>
        </Alert>
      ) : null}
      </div>
    </div>
  );
}