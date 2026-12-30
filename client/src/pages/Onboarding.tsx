import { describeWriteError } from "@/lib/apiError";
import StatePanel, { RetryButton } from "@/components/layout/StatePanel";
import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import {
  DEFAULT_LEARNING_PREFERENCES,
  ONBOARDING_DRAFT_STORAGE_KEY,
  ONBOARDING_STEP_COUNT,
  type LearningPreferencesValues,
} from "@shared/onboarding-values";
import { learningPreferencesValuesSchema } from "@shared/onboarding";
import LearningPreferencesForm, {
  LEARNING_PREFERENCE_STEPS,
} from "@/components/onboarding/learning-preferences-form";
import SEOHead from "@/components/layout/SEOHead";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/useAuth";
import {
  focusPreferenceSection,
  planSave,
  type PreferenceErrors,
} from "@/lib/onboarding-save-plan";
import { queryUnavailableReason } from "@/lib/query-availability";
import { useLearningPreferences } from "@/hooks/use-learning-preferences";
import { safeGetItem, safeRemoveItem, safeSetItem } from "@/lib/safeStorage";
import {
  trackOnboardingCompleted,
  trackOnboardingNavigatedBack,
  trackOnboardingSkipped,
  trackOnboardingStepCompleted,
  trackOnboardingStepViewed,
} from "@/lib/analytics-recommendations";
import "@/styles/pages/account.css";

interface CategoryOption {
  name: string;
  resourceCount: number;
}

function stepFromUrl(): number | null {
  const raw = Number(new URLSearchParams(window.location.search).get("step"));
  return Number.isInteger(raw) && raw >= 1 && raw <= ONBOARDING_STEP_COUNT
    ? raw
    : null;
}

/** Stable analytics name for a step ("level", "topics", …). */
function stepName(step: number): string {
  return LEARNING_PREFERENCE_STEPS[step - 1]?.short.toLowerCase() ?? "unknown";
}

function valuesFromPreferences(
  preferences: ReturnType<typeof useLearningPreferences>["preferences"],
): LearningPreferencesValues {
  if (!preferences) return DEFAULT_LEARNING_PREFERENCES;
  return {
    preferredCategories: preferences.preferredCategories,
    skillLevel: preferences.skillLevel,
    learningGoals: preferences.learningGoals,
    preferredResourceTypes: preferences.preferredResourceTypes,
    timeCommitment: preferences.timeCommitment,
  };
}

export default function Onboarding() {
  const { user } = useAuth();
  const {
    preferences,
    isLoading: preferencesLoading,
    unavailableReason: preferencesUnavailable,
    refetch: refetchPreferences,
    savePreferencesAsync,
    isSaving,
  } = useLearningPreferences();
  const {
    data: categories,
    isLoading: categoriesLoading,
    refetch: refetchCategories,
    ...categoriesQuery
  } = useQuery<CategoryOption[]>({
    queryKey: ["/api/categories"],
    staleTime: 5 * 60 * 1000,
  });
  const categoriesUnavailable = queryUnavailableReason(categoriesQuery);
  const [values, setValues] = useState<LearningPreferencesValues>(
    DEFAULT_LEARNING_PREFERENCES,
  );
  const [step, setStep] = useState(stepFromUrl() ?? 1);
  const [errors, setErrors] = useState<PreferenceErrors>({});
  const [requestError, setRequestError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  // State twin of hydratedRef so the step-view event waits for the step the
  // hydration effect settles on instead of the URL/default first guess.
  const [hydrated, setHydrated] = useState(false);
  const lastViewedStepRef = useRef<number | null>(null);
  const hydratedRef = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const historyDepthRef = useRef(0);

  useEffect(() => {
    if (preferencesLoading || hydratedRef.current || !user?.id) return;

    let initialValues = valuesFromPreferences(preferences);
    let initialStep =
      stepFromUrl() ?? preferences?.onboardingStep ?? 1;
    const stored = safeGetItem(ONBOARDING_DRAFT_STORAGE_KEY);
    if (stored) {
      try {
        const draft = JSON.parse(stored) as {
          userId?: string;
          values?: unknown;
          step?: number;
          revision?: number | null;
        };
        // C3-V4-03: a revisit of a completed onboarding keeps its unsaved
        // choice across a reload too, but only while the saved preferences
        // are the ones the draft was based on — a later edit elsewhere wins.
        const draftIsCurrent =
          preferences?.onboardingStatus !== "completed" ||
          (preferences?.revision !== undefined && draft.revision === preferences.revision);
        const draftValues = learningPreferencesValuesSchema.safeParse(draft.values);
        if (!draftValues.success) {
          safeRemoveItem(ONBOARDING_DRAFT_STORAGE_KEY);
        } else if (
          draftIsCurrent &&
          draft.userId === user.id &&
          Number.isInteger(draft.step) &&
          Number(draft.step) >= 1 &&
          Number(draft.step) <= ONBOARDING_STEP_COUNT
        ) {
          initialValues = draftValues.data;
          initialStep = stepFromUrl() ?? Number(draft.step);
        }
      } catch {
        safeRemoveItem(ONBOARDING_DRAFT_STORAGE_KEY);
      }
    }

    hydratedRef.current = true;
    setHydrated(true);
    setValues(initialValues);
    setStep(initialStep);
    const params = new URLSearchParams(window.location.search);
    if (!params.has("step")) {
      params.set("step", String(initialStep));
      window.history.replaceState(
        { onboardingFlow: true, onboardingDepth: 0 },
        "",
        `${window.location.pathname}?${params.toString()}`,
      );
    } else {
      const existingDepth =
        typeof window.history.state?.onboardingDepth === "number"
          ? window.history.state.onboardingDepth
          : 0;
      historyDepthRef.current = existingDepth;
      window.history.replaceState(
        { ...window.history.state, onboardingFlow: true, onboardingDepth: existingDepth },
        "",
        window.location.href,
      );
    }
  }, [preferencesLoading, preferences, user?.id]);

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const next = stepFromUrl();
      if (next) {
        historyDepthRef.current =
          typeof event.state?.onboardingDepth === "number"
            ? event.state.onboardingDepth
            : 0;
        setStep(next);
        setErrors({});
        requestAnimationFrame(() => headingRef.current?.focus());
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const rememberDraft = (
    nextValues: LearningPreferencesValues,
    nextStep: number,
  ) => {
    if (!user?.id) return;
    safeSetItem(
      ONBOARDING_DRAFT_STORAGE_KEY,
      JSON.stringify({
        userId: user.id,
        values: nextValues,
        step: nextStep,
        revision: preferences?.revision ?? null,
      }),
    );
  };

  const handleChange = (next: LearningPreferencesValues) => {
    setValues(next);
    setErrors({});
    rememberDraft(next, step);
  };

  const validateStep = (currentStep: number): boolean => {
    const nextErrors: PreferenceErrors = {};
    if (currentStep === 2 && values.preferredCategories.length === 0) {
      nextErrors.preferredCategories = "Choose at least one topic";
    }
    if (currentStep === 3 && values.learningGoals.length === 0) {
      nextErrors.learningGoals = "Choose at least one goal";
    }
    if (currentStep === 4 && values.preferredResourceTypes.length === 0) {
      nextErrors.preferredResourceTypes = "Choose at least one format";
    }
    setErrors(nextErrors);
    const valid = Object.keys(nextErrors).length === 0;
    // The message sits under the section's heading, which can be above the
    // screen when Next is pressed below a long list.
    if (!valid) requestAnimationFrame(() => focusPreferenceSection(currentStep));
    return valid;
  };

  const navigateStep = (nextStep: number, replace = false) => {
    const params = new URLSearchParams(window.location.search);
    params.set("step", String(nextStep));
    const nextDepth = replace
      ? historyDepthRef.current
      : historyDepthRef.current + 1;
    window.history[replace ? "replaceState" : "pushState"](
      { onboardingFlow: true, onboardingDepth: nextDepth },
      "",
      `${window.location.pathname}?${params.toString()}`,
    );
    historyDepthRef.current = nextDepth;
    setStep(nextStep);
    setErrors({});
    rememberDraft(values, nextStep);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  // A completed profile must keep every section filled (the server answers 400
  // otherwise). When the values cannot be saved as completed, never send the
  // PUT: keep the draft, go to the first incomplete step, show its inline
  // error and focus it. Returns true when the save was blocked.
  const blockUnsavableEdits = (writesCompleted: boolean): boolean => {
    const plan = planSave(values, writesCompleted);
    if (plan.action === "send") return false;
    if (plan.step === step) rememberDraft(values, step);
    else navigateStep(plan.step);
    setErrors(plan.errors);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => focusPreferenceSection(plan.step)),
    );
    return true;
  };

  const handleNext = async () => {
    if (!validateStep(step)) return;
    setRequestError(null);
    const nextStep = Math.min(step + 1, ONBOARDING_STEP_COUNT);
    const alreadyCompleted = preferences?.onboardingStatus === "completed";
    if (blockUnsavableEdits(alreadyCompleted)) return;
    try {
      await savePreferencesAsync({
        ...values,
        onboardingStatus: alreadyCompleted ? "completed" : "in_progress",
        onboardingStep: nextStep,
      });
      trackOnboardingStepCompleted(step, stepName(step));
      navigateStep(nextStep);
    } catch (error) {
      setRequestError(
        describeWriteError(error, { fallback: "We couldn’t save your progress. Please try again." }),
      );
    }
  };

  const handleBack = () => {
    if (step <= 1) return;
    trackOnboardingNavigatedBack(step, stepName(step));
    // Traverse the entry created by Continue so the browser's Forward action
    // can restore the later step. A direct deep link has no onboarding history,
    // so it falls back to replacing that entry with the prior step.
    if (historyDepthRef.current > 0) {
      window.history.back();
    } else {
      navigateStep(step - 1, true);
    }
  };

  const handleSkip = async () => {
    // Revisiting a finished onboarding edits saved preferences; leaving early
    // keeps it completed, so every section must still be valid.
    const alreadyCompleted = preferences?.onboardingStatus === "completed";
    setRequestError(null);
    if (blockUnsavableEdits(alreadyCompleted)) return;
    try {
      await savePreferencesAsync({
        ...values,
        onboardingStatus: alreadyCompleted ? "completed" : "dismissed",
        onboardingStep: step,
      });
      trackOnboardingSkipped({
        stepNumber: step,
        stepName: stepName(step),
        values,
        alreadyCompleted,
      });
      safeRemoveItem(ONBOARDING_DRAFT_STORAGE_KEY);
      window.location.href = "/";
    } catch (error) {
      setRequestError(
        describeWriteError(error, { fallback: "We couldn’t save that choice. Please try again." }),
      );
    }
  };

  const handleComplete = async () => {
    if (!validateStep(step)) return;
    setRequestError(null);
    if (blockUnsavableEdits(true)) return;
    try {
      await savePreferencesAsync({
        ...values,
        onboardingStatus: "completed",
        onboardingStep: ONBOARDING_STEP_COUNT,
      });
      trackOnboardingCompleted({
        values,
        alreadyCompleted: preferences?.onboardingStatus === "completed",
      });
      safeRemoveItem(ONBOARDING_DRAFT_STORAGE_KEY);
      setCompleted(true);
      requestAnimationFrame(() => headingRef.current?.focus());
    } catch (error) {
      setRequestError(
        describeWriteError(error, { fallback: "We couldn’t save your preferences. Please try again." }),
      );
    }
  };

  const loading = preferencesLoading || categoriesLoading;
  const loadError = preferencesUnavailable ?? categoriesUnavailable;
  const stepVisible = hydrated && !loading && !loadError && !completed;
  useEffect(() => {
    if (!stepVisible || lastViewedStepRef.current === step) return;
    lastViewedStepRef.current = step;
    trackOnboardingStepViewed(step, stepName(step));
  }, [stepVisible, step]);

  const categoryNames = (categories ?? [])
    .filter((category) => category.resourceCount > 0)
    .map((category) => category.name);

  if (loading) {
    return (
      <div className="account-page account-page--form space-y-4 py-8" aria-busy="true">
        <SEOHead title="Learning Preferences" noindex />
        <div className="skeleton h-7 w-52" />
        <div className="skeleton h-48" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="account-page account-page--form">
        <SEOHead title="Learning Preferences" noindex />
        <StatePanel tone="error" label="Error · unavailable" title="Couldn’t load your preferences" headingLevel={1}
          actions={<RetryButton onRetry={() => { void refetchPreferences(); void refetchCategories(); }} />}>
          {loadError === "offline" ? "You’re offline; this will load when your connection returns. " : null}
          Your account and the rest of the catalog are still available.
        </StatePanel>
      </div>
    );
  }

  if (completed) {
    return (
      <Card className="account-page account-page--form overflow-hidden">
        <SEOHead title="Learning Preferences Saved" noindex />
        <CardContent className="p-6 sm:p-10">
          <div className="account-onboarding-complete-icon flex h-12 w-12 items-center justify-center">
            <Check className="h-6 w-6" />
          </div>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="page-title mt-6 text-3xl outline-none"
          >
            Your learning profile is ready
          </h1>
          <p className="account-muted mt-3">
            Personalized Recommendations can now use these choices. Public
            browsing and search stay the same for everyone.
          </p>
          <div className="account-onboarding-actions mt-6 flex flex-col gap-3 sm:flex-row">
            <Button asChild>
              <Link href="/recommendations">
                <Sparkles className="mr-2 h-4 w-4" />
                See personalized recommendations
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">Browse the catalog</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const activeStep = LEARNING_PREFERENCE_STEPS[step - 1];

  return (
    <div className="account-page account-page--form space-y-5 pb-10 pt-3 sm:pt-6">
      <SEOHead
        title="Personalize Your Learning"
        description="Choose optional learning preferences for personalized Awesome Video recommendations."
        noindex
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">
            Optional setup
          </p>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="page-title mt-1 text-2xl outline-none sm:text-3xl"
          >
            {activeStep.title}
          </h1>
        </div>
        <Button
          type="button"
          variant="link"
          size="sm"
          onClick={() => void handleSkip()}
          disabled={isSaving}
          className="account-onboarding-link px-2 text-sm font-normal underline"
          data-testid="button-skip-onboarding"
        >
          Save and browse later
        </Button>
      </div>

      <div aria-label={`Step ${step} of ${ONBOARDING_STEP_COUNT}`}>
        <div className="account-meta mb-2 flex justify-between text-xs">
          <span>
            Step {step} of {ONBOARDING_STEP_COUNT}
          </span>
          <span>{activeStep.short}</span>
        </div>
        <Progress
          aria-label="Onboarding progress"
          value={(step / ONBOARDING_STEP_COUNT) * 100}
          className="h-2"
        />
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <LearningPreferencesForm
            values={values}
            onChange={handleChange}
            categories={categoryNames}
            step={step}
            disabled={isSaving}
            errors={errors}
          />
        </CardContent>
      </Card>

      {requestError ? (
        <p
          className="account-onboarding-error p-3 text-sm"
          role="alert"
        >
          {requestError}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={handleBack}
          disabled={step === 1 || isSaving}
          className="sm:min-w-28"
          data-testid="button-onboarding-back"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        {step < ONBOARDING_STEP_COUNT ? (
          <Button
            type="button"
            onClick={() => void handleNext()}
            disabled={isSaving}
            className="sm:min-w-32"
            data-testid="button-onboarding-next"
          >
            {isSaving ? "Saving…" : "Continue"}
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        ) : (
          <Button
            type="button"
            onClick={() => void handleComplete()}
            disabled={isSaving}
            className="sm:min-w-40"
            data-testid="button-onboarding-save"
          >
            {isSaving ? "Saving…" : "Save preferences"}
            <Check className="ml-2 h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}