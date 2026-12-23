import { useEffect, useRef } from "react";
import { Link } from "wouter";
import EmailVerifyPanel from "@/components/notifications/EmailVerifyPanel";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ApiError } from "@/lib/queryClient";

export type Hold = { reason: "email" } | { reason: "limit"; retryAt: string } | { reason: "confirmed" };

/** The two refusals a member can act on; anything else stays an ordinary error. */
export function holdFrom(error: unknown): Hold | null {
  if (!(error instanceof ApiError)) return null;
  try {
    const body = JSON.parse(error.body) as { error?: string; retryAt?: string };
    if (body.error === "email_unconfirmed") return { reason: "email" };
    if (body.error === "submission_limit" && body.retryAt) return { reason: "limit", retryAt: body.retryAt };
  } catch {
    // Not JSON: an ordinary error.
  }
  return null;
}

/** Shown under a contribution form. Everything the member typed stays in the form. */
export default function SubmissionHold({ hold, submitLabel, onConfirmed }: {
  hold: Hold;
  submitLabel: string;
  onConfirmed: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.scrollIntoView({ block: "nearest" }), [hold]);

  return (
    <div ref={box} className="mt-4" data-testid={`submission-hold-${hold.reason}`}>
      {hold.reason === "email" ? (
        <EmailVerifyPanel
          reason="Confirm your email address before you send this. Your entries are still here."
          onVerified={onConfirmed}
        />
      ) : hold.reason === "confirmed" ? (
        <Alert live="polite">
          <AlertTitle>Email confirmed</AlertTitle>
          <AlertDescription>Choose “{submitLabel}” again to send it.</AlertDescription>
        </Alert>
      ) : (
        <Alert>
          <AlertTitle>Weekly limit reached</AlertTitle>
          <AlertDescription>
            <p>
              We hold up to three submissions from one sender, organization or website in seven days.
              Approved ones don’t count. This one wasn’t sent, and your entries are still here.
            </p>
            <p className="mt-2">
              You can send it after{" "}
              <time dateTime={hold.retryAt}>
                {new Date(hold.retryAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
              </time>
              , or sooner if one is approved. For a larger contribution,{" "}
              <Link href="/about" className="underline">contact the maintainers</Link>.
            </p>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
