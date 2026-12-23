import { useAuthAction } from "@/hooks/useAuthAction";
import { memo, useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  BookCheck,
  EyeOff,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ToastAction } from "@/components/ui/toast";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useRecommendationFeedback } from "@/hooks/useRecommendationFeedback";
import { trackRecommendationFeedbackSaved } from "@/lib/analytics-recommendations";
import { cn } from "@/lib/utils";
import type { RecommendationFeedbackValue } from "@shared/recommendations";

interface RecommendationFeedbackProps {
  resourceId: number;
  /** C6-V2-05: names the resource in the group/button accessible names. */
  title?: string;
  initialFeedback?: RecommendationFeedbackValue | null;
  className?: string;
  onFeedbackChange?: (feedback: RecommendationFeedbackValue | null) => void;
}

/**
 * Feedback selections use the global DS status/info constants rather than
 * raw palette utilities.
 */
const FEEDBACK_OPTIONS: {
  value: RecommendationFeedbackValue;
  label: string;
  activeClass: string;
  icon: typeof ThumbsUp;
}[] = [
  {
    value: "helpful",
    label: "Helpful",
    activeClass: "border-[var(--status-ok)]/50 bg-[var(--status-ok)]/10 text-[var(--status-ok)]", // DS-OK: status ok
    icon: ThumbsUp,
  },
  {
    value: "not_for_me",
    label: "Not for me",
    activeClass: "border-[var(--status-warn)]/50 bg-[var(--status-warn)]/10 text-[var(--status-warn)]", // DS-OK: status warn
    icon: ThumbsDown,
  },
  {
    value: "already_known",
    label: "Already know this",
    activeClass: "border-[var(--status-info)]/50 bg-[var(--status-info)]/10 text-[var(--status-info)]", // DS-OK: cyan info (DS chart/info constant)
    icon: BookCheck,
  },
  {
    value: "hidden",
    label: "Hide",
    activeClass: "border-muted-foreground/50 bg-muted text-foreground",
    icon: EyeOff,
  },
];

/**
 * Choices that take a card out of the list. Each gets the same recovery: an
 * Undo on the toast and a Restore row in the panel's list.
 */
export const REMOVING_FEEDBACK_LABELS: Partial<Record<RecommendationFeedbackValue, string>> = {
  hidden: "Hidden",
  not_for_me: "Not for me",
  already_known: "Already known",
};

export function isRemovingFeedback(value: RecommendationFeedbackValue | null | undefined): boolean {
  return value != null && value in REMOVING_FEEDBACK_LABELS;
}

const REMOVAL_TOASTS: Partial<Record<RecommendationFeedbackValue, { title: string; description: string; undoAlt: string }>> = {
  hidden: {
    title: "Recommendation hidden",
    description: "It will stay out of future recommendations until restored.",
    undoAlt: "Undo hiding this recommendation",
  },
  not_for_me: {
    title: "Marked not for me",
    description: "It will stay out of future recommendations until restored.",
    undoAlt: "Undo marking this recommendation not for me",
  },
  already_known: {
    title: "Marked as already known",
    description: "It will stay out of future recommendations until restored.",
    undoAlt: "Undo marking this recommendation as already known",
  },
};

function RecommendationFeedback({
  resourceId,
  title,
  initialFeedback = null,
  className,
  onFeedbackChange,
}: RecommendationFeedbackProps) {
  const [feedback, setFeedback] =
    useState<RecommendationFeedbackValue | null>(initialFeedback);
  const { recordFeedbackAsync, isLoading } = useRecommendationFeedback();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  useEffect(() => {
    setFeedback(initialFeedback);
  }, [initialFeedback]);

  const save = async (
    next: RecommendationFeedbackValue | null,
    previous: RecommendationFeedbackValue | null,
  ) => {
    setFeedback(next);
    onFeedbackChange?.(next);
    try {
      await recordFeedbackAsync({ resourceId, feedback: next });
      trackRecommendationFeedbackSaved({
        resourceId,
        feedback: next,
        previousFeedback: previous,
      });
      const removal = next ? REMOVAL_TOASTS[next] : undefined;
      if (removal) {
        toast({
          title: removal.title,
          description: removal.description,
          action: (
            <ToastAction
              altText={removal.undoAlt}
              onClick={() => {
                void save(null, next);
              }}
            >
              Undo
            </ToastAction>
          ),
        });
      } else {
        toast({
          description: next
            ? "Feedback saved. It will shape future recommendations."
            : "Feedback removed.",
          duration: 2500,
        });
      }
    } catch {
      setFeedback(previous);
      onFeedbackChange?.(previous);
      toast({
        title: "Feedback wasn’t saved",
        description: "Your previous choice was restored. Please try again.",
        variant: "destructive",
      });
    }
  };

  const choose = useAuthAction((next: RecommendationFeedbackValue) => {
    if (isLoading) return; // aria-disabled (not disabled) so focus stays put while saving
    if (!isAuthenticated) {
      toast({
        title: "Sign in to save feedback",
        description: "Recommendation controls are available for signed-in members.",
        action: (
          <ToastAction
            altText="Sign in"
            onClick={() =>
              setLocation(
                `/sign-in?redirect_url=${encodeURIComponent(window.location.pathname + window.location.search)}`,
              )
            }
          >
            Sign in
          </ToastAction>
        ),
      });
      return;
    }
    const selected = feedback === next ? null : next;
    void save(selected, feedback);
  });

  const selectedLabel = FEEDBACK_OPTIONS.find(
    (option) => option.value === feedback,
  )?.label;

  return (
    <div className={cn("space-y-2", className)}>
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label={title ? `Feedback for ${title}` : "Recommendation feedback"}
      >
        {FEEDBACK_OPTIONS.map((option) => {
          const Icon = option.icon;
          const selected = feedback === option.value;
          return (
            <Button
              key={option.value}
              type="button"
              variant="outline"
              size="sm"
              className={cn(
                "h-11 min-h-11 min-[1025px]:h-9 min-[1025px]:min-h-9 whitespace-nowrap",
                selected && option.activeClass,
              )}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                choose(option.value);
              }}
              aria-disabled={isLoading}
              aria-busy={isLoading && selected}
              aria-label={title ? `${option.label}: ${title}` : undefined}
              aria-pressed={selected}
              data-testid={`recommendation-feedback-${option.value}-${resourceId}`}
            >
              <Icon className={cn("mr-1.5 h-4 w-4", selected && "fill-current")} />
              {option.label}
            </Button>
          );
        })}
      </div>
      {selectedLabel ? (
        <Badge variant="secondary" aria-live="polite">
          Saved: {selectedLabel}
        </Badge>
      ) : null}
    </div>
  );
}

export default memo(RecommendationFeedback);