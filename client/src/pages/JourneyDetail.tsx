import { useAuthAction } from "@/hooks/useAuthAction";
import StatePanel, { RetryButton } from "@/components/layout/StatePanel";
import { useEffect, useRef } from "react";
import { handoffFocusOnUnmount } from "@/hooks/focus-handoff";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation, useSearch, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  BookOpen, 
  Clock, 
  Award, 
  ArrowLeft, 
  Play, 
  CheckCircle2, 
  ExternalLink,
  Trophy,
  AlertCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest, ApiError } from "@/lib/queryClient";
import { humanizeApiError } from "@/lib/apiError";
import { queryUnavailableReason } from "@/lib/query-availability";
import { scrollBehavior } from "@/lib/scroll-behavior";
import {
  trackJourneyStart,
  trackJourneyMilestone,
  trackJourneyStepComplete,
  trackJourneyStepUncomplete,
  trackJourneyComplete,
} from "@/lib/analytics";
import SEOHead from "@/components/layout/SEOHead";
import { isLogicalJourneyStepComplete, summarizeLogicalJourneySteps } from "@shared/journeyProgress";
import { journeySeoDescription } from "@shared/seo-templates";
import { parseRouteId } from "@shared/route-id";
import NotFound from "@/pages/not-found";
import "@/styles/pages/discovery-journeys.css";
import { apiFetch } from "@/lib/api-fetch";
import type { JourneyStepOrigin } from "@/lib/nav-history";

interface JourneyStep {
  id: number;
  journeyId: number;
  resourceId: number;
  stepNumber: number;
  title: string;
  description: string;
  isOptional: boolean;
  resource?: {
    id: number;
    title: string;
    url: string;
    description: string;
  };
}

interface Journey {
  id: number;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedDuration: string;
  icon: string;
  category: string;
  status: string;
  steps: JourneyStep[];
  progress?: UserProgress;
}

interface UserProgress {
  id: number;
  userId: string;
  journeyId: number;
  currentStepId: number | null;
  completedSteps: number[];
  startedAt: string;
  lastAccessedAt: string;
  completedAt: string | null;
}

function toggleStepIds(current: number[], stepIds: number[], completed: boolean): number[] {
  return completed
    ? Array.from(new Set([...current, ...stepIds]))
    : current.filter((sid) => !stepIds.includes(sid));
}

/** Optimistically flip one logical step's row ids in a cached journey. */
function applyOptimisticToggle(journey: Journey, stepIds: number[], completed: boolean): Journey {
  if (!journey.progress) return journey;
  const current = (journey.progress.completedSteps || []).map(Number);
  const next = toggleStepIds(current, stepIds, completed);
  return { ...journey, progress: { ...journey.progress, completedSteps: next } };
}
export default function JourneyDetail() {
  const { id } = useParams<{ id: string }>();
  // Journey ids are positive int4 integers; anything else is a not-found URL,
  // not a transient failure worth retrying (the API rejects it with 400).
  const isValidId = parseRouteId(id) !== null;
  const [location, setLocation] = useLocation();
  const search = useSearch();
  const { isAuthenticated, isAuthPending } = useAuth();
  const returnPath = search ? `${location}?${search}` : location;
  const loginHref = /^\/(?![/\\])/.test(returnPath)
    ? `/sign-in?redirect_url=${encodeURIComponent(returnPath)}`
    : "/sign-in";
  const { toast } = useToast();

  // Fetch journey details (includes progress if authenticated)
  const journeyQuery = useQuery<Journey>({
    queryKey: [`/api/journeys/${id}`],
    queryFn: async () => {
      const response = await apiFetch(`/api/journeys/${id}`);
      if (!response.ok) throw new ApiError(response.status, await response.text());
      return response.json();
    },
    enabled: isValidId,
  });
  const {
    data: journey,
    isLoading: journeyLoading,
    error: journeyFetchError,
    refetch: refetchJourney,
  } = journeyQuery;
  // C4-V2-02: a fetch started offline is paused (no data, no error); that is
  // not "Journey not found". Only a real 404/400 answer is a missing journey.
  const journeyMissing =
    journeyFetchError instanceof ApiError &&
    (journeyFetchError.status === 404 || journeyFetchError.status === 400);
  // A failed background refetch keeps the last loaded journey on screen; only
  // a first load with no data becomes the full-page unavailable state.
  const journeyUnavailable =
    journeyMissing || journey ? null : queryUnavailableReason(journeyQuery);

  // Task #330: logical step count (distinct stepNumbers) for funnel events —
  // the same accounting the server uses for stepCount, never raw row count.
  const totalLogicalSteps = new Set(
    (journey?.steps || []).map((s) => s.stepNumber),
  ).size;

  // A fresh enrollment also lands on this screen. Classify the first load
  // only, never an optimistic update, enrollment refetch or step toggle.
  const seenDetail = useRef<number>();
  useEffect(() => {
    if (!journey || seenDetail.current === journey.id || isAuthPending) return;
    seenDetail.current = journey.id;
    const progress = journey.progress;
    if (progress && ((progress.completedSteps?.length ?? 0) > 0 || Date.now() - Date.parse(progress.startedAt) > 60_000)) {
      trackJourneyMilestone("journey_returned", journey.id);
    }
  }, [journey, isAuthPending]);

  // Resume links target a logical stepNumber (not an underlying row id). The
  // element mounts after the journey query resolves, so perform the hash scroll
  // and keyboard focus here rather than relying on the browser's initial-load
  // anchor pass.
  useEffect(() => {
    if (!journey || !window.location.hash.startsWith("#step-")) return;
    const target = document.getElementById(window.location.hash.slice(1));
    if (!target) return;
    const frame = requestAnimationFrame(() => {
      target.scrollIntoView({ block: "start", behavior: scrollBehavior() });
      target.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
    // Keyed to journey identity and step count: a background refetch (new
    // object, same journey) must not scroll the reader back to the anchor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journey?.id, journey?.steps?.length]);

  // Start journey mutation
  const startJourneyMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(`/api/journeys/${id}/start`, {
        method: 'POST',
      });
    },
    onSuccess: (data: { created?: boolean }) => {
      // A stale detail tab can still show this button after another device
      // enrolled. Track only the UPSERT's server-authoritative creation flag.
      if (data.created) {
        trackJourneyStart({
          journeyId: String(id),
          journeyTitle: journey?.title ?? "",
          totalSteps: totalLogicalSteps,
        });
      }
      void queryClient.invalidateQueries({ queryKey: [`/api/journeys/${id}`] });
      void queryClient.invalidateQueries({ queryKey: ['/api/journeys'] });
      // NB-018 (run23): Profile's "My Journeys" card reads /api/user/journeys —
      // invalidate it too or it shows stale enrollment/progress until reload.
      void queryClient.invalidateQueries({ queryKey: ['/api/user/journeys'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/user/continue-learning'] });
      toast({
        title: "Ready for your first step",
        description: "Open a resource, then return here to mark the step complete.",
      });
    },
    onError: (error: Error) => {
      // Run21 R4-057: map raw "STATUS: body" / 500 stringification to friendly
      // copy — the internal error text never reaches the toast.
      toast({
        title: "Failed to Start Journey",
        description: humanizeApiError(error, "Something went wrong. Please try again."),
        variant: "destructive",
      });
    },
  });

  const startJourney = useAuthAction((button: HTMLButtonElement) => {
    if (!isAuthenticated) return setLocation(loginHref);
    if (startJourneyMutation.isPending || journey?.progress) return;
    handoffFocusOnUnmount(button, () =>
      document.querySelector<HTMLElement>('[data-testid^="card-step-"]'));
    startJourneyMutation.mutate();
  });

  // Mark step as complete mutation.
  // A logical step maps to up to 3 backend rows (one per linked resource, all
  // sharing the same stepNumber). The backend only sets completedAt once EVERY
  // non-optional row id is in completedSteps, so completing a logical step must
  // mark all of its row ids — otherwise the journey can never finalize.
  // NB-024/NB-059 (run24): latest desired toggle recorded while a PUT is in
  // flight; onSettled converges toward it with at most one follow-up PUT.
  const pendingDesiredRef = useRef(new Map<number, {
    stepIds: number[];
    completed: boolean;
    stepNumber: number;
    stepPosition: number;
  }>());
  const progressWriteInFlight = useRef(false);
  // Last server-confirmed completedSteps for the current write chain. A failed
  // write rolls back to this plus the still-queued intents; a per-mutation
  // cache snapshot cannot be used, because a queued step's optimistic flip is
  // already in the cache when its own mutation starts.
  const confirmedStepsRef = useRef<number[] | null>(null);

  // Run17 BUG-016: all row ids go in ONE PUT (stepIds + explicit completed
  // flag) instead of a sequential per-row PUT loop (3 writes per click).
  const completeStepMutation = useMutation({
    // stepNumber/stepPosition ride along for funnel events only — the API
    // payload stays { stepIds, completed }.
    mutationFn: async ({ stepIds, completed }: {
      stepIds: number[];
      completed: boolean;
      stepNumber: number;
      stepPosition: number;
    }) => {
      return await apiRequest(`/api/journeys/${id}/progress`, {
        method: 'PUT',
        body: JSON.stringify({ stepIds, completed }),
        headers: {
          'Content-Type': 'application/json',
        },
      });
    },
    // Run22 BUG-035: optimistic toggle — flip completedSteps in the cache
    // immediately (feedback well under 300ms instead of waiting ~1.4s for the
    // PUT + refetch), snapshot for rollback on a real failure.
    onMutate: async ({ stepIds, completed }: {
      stepIds: number[];
      completed: boolean;
      stepNumber: number;
      stepPosition: number;
    }) => {
      // (stepNumber/stepPosition are analytics-only; the cache flip below
      // operates purely on row ids.)
      await queryClient.cancelQueries({ queryKey: [`/api/journeys/${id}`] });
      const previous = queryClient.getQueryData<Journey>([`/api/journeys/${id}`]);
      if (previous?.progress) {
        queryClient.setQueryData<Journey>(
          [`/api/journeys/${id}`],
          applyOptimisticToggle(previous, stepIds, completed),
        );
      }
      return { previous };
    },
    onSuccess: (data, vars, context) => {
      const transition = data as {
        logicalStepBecameComplete?: boolean;
        firstStepBecameComplete?: boolean;
        journeyBecameComplete?: boolean;
        completedSteps?: unknown;
      };
      if (Array.isArray(transition.completedSteps)) {
        confirmedStepsRef.current = transition.completedSteps.map(Number);
        // A listing or resume link still points at the old step after a save.
        // Keep reload and Back on the next unfinished step without scrolling now.
        if (journey && window.location.pathname === `/journey/${id}` && /^#step-\d+$/.test(window.location.hash)) {
          const { nextStep } = summarizeLogicalJourneySteps(journey.steps, new Set(confirmedStepsRef.current));
          const url = new URL(window.location.href);
          url.hash = nextStep ? `step-${nextStep.stepNumber}` : "";
          window.history.replaceState(window.history.state, "", url);
        }
      } else if (confirmedStepsRef.current) {
        confirmedStepsRef.current = toggleStepIds(confirmedStepsRef.current, vars.stepIds, vars.completed);
      }
      // Task #232/#330: one funnel event per logical-step transition, never
      // per row id. The server serializes writes and reports the transition,
      // preventing duplicate events from stale tabs/retried idempotent PUTs.
      if (vars.completed && transition.logicalStepBecameComplete) {
        if (transition.firstStepBecameComplete) trackJourneyMilestone("journey_first_step_completed", Number(id));
        trackJourneyStepComplete({
          journeyId: String(id),
          journeyTitle: journey?.title ?? "",
          stepNumber: vars.stepNumber,
          stepPosition: vars.stepPosition,
          totalSteps: totalLogicalSteps,
          stepRowCount: vars.stepIds.length,
        });
      } else if (!vars.completed) {
        // Un-complete is not part of the GA4 funnel — catalog-only signal
        // (pre-existing event name preserved for dashboard continuity).
        trackJourneyStepUncomplete({
          journeyId: String(id),
          journeyTitle: journey?.title,
          stepNumber: vars.stepNumber,
          stepRowCount: vars.stepIds.length,
        });
      }
      // Completion is likewise server-authoritative rather than inferred from
      // a potentially stale cache snapshot.
      if (vars.completed && transition.journeyBecameComplete) {
        trackJourneyComplete({
          journeyId: String(id),
          journeyTitle: journey?.title ?? "",
          totalSteps: totalLogicalSteps,
        });
      }
      const { nextStep } = summarizeLogicalJourneySteps(journey?.steps ?? [], new Set(confirmedStepsRef.current ?? []));
      toast({
        title: transition.journeyBecameComplete ? "Journey complete!" : "Progress saved",
        description: transition.journeyBecameComplete
          ? `You finished all ${totalLogicalSteps} steps. You can revisit them any time.`
          : nextStep
            ? `Next is step ${nextStep.stepNumber}: ${nextStep.title}. Your place is kept in Continue Learning.`
            : "Your place is kept in Continue Learning.",
      });
    },
    onError: (error: Error, _vars, context) => {
      // Roll back the failed flip: start from the last server-confirmed
      // progress, then re-apply clicks that are still queued (they will be
      // sent by onSettled, so their optimistic state stays).
      const cached = queryClient.getQueryData<Journey>([`/api/journeys/${id}`]);
      const confirmed = confirmedStepsRef.current;
      let restored: Journey | undefined =
        cached?.progress && confirmed
          ? { ...cached, progress: { ...cached.progress, completedSteps: confirmed } }
          : context?.previous;
      if (restored) {
        for (const pending of pendingDesiredRef.current.values()) {
          restored = applyOptimisticToggle(restored, pending.stepIds, pending.completed);
        }
        queryClient.setQueryData([`/api/journeys/${id}`], restored);
      }
      // Run21 R4-057: friendly copy instead of raw server error stringification.
      toast({
        title: "Failed to Update Progress",
        description: humanizeApiError(error, "Something went wrong. Please try again."),
        variant: "destructive",
      });
    },
    onSettled: (_data, _error, vars) => {
      // B04: clicks that landed while this PUT was in flight are coalesced
      // per logical step (latest wins for the SAME step); drain them one
      // step at a time so clicks on DIFFERENT steps are never dropped.
      const desired = pendingDesiredRef.current.values().next().value;
      if (desired) {
        pendingDesiredRef.current.delete(desired.stepNumber);
        completeStepMutation.mutate(desired);
        return; // reconcile after the follow-up settles instead
      }
      progressWriteInFlight.current = false;
      // Reconcile with the server truth either way (completedAt, currentStepId).
      void queryClient.invalidateQueries({ queryKey: [`/api/journeys/${id}`] });
      void queryClient.invalidateQueries({ queryKey: ['/api/journeys'] });
      // NB-018 (run23): keep Profile's journeys card in sync with progress.
      void queryClient.invalidateQueries({ queryKey: ['/api/user/journeys'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/user/continue-learning'] });
    },
  });

  // NB-059/NB-060 (run18): single entry point for step toggles.
  // - NB-059: early-return while a PUT is in flight so rapid clicks can't fire
  //   duplicate PUTs (the buttons use aria-disabled, not the native disabled
  //   attribute, to avoid dropping focus to <body>).
  // - NB-060: when offline, tell the user immediately and DO NOT fire the
  //   mutation (no silent queue that surprises them with a toast on reconnect).
  const handleToggleStep = (
    stepIds: number[],
    completed: boolean,
    stepNumber: number,
    stepPosition: number,
  ) => {
    // NB-024/NB-059 (run24): a click during an in-flight PUT flips the cache
    // optimistically and records the desired final state; the mutation's
    // onSettled converges with one follow-up PUT (latest wins).
    if (progressWriteInFlight.current) {
      pendingDesiredRef.current.set(stepNumber, { stepIds, completed, stepNumber, stepPosition });
      const previous = queryClient.getQueryData<Journey>([`/api/journeys/${id}`]);
      if (previous?.progress) {
        queryClient.setQueryData<Journey>(
          [`/api/journeys/${id}`],
          applyOptimisticToggle(previous, stepIds, completed),
        );
      }
      return;
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      toast({
        title: "You're offline",
        description: "You're offline — change not saved. Reconnect and try again.",
        variant: "destructive",
      });
      return;
    }
    progressWriteInFlight.current = true;
    // No write is in flight, so the cache holds the server truth.
    const baseline = queryClient.getQueryData<Journey>([`/api/journeys/${id}`]);
    confirmedStepsRef.current = baseline?.progress
      ? (baseline.progress.completedSteps || []).map(Number)
      : null;
    completeStepMutation.mutate({ stepIds, completed, stepNumber, stepPosition });
  };

  if (journeyLoading) {
    return (
      <div className="journey-detail-page journey-detail-page--loading" aria-busy={true} aria-live="polite">
        {/* BUG-031 (run22): swap the head with the route — never leave the
            previous route's title/canonical up while the journey loads. */}
        <SEOHead title="Loading journey" description="Loading learning journey on Awesome Video." />
        <Skeleton className="journey-detail-skeleton__back" />
        <Skeleton className="journey-detail-skeleton__title" />
        <Skeleton className="journey-detail-skeleton__lede" />
        <div className="journey-detail-skeleton__steps">
          {Array(5).fill(0).map((_, i) => (
            <Skeleton key={i} className="journey-detail-skeleton__step" />
          ))}
        </div>
      </div>
    );
  }

  if (journeyUnavailable) {
    const offline = journeyUnavailable === "offline";
    return (
      <div className="journey-detail-page journey-detail-page--state" data-testid={`journey-${journeyUnavailable}`}>
        <SEOHead
          title="Journey unavailable"
          description="This learning journey could not be loaded."
          noindex
        />
        <StatePanel tone="error" label={offline ? "Offline" : "Error · unavailable"}
          title={offline ? "You’re offline" : "Couldn’t load this journey"} headingLevel={1} inline
          actions={<RetryButton onRetry={() => void refetchJourney()} testId="button-retry-journey" />}>
          {offline
            ? "This journey will load when your connection is back."
            : "Something went wrong while fetching the learning path. Please try again."}
        </StatePanel>
      </div>
    );
  }

  // A missing (or draft/archived — indistinguishable 404) journey gets the
  // shared not-found page, which owns the 404 head and dead-link telemetry.
  if (!journey) {
    return <NotFound suggestion={{ label: "Browse all journeys", href: "/journeys" }} />;
  }

  const isEnrolled = !!journey?.progress;
  const completedSteps = journey?.progress?.completedSteps || [];

  // The API stores up to 3 resource rows per logical step (same stepNumber).
  // Group them so each logical step renders once with all of its resources,
  // and so counts match the backend's logical stepCount.
  const logicalSteps = (() => {
    const map = new Map<number, {
      stepNumber: number;
      title: string;
      description: string;
      isOptional: boolean;
      rowIds: number[];
      rows: JourneyStep[];
      resources: NonNullable<JourneyStep["resource"]>[];
    }>();
    for (const s of journey?.steps || []) {
      let g = map.get(s.stepNumber);
      if (!g) {
        g = { stepNumber: s.stepNumber, title: s.title, description: s.description, isOptional: true, rowIds: [], rows: [], resources: [] };
        map.set(s.stepNumber, g);
      }
      g.rowIds.push(s.id);
      g.rows.push(s);
      g.isOptional = g.isOptional && s.isOptional;
      if (s.resource) g.resources.push(s.resource);
    }
    return Array.from(map.values()).sort((a, b) => a.stepNumber - b.stepNumber);
  })();

  const totalSteps = logicalSteps.length;
  const completedRowIds = new Set(completedSteps);
  const completedCount = logicalSteps.filter((g) =>
    isLogicalJourneyStepComplete(g.rows, completedRowIds),
  ).length;
  const progressPercent = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;
  const isCompleted = !!journey?.progress?.completedAt;
  const nextStep = logicalSteps.find(step => !isLogicalJourneyStepComplete(step.rows, completedRowIds));

  return (
    <div className="journey-detail-page">
      {/* BUG-035 (run27): mirror the server's ONE journey title template
          ("<Name> — Awesome Video") — the old "— Learning Journey" suffix
          survived the SERP clamp only for short names, so 2 of 5 journeys
          rendered a different template. */}
      <SEOHead
        title={journey.title}
        description={journeySeoDescription(journey.title, journey.description)}
      />
      
      {/* Back Button */}
      <Button 
        variant="ghost" 
        className="journey-detail__back"
        onClick={() => setLocation('/journeys')}
        data-testid="button-back-to-journeys"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Journeys
      </Button>

      {/* Journey Header */}
      <Card className="journey-detail-card journey-detail-card--hero">
        <CardHeader className="journey-detail-card__header">
          <div className="journey-detail-card__topline">
            <BookOpen
              className="journey-detail-card__icon"
              aria-hidden
              data-testid="icon-journey-header"
            />
            <div className="flex flex-col gap-2 items-end">
              <Badge 
                variant="outline"
                className={cn(
                  "journey-difficulty text-xs capitalize",
                  `journey-difficulty--${journey.difficulty}`,
                )}
                data-testid="badge-journey-difficulty"
              >
                <Award className="h-3 w-3 mr-1" />
                {journey.difficulty}
              </Badge>
              {isCompleted && (
                <Badge 
                  variant="outline"
                  className="journey-status journey-status--complete"
                  data-testid="badge-journey-completed"
                >
                  <Trophy className="h-3 w-3 mr-1" />
                  Completed
                </Badge>
              )}
            </div>
          </div>
          <h1 className="page-title journey-detail-card__title">{journey.title}</h1>
          <CardDescription className="journey-detail-card__description">{journey.description}</CardDescription>
        </CardHeader>

        <CardContent className="journey-detail-card__content">
          <div className="journey-detail-card__meta">
            <Badge variant="chip">
              <Clock className="h-3 w-3 mr-1" />
              {journey.estimatedDuration}
            </Badge>
            <Badge variant="chip">
              {journey.category}
            </Badge>
            <Badge variant="chip">
              {totalSteps} {totalSteps === 1 ? 'step' : 'steps'}
            </Badge>
          </div>

          {/* Progress Section */}
          {isEnrolled && (
            <>
              <Separator className="journey-detail-card__rule mb-6" />
              <div className="journey-detail-card__progress">
                <div className="journey-detail-card__progress-label">
                  {/* Run22 BUG-037: h2 — this section heading rendered before
                      the "Learning Path" h2, so an h3 here skipped a level. */}
                  <h2 className="text-sm font-semibold">Your Progress</h2>
                  <span className="journey-detail-card__progress-value">
                    {progressPercent}%
                  </span>
                </div>
                <Progress
                  value={progressPercent}
                  className="journey-detail-card__progress-bar h-3"
                  aria-label={`${journey.title} progress: ${progressPercent}%`}
                  data-testid="progress-bar-journey"
                />
                <p className="journey-detail-card__progress-copy">
                  {completedCount} of {totalSteps} steps completed
                </p>
                {isCompleted ? (
                  <p className="mt-3 font-medium" role="status">You finished this journey. <Link className="underline" href="/journeys">Explore another journey</Link></p>
                ) : nextStep ? (
                  <a className="inline-flex min-h-11 items-center underline font-medium" href={`#step-${nextStep.stepNumber}`}>
                    {completedCount ? "Continue" : "Begin"} with step {nextStep.stepNumber}: {nextStep.title}
                  </a>
                ) : null}
              </div>
            </>
          )}

          {/* Enroll Button */}
          {!isAuthenticated && !isAuthPending ? (
            <Alert live="off" className="journey-enroll-note mt-6">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="leading-7">
                {/* P1-08: canonical /sign-in with a redirect_url back to this
                    journey. A real link (not a button) so it opens in a new
                    tab; py-1 gives it a 24px hit area and leading-7 keeps it
                    from overlapping a wrapped neighbour line. */}
                Please{" "}
                <Link
                  href={loginHref}
                  className="underline font-medium py-1"
                  data-testid="button-login-journey"
                >
                  sign in
                </Link> to start this journey and track your progress.
              </AlertDescription>
            </Alert>
          ) : !isEnrolled && (
            <Button
              className="journey-detail-card__start mt-6"
              onClick={(event) => startJourney(event.currentTarget)}
              aria-disabled={startJourneyMutation.isPending}
              aria-busy={startJourneyMutation.isPending}
              data-testid="button-start-journey"
            >
              {startJourneyMutation.isPending ? (
                <>Starting Journey...</>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Start Journey
                </>
              )}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Journey Steps */}
      <div className="journey-syllabus" data-seo-section="journey-syllabus">
        <h2 className="journey-syllabus__title">Learning Path</h2>
        
        {logicalSteps.length > 0 ? (
          logicalSteps.map((step, index: number) => {
              const isStepCompleted = isLogicalJourneyStepComplete(
                step.rows,
                completedRowIds,
              );
              const isCurrentStep = isEnrolled && step === nextStep;

              return (
                <Card 
                  key={step.stepNumber}
                  id={`step-${step.stepNumber}`}
                  tabIndex={-1}
                  className={cn(
                    "journey-step-card scroll-mt-24",
                    isStepCompleted && "journey-step-card--complete",
                    isCurrentStep && !isStepCompleted && "journey-step-card--current"
                  )}
                  data-testid={`card-step-${step.stepNumber}`}
                >
                  <CardContent className="journey-step-card__content">
                    <div className="journey-step-card__layout">
                      {/* Step Number/Status */}
                      <div className={cn(
                        "journey-step-card__number",
                        isStepCompleted
                          ? "journey-step-card__number--complete"
                          : "journey-step-card__number--pending"
                      )}>
                        {isStepCompleted ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : (
                          step.stepNumber
                        )}
                      </div>

                      {/* Step Content */}
                      <div className="journey-step-card__body min-w-0">
                        <div className="journey-step-card__heading">
                          <div className="flex-1">
                            <h3 className="journey-step-card__title">
                              {step.title}
                              {step.isOptional && (
                                <Badge variant="chip" className="journey-step-card__optional ml-2 text-xs">
                                  Optional
                                </Badge>
                              )}
                            </h3>
                            {step.description && (
                              <p className="journey-step-card__description mb-3" data-seo-step-description>
                                {step.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {isCurrentStep && (
                          <p className="mb-3 text-sm font-medium">
                            {step.resources.length ? "Open a resource below, then return here. " : ""}
                            When you finish, choose Mark as Complete to save your place.
                          </p>
                        )}
                        {/* Resource Links */}
                        {step.rows.some(row => row.resourceId !== null && !row.resource) && (
                          <p className="text-sm text-muted-foreground mb-4">
                            Some resources in this step are no longer available. Your step progress is unchanged.
                          </p>
                        )}
                        {step.resources.length > 0 && (
                          <div className="journey-step-card__resources mb-4">
                            {step.resources.map((resource) => (
                              <div key={resource.id} className="journey-resource">
                                {/* Run3 audit R3-30: the resource title links to the
                                    internal detail page (keeps users in the journey
                                    flow); the external-link icon still opens the
                                    source site in a new tab. */}
                                <div className="flex items-center gap-1">
                                  <Link
                                    href={`/resource/${resource.id}`}
                                    state={{ journeyStep: { journeyId: journey.id, journeyTitle: journey.title, stepNumber: step.stepNumber } } satisfies JourneyStepOrigin}
                                    className="journey-resource__link flex items-center gap-2 text-sm min-h-[44px] py-2 flex-1 min-w-0"
                                    data-testid={`link-resource-${resource.id}`}
                                  >
                                    <BookOpen className="h-4 w-4 flex-shrink-0" />
                                    {/* R-10 (run23): resource titles in journey step
                                        rows were wrapping 4–5 lines at 375px — clamp
                                        to two lines on the span itself (the clamp
                                        must live on the text element, not the flex
                                        anchor); full title stays available via the
                                        title attribute + detail page. */}
                                    <span
                                      className="font-medium line-clamp-2 break-words min-w-0"
                                      title={resource.title}
                                    >
                                      {resource.title}
                                    </span>
                                  </Link>
                                  <a
                                    href={resource.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="journey-resource__external flex items-center justify-center min-h-[44px] min-w-[44px] flex-shrink-0"
                                    aria-label={`Open ${resource.title} on its source site (new tab)`}
                                    data-testid={`link-resource-external-${resource.id}`}
                                  >
                                    <ExternalLink className="h-4 w-4" />
                                  </a>
                                </div>
                                {/* Task #379 (uxv4-07): full descriptions turned the
                                    mobile syllabus into a wall of prose, so a step's
                                    resource list could not be scanned. Clamp to two
                                    lines on small screens (the element that directly
                                    holds the text node, or -webkit-line-clamp is a
                                    no-op) and show the rest from ~640px up. Print is
                                    unaffected: index.css un-clamps line-clamp-* in
                                    the print stylesheet. */}
                                {resource.description && (
                                  <p
                                    className="journey-resource__description text-xs mt-1 ml-6 line-clamp-2 sm:line-clamp-none"
                                    title={resource.description}
                                  >
                                    {resource.description}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* C6-V2-02: one button that switches between "Mark as
                            Complete" and "Completed — Undo". Two conditional
                            buttons unmounted the pressed one and dropped
                            keyboard focus to <body>. */}
                        {(isEnrolled || isStepCompleted) && (
                          <Button
                            variant={isStepCompleted ? "ghost" : "outline"}
                            className={cn(
                              isStepCompleted
                                ? "journey-step-card__undo min-h-[44px] px-2"
                                : "journey-step-card__complete min-h-[44px]",
                              completeStepMutation.isPending && "journey-step-card__complete--pending",
                            )}
                            onClick={() => handleToggleStep(step.rowIds, !isStepCompleted, step.stepNumber, index + 1)}
                            aria-disabled={completeStepMutation.isPending}
                            aria-busy={completeStepMutation.isPending}
                            // C7-V2-03: six identical toggles; name the step (keeps the visible text first).
                            aria-label={`${completeStepMutation.isPending ? (isStepCompleted ? "Updating..." : "Marking as Complete...") : isStepCompleted ? "Completed — Undo" : "Mark as Complete"}: ${step.title}`}
                            data-testid={`button-${isStepCompleted ? "uncomplete" : "complete"}-step-${step.stepNumber}`}
                          >
                            {isStepCompleted ? (
                              <>
                                <CheckCircle2 className="h-4 w-4 mr-2" />
                                {completeStepMutation.isPending ? "Updating..." : "Completed — Undo"}
                              </>
                            ) : completeStepMutation.isPending ? (
                              <>Marking as Complete...</>
                            ) : (
                              <>
                                <CheckCircle2 className="h-4 w-4 mr-2" />
                                Mark as Complete
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
        ) : (
          <Alert live="off" className="journeys-alert">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              This journey doesn't have any steps yet. Check back later!
            </AlertDescription>
          </Alert>
        )}
      </div>

      {/* Completion Message — DS-OK: status ok, journey-complete celebration surface */}
      {isCompleted && (
        <Card className="journey-completion-card mt-8">
          <CardContent className="journey-completion-card__content p-6 text-center">
            <Trophy className="journey-completion-card__icon" aria-hidden />
            <h3 className="journey-completion-card__title">Congratulations!</h3>
            <p className="journey-completion-card__copy">
              You've completed the "{journey.title}" learning journey!
            </p>
            <Button asChild className="mt-4">
              <Link href="/journeys">Explore another journey</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
