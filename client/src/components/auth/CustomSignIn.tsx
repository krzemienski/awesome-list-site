import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth, useSignIn } from "@clerk/react";
import { Link, useLocation } from "wouter";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authPageHeadings } from "@shared/seo-templates";
import { humanizeApiError, OFFLINE_MESSAGE } from "@/lib/apiError";
import { navigateAfterAuth, ssoCallbackUrl, ssoRedirectUrl, standardFormHref } from "@/lib/auth-navigation";
import { clerkReason, describeNewPasswordError, describeSignInError, isAlreadySignedIn, type ClerkErrorLike } from "@/lib/clerk-errors";
import { requestedReturnPath } from "@/lib/returnUrl";
import { AuthField } from "./forms/AuthField";
import { CodeStep } from "./forms/CodeStep";
import { OAuthButtons, type OAuthProvider } from "./forms/OAuthButtons";
import { PasswordField } from "./forms/PasswordField";

type Step = "credentials" | "email-code" | "client-trust" | "reset-code" | "new-password";

/** One failed attempt; a new object each time so repeating an error re-focuses. */
interface Problem {
  email: string | null;
  password: string | null;
  code: string | null;
  global: string | null;
}

const NO_PROBLEM: Problem = { email: null, password: null, code: null, global: null };
/** Offline, the page's own notice says why, so the form adds no second box: bring that one into view. */
const showPageNotice = () =>
  document.querySelector('[data-testid="auth-offline-notice"]')?.scrollIntoView({ block: "nearest" });
const UNSUPPORTED_STEP =
  "This account needs another sign-in step. Use “Try another method” below to continue.";
const START_AGAIN = "This sign-in has to be started again. Enter your email to continue.";
const PROVIDER_DID_NOT_OPEN = "That sign-in page did not open. Try again, or use “Try another method” below.";
const PROVIDER_REDIRECT_TIMEOUT_MS = 15_000;

/**
 * App-owned sign-in on Clerk's useSignIn: email + password, email code,
 * device trust, password reset, invitation tickets and OAuth.
 */
export default function CustomSignIn() {
  const { signIn } = useSignIn();
  const { isSignedIn } = useAuth();
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<Step>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<Problem>(NO_PROBLEM);
  const [busy, setBusy] = useState(false);
  const [redirecting, setRedirecting] = useState<OAuthProvider | null>(null);
  const [providerToStart, setProviderToStart] = useState<OAuthProvider | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const newPasswordRef = useRef<HTMLInputElement>(null);
  const stepRef = useRef(step);
  stepRef.current = step;
  const finishing = useRef(false);
  const ticketTried = useRef(false);
  const returning = useRef(false);

  const finish = useCallback(async () => {
    finishing.current = true;
    const { error } = await signIn.finalize({
      navigate: (args) => navigateAfterAuth(args, setLocation),
    });
    if (error) {
      finishing.current = false;
      setProblem({ ...NO_PROBLEM, global: describeSignInError(clerkReason(error)).message });
    }
  }, [signIn, setLocation]);

  // A visitor who is already signed in has nothing to do here (the prebuilt
  // form redirects them itself). Skipped while this form completes a sign-in.
  useEffect(() => {
    if (isSignedIn && !finishing.current) setLocation(requestedReturnPath() ?? "/");
  }, [isSignedIn, setLocation]);

  // The one live region for field errors. Each failed attempt bumps the key so
  // the text is a new node and is read again, even when the message repeats and
  // the failing field already had focus (focus() alone announces nothing then).
  const fieldMessage = problem.email ?? problem.password ?? problem.code;
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (fieldMessage) setAttempt((n) => n + 1);
  }, [problem, fieldMessage]);

  // Focus the first invalid field after a failed attempt, or the email field on
  // the way back from a later step: it only exists once that step has rendered.
  useEffect(() => {
    if (step === "new-password") newPasswordRef.current?.focus();
    if (step !== "credentials") return;
    if (problem.email) emailRef.current?.focus();
    else if (problem.password) passwordRef.current?.focus();
    else if (returning.current) emailRef.current?.focus();
    returning.current = false;
  }, [problem, step]);

  const fail = useCallback(
    (failure: ClerkErrorLike) => {
      const error = clerkReason(failure);
      if (isAlreadySignedIn(error)) {
        setLocation(requestedReturnPath() ?? "/");
        return;
      }
      // Clerk no longer holds this attempt, so no later step of it can succeed.
      if (error.code === "client_state_invalid") {
        returning.current = true;
        setStep("credentials");
        setPassword("");
        setProblem({ ...NO_PROBLEM, global: START_AGAIN });
        return;
      }
      if (stepRef.current === "new-password") {
        setProblem({ ...NO_PROBLEM, password: describeNewPasswordError(error) });
        return;
      }
      const view = describeSignInError(error);
      // Only the code field is on screen after the credentials step.
      const target = stepRef.current !== "credentials" && view.target !== "code" ? "global" : view.target;
      setProblem({ ...NO_PROBLEM, [target]: view.message });
    },
    [setLocation],
  );

  const run = useCallback(
    async (action: () => Promise<void>) => {
      // Offline, Clerk returns no error and nothing changes, which reads as an unsupported account.
      if (!navigator.onLine) {
        setRedirecting(null);
        setProblem(NO_PROBLEM);
        showPageNotice();
        return;
      }
      setBusy(true);
      setProblem(NO_PROBLEM);
      try {
        await action();
      } catch (reason) {
        setRedirecting(null);
        setProblem({ ...NO_PROBLEM, global: humanizeApiError(reason, OFFLINE_MESSAGE) });
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  // True when the step cannot go on: the request failed, or the connection
  // dropped and Clerk's attempt did not move. A dropped request reports no error,
  // and an accepted one must be kept even if the browser is offline by now.
  const stopped = useCallback(
    async (request: () => Promise<{ error: ClerkErrorLike | null }>) => {
      const attemptState = () => [
        signIn.id,
        signIn.status,
        signIn.firstFactorVerification.strategy,
        signIn.firstFactorVerification.status,
        signIn.secondFactorVerification.strategy,
        signIn.secondFactorVerification.status,
      ].join();
      const before = attemptState();
      const { error } = await request();
      if (!error && (navigator.onLine || attemptState() !== before)) return false;
      setRedirecting(null);
      if (error) fail(error);
      else showPageNotice();
      return true;
    },
    [signIn, fail],
  );

  const sendTrustCode = useCallback(async () => {
    if (await stopped(() => signIn.mfa.sendEmailCode())) return;
    setStep("client-trust");
  }, [signIn, stopped]);

  // After a password or code attempt: finish, ask for the device-trust code, or
  // say the account needs something this form cannot do.
  const advance = useCallback(async () => {
    if (signIn.status === "complete") return finish();
    const canEmailTrust = signIn.supportedSecondFactors?.some((factor) => factor.strategy === "email_code");
    if (signIn.status === "needs_client_trust" && canEmailTrust) return sendTrustCode();
    setProblem({ ...NO_PROBLEM, global: UNSUPPORTED_STEP });
  }, [signIn, finish, sendTrustCode]);

  // An invitation cut off by a dropped connection is tried again on reconnect,
  // once per reconnect.
  const [ticketRound, setTicketRound] = useState(0);
  const retryTicket = useCallback(() => {
    ticketTried.current = false;
    setTicketRound((round) => round + 1);
  }, []);
  useEffect(() => () => window.removeEventListener("online", retryTicket), [retryTicket]);

  // Invitation link: __clerk_ticket signs an existing account in directly. A
  // link for a new account (__clerk_status=sign_up) belongs to the sign-up page.
  useEffect(() => {
    if (ticketTried.current) return;
    const params = new URLSearchParams(window.location.search);
    const ticket = params.get("__clerk_ticket");
    if (!ticket) return;
    ticketTried.current = true;
    if (params.get("__clerk_status") === "sign_up") {
      setLocation(standardFormHref("/sign-up"));
      return;
    }
    const retryWhenOnline = () => {
      if (!navigator.onLine) window.addEventListener("online", retryTicket, { once: true });
    };
    retryWhenOnline();
    void run(async () => {
      if (await stopped(() => signIn.ticket({ ticket }))) return retryWhenOnline();
      await advance();
    });
  }, [signIn, run, stopped, advance, setLocation, retryTicket, ticketRound]);

  const submitPassword = (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const trimmed = (emailRef.current?.value ?? email).trim();
    setEmail(trimmed);
    const secret = passwordRef.current?.value ?? password;
    if (!trimmed || !secret) {
      setProblem({
        ...NO_PROBLEM,
        email: trimmed ? null : "Enter your email address.",
        password: secret ? null : "Enter your password.",
      });
      return;
    }
    void run(async () => {
      if (await stopped(() => signIn.password({ identifier: trimmed, password: secret }))) return;
      await advance();
    });
  };

  // Both emailed codes start the same way: name the account, then ask for a code.
  const startCode = (next: "email-code" | "reset-code") => {
    if (busy) return;
    const trimmed = (emailRef.current?.value ?? email).trim();
    setEmail(trimmed);
    if (!trimmed) {
      setProblem({ ...NO_PROBLEM, email: "Enter your email address." });
      return;
    }
    void run(async () => {
      if (await stopped(() => signIn.create({ identifier: trimmed }))) return;
      const sendCode = () =>
        next === "reset-code" ? signIn.resetPasswordEmailCode.sendCode() : signIn.emailCode.sendCode();
      if (await stopped(sendCode)) return;
      setStep(next);
    });
  };

  const verifyCode = (code: string) =>
    void run(async () => {
      if (step === "reset-code") {
        if (await stopped(() => signIn.resetPasswordEmailCode.verifyCode({ code }))) return;
        setStep("new-password");
        return;
      }
      const verify = () =>
        step === "client-trust" ? signIn.mfa.verifyEmailCode({ code }) : signIn.emailCode.verifyCode({ code });
      if (await stopped(verify)) return;
      await advance();
    });

  const resendCode = () =>
    void run(async () => {
      await stopped(() =>
        step === "client-trust"
          ? signIn.mfa.sendEmailCode()
          : step === "reset-code"
            ? signIn.resetPasswordEmailCode.sendCode()
            : signIn.emailCode.sendCode(),
      );
    });

  const submitNewPassword = (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const secret = newPasswordRef.current?.value ?? "";
    if (!secret) {
      setProblem({ ...NO_PROBLEM, password: "Enter a new password." });
      return;
    }
    void run(async () => {
      // A reset often follows a leaked password, so other devices are signed out.
      const save = () =>
        signIn.resetPasswordEmailCode.submitPassword({ password: secret, signOutOfOtherSessions: true });
      if (await stopped(save)) return;
      await advance();
    });
  };

  const startOver = () =>
    void run(async () => {
      await signIn.reset();
      returning.current = true;
      setStep("credentials");
      setPassword("");
    });

  // Back from the provider can restore this page exactly as it was left, with
  // every provider button waiting on a redirect that already happened.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setRedirecting(null);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  // A failed password or code try leaves an attempt that survives a reload, and
  // sso() silently does nothing while one exists. reset() swaps in a new signIn
  // object, so the provider starts from the effect below once that one arrives.
  const startOAuth = (strategy: OAuthProvider) => {
    setRedirecting(strategy);
    void run(async () => {
      if (signIn.id) await signIn.reset();
      setProviderToStart(strategy);
    });
  };

  useEffect(() => {
    if (!providerToStart || signIn.id) return;
    setProviderToStart(null);
    void run(async () => {
      await stopped(() =>
        signIn.sso({
          strategy: providerToStart,
          redirectUrl: ssoRedirectUrl(),
          redirectCallbackUrl: ssoCallbackUrl(),
        }),
      );
    });
  }, [providerToStart, signIn, run, stopped]);

  // A redirect leaves this page. If it is still here, say so and free the buttons.
  useEffect(() => {
    if (!redirecting) return;
    const timer = window.setTimeout(() => {
      setProviderToStart(null);
      setRedirecting(null);
      setProblem({ ...NO_PROBLEM, global: PROVIDER_DID_NOT_OPEN });
    }, PROVIDER_REDIRECT_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [redirecting]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4 px-4" data-testid="custom-sign-in">
      <h1 className="page-title text-xl">{authPageHeadings.signIn}</h1>
      <p className="text-sm text-muted-foreground">Sign in to continue to Awesome Video</p>
      <p role="status" aria-live="polite" className="sr-only" data-testid="auth-field-announcer">
        <span key={attempt}>{fieldMessage}</span>
      </p>
      {problem.global && (
        <Alert variant="destructive" live="assertive" data-testid="text-sign-in-error">
          {problem.global}
        </Alert>
      )}
      {step === "credentials" ? (
        <>
          <OAuthButtons redirecting={redirecting} disabled={busy} onSelect={startOAuth} />
          <p className="text-center text-sm text-muted-foreground" aria-hidden="true">
            or
          </p>
          <form method="post" onSubmit={submitPassword} noValidate className="flex flex-col gap-4" aria-busy={busy}>
            <AuthField
              ref={emailRef}
              label="Email address"
              error={problem.email}
              testId="input-sign-in-email"
              type="email"
              name="username"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <PasswordField
              ref={passwordRef}
              label="Password"
              error={problem.password}
              testId="input-sign-in-password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {/* aria-disabled, not disabled: a disabled button drops keyboard focus. */}
            <Button type="submit" className="aria-disabled:opacity-60" aria-disabled={busy} data-testid="button-sign-in-submit">
              {busy ? "Signing in…" : "Sign in"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="auth-edge aria-disabled:opacity-60"
              aria-disabled={busy}
              onClick={() => startCode("email-code")}
              data-testid="button-sign-in-email-code"
            >
              Email me a sign-in code
            </Button>
            <Button
              type="button"
              variant="link"
              className="min-h-11 aria-disabled:opacity-60"
              aria-disabled={busy}
              onClick={() => startCode("reset-code")}
              data-testid="button-sign-in-forgot-password"
            >
              Forgot your password?
            </Button>
          </form>
        </>
      ) : step === "new-password" ? (
        <form method="post" onSubmit={submitNewPassword} noValidate className="flex flex-col gap-4" aria-busy={busy} data-testid="form-new-password">
          {/* Tells a password manager which account the new password belongs to. */}
          <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
          <PasswordField
            ref={newPasswordRef}
            label="New password"
            hint={`For ${email}. Your other devices will be signed out.`}
            error={problem.password}
            testId="input-new-password"
            name="new-password"
            autoComplete="new-password"
            required
          />
          <Button type="submit" className="aria-disabled:opacity-60" aria-disabled={busy} data-testid="button-new-password-submit">
            {busy ? "Saving…" : "Save password and sign in"}
          </Button>
          <Button type="button" variant="link" disabled={busy} onClick={startOver} data-testid="button-new-password-start-over">
            Back to sign in
          </Button>
        </form>
      ) : (
        <CodeStep
          key={step}
          email={email.trim()}
          busy={busy}
          error={problem.code}
          onSubmit={verifyCode}
          onResend={resendCode}
          onStartOver={startOver}
          submitLabel={step === "client-trust" ? "Verify this device" : step === "reset-code" ? "Continue" : "Sign in"}
        />
      )}
      <p className="text-center text-sm">
        <Link href={standardFormHref("/sign-up")} className="inline-flex min-h-11 items-center" data-testid="link-sign-in-create-account">
          Create an account
        </Link>
      </p>
      <p className="text-center text-sm text-muted-foreground">
        Trouble signing in?{" "}
        <Link href={standardFormHref("/sign-in")} className="inline-flex min-h-11 items-center" data-testid="link-sign-in-standard-form">
          Try another method
        </Link>
      </p>
    </div>
  );
}
