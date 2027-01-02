import { useEffect, useRef } from "react";
import { Link } from "wouter";
import EmailVerifyPanel from "@/components/notifications/EmailVerifyPanel";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { openContactForm } from "@/lib/contact";
import { ApiError } from "@/lib/queryClient";

export type Hold =
  | { reason: "email" }
  | { reason: "old-email" }
  | { reason: "limit"; of: "submissions" | "edits"; retryAt: string }
  | { reason: "confirmed" };

/** The refusals a member can act on; anything else stays an ordinary error. */
export function holdFrom(error: unknown): Hold | null {
  if (!(error instanceof ApiError)) return null;
  try {
    const body = JSON.parse(error.body) as { error?: string; retryAt?: string };
    if (body.error === "email_unconfirmed") return { reason: "email" };
    if (body.error === "email_outdated") return { reason: "old-email" };
    if (body.error === "submission_limit" && body.retryAt) return { reason: "limit", of: "submissions", retryAt: body.retryAt };
    if (body.error === "edit_limit" && body.retryAt) return { reason: "limit", of: "edits", retryAt: body.retryAt };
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
  // Braces matter: newer browsers return a Promise from scrollIntoView, and React
  // would call an effect's return value as its cleanup and crash the page.
  useEffect(() => {
    void box.current?.scrollIntoView({ block: "nearest" });
  }, [hold]);

  return (
    <div ref={box} className="mt-4" data-testid={`submission-hold-${hold.reason}`}>
      {hold.reason === "email" ? (
        <EmailVerifyPanel
          reason="Confirm your email address before you send this. Your entries are still here."
          onVerified={onConfirmed}
        />
      ) : hold.reason === "old-email" ? (
        <Alert live="assertive">
          <AlertTitle>Confirm your account’s first address</AlertTitle>
          <AlertDescription>
            <p>
              Your account still uses the address it was opened with, which is not confirmed. It is the one shown on
              your profile. This wasn’t sent, and your entries are still here.
            </p>
            <p className="mt-2">
              Add and confirm that address in your{" "}
              {/* A new tab, so the form keeps what was typed. */}
              <a href="/profile?tab=security" target="_blank" rel="noreferrer" className="underline">account settings</a>,
              then send again. If you can’t,{" "}
              <button type="button" className="underline" onClick={openContactForm}>write to us through the contact form</button>.
            </p>
          </AlertDescription>
        </Alert>
      ) : hold.reason === "confirmed" ? (
        <Alert live="polite">
          <AlertTitle>Email confirmed</AlertTitle>
          <AlertDescription>Choose “{submitLabel}” again to send it.</AlertDescription>
        </Alert>
      ) : (
        <Alert live="assertive">
          <AlertTitle>Weekly limit reached</AlertTitle>
          <AlertDescription>
            <p>
              {hold.of === "edits"
                ? "We hold up to three suggested edits from one sender or organization in seven days."
                : "We hold up to three submissions from one sender, organization or website in seven days."}{" "}
              Approved ones don’t count. This one wasn’t sent, and your entries are still here.
            </p>
            <p className="mt-2">
              You can send it after{" "}
              <time dateTime={hold.retryAt}>
                {new Date(hold.retryAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
              </time>
              , or sooner if one is approved. For {hold.of === "edits" ? "a larger set of corrections" : "a larger contribution"},{" "}
              <Link href="/about" className="underline">contact the maintainers</Link>.
            </p>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
