import { useLayoutEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Bell, Check, Clock3, Eye, Info, Mail, Pause, Play, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { queryUnavailableReason } from "@/lib/query-availability";
import {
  trackDigestPreviewItemOpened,
  trackNotificationPreferenceChanges,
  trackNotificationsPaused,
  trackNotificationsResumed,
  trackNotificationsUnsubscribedAll,
} from "@/lib/analytics-notifications";
import type { DigestPreview, NotificationPreferencesPatch, NotificationPreferencesResponse, NotificationPreferencesUpdate } from "@shared/notifications";
import { DIGEST_CADENCES, notificationPreferencesUpdateSchema } from "@shared/notifications";
import { describeWriteError, NOTHING_CHANGED_OUTCOME } from "@/lib/apiError";
import { RetryButton } from "@/components/layout/StatePanel";
import EmailVerifyPanel from "./EmailVerifyPanel";

// "Biweekly" reads as twice a week to many people; the digest runs every 14 days.
const CADENCE_LABELS: Record<(typeof DIGEST_CADENCES)[number], string> = {
  weekly: "Weekly",
  biweekly: "Every 2 weeks",
  monthly: "Monthly",
};

const localTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
};

const defaults = (): NotificationPreferencesUpdate => ({
  emailDigestEnabled: false,
  inAppEnabled: false,
  includeNewResources: true,
  includeWatchNext: true,
  includeJourneyStep: true,
  cadence: "weekly",
  timezone: localTimezone(),
  pausedUntil: null,
});

const PAUSE_DAYS = 7;

const formValues = (data: NotificationPreferencesResponse): NotificationPreferencesUpdate => ({
  emailDigestEnabled: data.emailDigestEnabled,
  inAppEnabled: data.inAppEnabled,
  includeNewResources: data.includeNewResources,
  includeWatchNext: data.includeWatchNext,
  includeJourneyStep: data.includeJourneyStep,
  cadence: data.cadence,
  timezone: data.timezone ?? localTimezone(),
  pausedUntil: data.pausedUntil,
});

// The stored value of just the named fields.
const storedFields = (data: NotificationPreferencesResponse, keys: string[]) => {
  const stored = formValues(data);
  return Object.fromEntries(keys.map((key) => [key, stored[key as keyof NotificationPreferencesUpdate]]));
};

function isEmailUnverifiedError(error: unknown): boolean {
  try {
    return (JSON.parse((error as { body?: string })?.body ?? "") as { code?: string }).code === "email_unverified";
  } catch {
    return false;
  }
}

// What a save was for, plus the last server-confirmed preferences it replaces,
// so analytics compares server state to server state (never unsaved edits).
// "save" PUTs the whole form; the quick actions PATCH only their own fields, so
// they never store the time zone the form merely suggests.
type SaveAction = "save" | "pause" | "resume" | "unsubscribe_all";
type SaveRequest =
  | { action: "save"; body: NotificationPreferencesUpdate; previous: NotificationPreferencesUpdate | null }
  | { action: Exclude<SaveAction, "save">; body: NotificationPreferencesPatch; previous: NotificationPreferencesUpdate | null };

function trackConfirmedSave({ action, previous }: SaveRequest, saved: NotificationPreferencesResponse) {
  if (action === "pause") trackNotificationsPaused(PAUSE_DAYS);
  else if (action === "resume") trackNotificationsResumed();
  else if (action === "unsubscribe_all") {
    trackNotificationsUnsubscribedAll({
      emailDigest: Boolean(previous?.emailDigestEnabled) && !saved.emailDigestEnabled,
      inApp: Boolean(previous?.inAppEnabled) && !saved.inAppEnabled,
    });
  } else trackNotificationPreferenceChanges(previous, saved);
}

function Toggle({ checked, onChange, label, description, icon: Icon }: { checked: boolean; onChange: (value: boolean) => void; label: string; description: string; icon: typeof Mail }) {
  return (
    <label className="flex min-h-[64px] cursor-pointer items-center gap-3 rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-3 py-3 transition-colors hover:border-[var(--accent)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--accent)]">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--accent)] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[var(--surface-2)] ${checked ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--bg)]" : "border-[var(--border-strong)] text-transparent"}`}>
        <Icon className="h-3.5 w-3.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{label}</span>
        <span className="mt-0.5 block text-xs text-[color:var(--text-2)]">{description}</span>
      </span>
      <span className="sr-only">{checked ? "On" : "Off"}</span>
    </label>
  );
}

function isValidTimezone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat(undefined, { timeZone: timezone.trim() });
    return timezone.trim().length > 0;
  } catch {
    return false;
  }
}

export default function NotificationPreferencesCard() {
  const preferencesQuery = useQuery<NotificationPreferencesResponse>({
    queryKey: ["/api/notification-preferences"],
  });
  const previewQuery = useQuery<DigestPreview>({
    queryKey: ["/api/digests/preview"],
  });
  const [values, setValues] = useState<NotificationPreferencesUpdate>(defaults);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [timezoneError, setTimezoneError] = useState<string | null>(null);
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);

  // Unsaved edits survive a refetch and the quick actions below; only an
  // explicit "Save choices" commits them.
  const [dirty, setDirty] = useState(false);
  const savedValues = useMemo<NotificationPreferencesUpdate | null>(
    () => (preferencesQuery.data ? formValues(preferencesQuery.data) : null),
    [preferencesQuery.data],
  );
  // Fields a failed quick action touched, until the stored values are read back.
  // Save sends the whole form, so it waits for them.
  const [unconfirmed, setUnconfirmed] = useState<string[]>([]);

  // C6-V3-02: the form is only rendered once real saved values exist (below),
  // and they are applied before paint, so the defaults above are never shown or
  // edited and an edit can't pin defaults over what the server has saved.
  useLayoutEffect(() => {
    if (savedValues && !dirty) setValues(savedValues);
  }, [savedValues, dirty]);

  // A failed re-read keeps the values already loaded, so the form stays.
  const unavailable = savedValues ? null : queryUnavailableReason(preferencesQuery);
  const saveMutation = useMutation({
    mutationFn: ({ action, body }: SaveRequest) =>
      apiRequest("/api/notification-preferences", { method: action === "save" ? "PUT" : "PATCH", body: JSON.stringify(body) }),
    onSuccess: (data: NotificationPreferencesResponse, request: SaveRequest) => {
      trackConfirmedSave(request, data);
      if (unconfirmed.length) {
        setValues((current) => ({ ...current, ...storedFields(data, unconfirmed) }));
        setUnconfirmed([]);
      }
      queryClient.setQueryData(["/api/notification-preferences"], data);
      void queryClient.invalidateQueries({ queryKey: ["/api/notification-preferences"] });
      void queryClient.invalidateQueries({ queryKey: ["/api/digests/preview"] });
      setRequestError(null);
    },
    onError: (error) => {
      setSavedMessage(null);
      if (isEmailUnverifiedError(error)) {
        setValues((current) => ({ ...current, emailDigestEnabled: false }));
        setRequestError(null);
        setNeedsEmailVerification(true);
        return;
      }
      setRequestError(describeWriteError(error, { fallback: "We couldn’t save notification preferences.", outcome: NOTHING_CHANGED_OUTCOME }));
    },
  });

  const previewItems = useMemo(() => (previewQuery.data?.sections ?? []).flatMap((section) =>
    section.items.map((item) => ({ ...item, sectionTitle: section.title, sectionKey: section.key }))), [previewQuery.data]);
  const paused = Boolean(values.pausedUntil && new Date(values.pausedUntil).getTime() > Date.now());
  const update = <K extends keyof NotificationPreferencesUpdate>(key: K, value: NotificationPreferencesUpdate[K]) => {
    setSavedMessage(null);
    setDirty(true);
    if (key === "timezone") setTimezoneError(null);
    setValues((current) => ({ ...current, [key]: value }));
  };
  // Puts what the server really holds into the named fields, over unsaved edits.
  const readBack = async (keys: string[]) => {
    const { data, isError } = await preferencesQuery.refetch();
    if (!data || isError) return false;
    setValues((current) => ({ ...current, ...storedFields(data, keys) }));
    setUnconfirmed([]);
    return true;
  };
  const save = () => {
    if (saveMutation.isPending) return;
    if (unconfirmed.length) {
      setSavedMessage(null);
      setRequestError("We couldn’t check what’s saved, so nothing was sent. Try Save choices again.");
      void readBack(unconfirmed).then((ok) => {
        if (ok) setRequestError("The choices below now show what’s saved. Check them, then save again.");
      });
      return;
    }
    if (!isValidTimezone(values.timezone)) {
      setSavedMessage(null);
      setRequestError(null);
      setTimezoneError("Choose a valid IANA time zone.");
      setTimeout(() => document.getElementById("digest-timezone")?.focus(), 0);
      return;
    }
    setTimezoneError(null);
    const parsed = notificationPreferencesUpdateSchema.safeParse(values);
    if (!parsed.success) {
      setSavedMessage(null);
      setRequestError(parsed.error.issues[0]?.message ?? "Check your notification choices.");
      return;
    }
    setRequestError(null);
    saveMutation.mutate({ action: "save", body: parsed.data, previous: savedValues }, {
      onSuccess: () => {
        setSavedMessage("Your choices are saved.");
        setDirty(false);
      },
    });
  };
  // Quick actions send only their own fields, and mirror the change into the
  // form without committing anything else the person has edited but not
  // saved. The confirmation says only what the action saved, so it never
  // vouches for pending edits.
  const saveQuickAction = (action: Exclude<SaveAction, "save">, patch: NotificationPreferencesPatch, done: string) => {
    if (saveMutation.isPending) return; // aria-disabled buttons stay clickable
    // The form shows the change at once. A failure puts back only the fields
    // this action touched, so unsaved edits elsewhere in the form stay.
    const before = Object.fromEntries(
      Object.keys(patch).map((key) => [key, values[key as keyof NotificationPreferencesPatch]]),
    );
    setValues((current) => ({ ...current, ...patch }));
    setRequestError(null);
    const message = dirty ? `${done} Your other changes aren't saved yet — use Save choices.` : done;
    saveMutation.mutate({ action, body: patch, previous: savedValues }, {
      onSuccess: () => setSavedMessage(message),
      onError: () => {
        setValues((current) => ({ ...current, ...before }));
        // The write may have landed although its reply was lost.
        const keys = [...new Set([...unconfirmed, ...Object.keys(patch)])];
        setUnconfirmed(keys);
        void readBack(keys);
      },
    });
  };
  const pause = () => saveQuickAction("pause", { pausedUntil: new Date(Date.now() + PAUSE_DAYS * 86400000).toISOString() }, "Notifications paused.");
  const resume = () => saveQuickAction("resume", { pausedUntil: null }, "Notifications resumed.");
  const unsubscribeAll = () => {
    if (!values.emailDigestEnabled && !values.inAppEnabled) return; // aria-disabled: nothing to turn off
    saveQuickAction("unsubscribe_all", { emailDigestEnabled: false, inAppEnabled: false }, "Email and in-app updates are off.");
  };

  return (
    <Card data-testid="card-notification-preferences">
      <CardHeader>
        <CardTitle id="notification-settings-title" className="flex items-center gap-2"><Bell className="h-5 w-5 text-[var(--accent-ink)]" /> Notifications</CardTitle>
        <CardDescription>Quiet, useful updates for your Awesome Video learning space. Every channel starts off until you explicitly opt in.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {unavailable ? (
          <div className="border border-destructive/40 bg-destructive/10 p-4 text-sm" role="alert" data-testid={`notification-preferences-${unavailable}`}>
            <p>{unavailable === "offline" ? "You’re offline. Your notification choices will load when your connection is back." : "We couldn’t load your notification choices."}</p>
            <RetryButton className="mt-3" label="Try again" focusTarget={() => document.getElementById("notification-settings-title")} onRetry={() => void preferencesQuery.refetch()} />
          </div>
        ) : preferencesQuery.isLoading || !savedValues ? (
          <div className="space-y-3" aria-busy="true"><div className="skeleton h-16 w-full" /><div className="skeleton h-16 w-full" /><div className="skeleton h-10 w-2/3" /></div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Toggle checked={values.emailDigestEnabled} onChange={(v) => update("emailDigestEnabled", v)} label="Email digest" description="A considered digest, never a stream." icon={Mail} />
              <Toggle checked={values.inAppEnabled} onChange={(v) => update("inAppEnabled", v)} label="In-app updates" description="A small inbox inside your account." icon={Bell} />
            </div>
            <div className="flex gap-3 border border-[color-mix(in_srgb,var(--accent)_25%,transparent)] bg-[color-mix(in_srgb,var(--accent)_7%,transparent)] p-4 text-sm">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-ink)]" />
              <p className="text-[color:var(--text-2)]">These channels are independent. Delivery content excludes private notes, learning history, and external URLs.</p>
            </div>
            <section aria-labelledby="notification-sections">
              <h3 id="notification-sections" className="mb-3 text-sm font-semibold">Digest sections</h3>
              <div className="grid gap-2 sm:grid-cols-3">
                {([
                  ["includeNewResources", "New resources"],
                  ["includeWatchNext", "Watch next"],
                  ["includeJourneyStep", "Journey steps"],
                ] as const).map(([key, label]) => (
                  <label key={key} className="flex min-h-[52px] items-center gap-3 border border-[var(--border)] px-3 text-sm">
                    <input type="checkbox" checked={values[key]} onChange={(e) => update(key, e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
                    {label}
                  </label>
                ))}
              </div>
            </section>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label htmlFor="digest-cadence">Cadence</Label><select id="digest-cadence" value={values.cadence} onChange={(e) => update("cadence", e.target.value as NotificationPreferencesUpdate["cadence"])} className="mt-2 min-h-[44px] w-full rounded-md border border-input bg-[var(--surface)] px-3 text-sm">{DIGEST_CADENCES.map((cadence) => <option key={cadence} value={cadence}>{CADENCE_LABELS[cadence]}</option>)}</select></div>
               <div><Label htmlFor="digest-timezone">Time zone</Label><input id="digest-timezone" value={values.timezone} onChange={(e) => update("timezone", e.target.value)} aria-invalid={timezoneError ? true : undefined} aria-describedby={timezoneError ? "digest-timezone-error" : undefined} className={`mt-2 min-h-[44px] w-full rounded-md border bg-[var(--surface)] px-3 text-sm ${timezoneError ? "border-destructive" : "border-input"}`} />{timezoneError ? <p id="digest-timezone-error" className="mt-1 text-xs text-destructive" role="alert">{timezoneError}</p> : null}</div>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4">
               {/* C6-SWEEP-11: one toggle button, so the pressed control is never unmounted. */}
               <Button variant="outline" className="min-h-[44px]" onClick={paused ? resume : pause} aria-disabled={saveMutation.isPending} aria-busy={saveMutation.isPending}>{paused ? <><Play className="mr-2 h-4 w-4" />Resume now</> : <><Pause className="mr-2 h-4 w-4" />Pause for 7 days</>}</Button>
               <Button variant="ghost" className="min-h-[44px] text-[color:var(--text-2)]" onClick={unsubscribeAll} aria-disabled={saveMutation.isPending || (!values.emailDigestEnabled && !values.inAppEnabled)} aria-busy={saveMutation.isPending}>Unsubscribe all</Button>
              <Button className="ml-auto min-h-[44px]" onClick={save} aria-disabled={saveMutation.isPending} aria-busy={saveMutation.isPending}>{saveMutation.isPending ? "Saving…" : "Save choices"}</Button>
            </div>
            {paused ? <p className="flex items-center gap-2 text-xs text-[color:var(--text-2)]"><Clock3 className="h-4 w-4" />Paused until {new Date(values.pausedUntil!).toLocaleDateString()}.</p> : null}
            {needsEmailVerification ? (
              <EmailVerifyPanel reason="Email digests need a verified email address." onVerified={() => {
                setNeedsEmailVerification(false);
                setSavedMessage("Email verified. Turn on Email digest, then choose Save choices.");
              }} />
            ) : null}
            {requestError ? <p className="border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive" role="alert">{requestError}</p> : null}
            {savedMessage ? <p className="flex items-center gap-2 text-sm text-[var(--accent-ink)]" role="status"><Check className="h-4 w-4 shrink-0" />{savedMessage}</p> : null}
            <Separator />
            <section aria-labelledby="digest-preview">
              <div className="flex items-start justify-between gap-3"><div><h3 id="digest-preview" className="flex items-center gap-2 text-sm font-semibold"><Eye className="h-4 w-4 text-[var(--accent-ink)]" />Preview</h3><p className="mt-1 text-xs text-[color:var(--text-2)]">This uses the same rules as delivery.</p></div>{previewQuery.data ? <span className="font-mono text-xs text-[color:var(--text-2)]">{previewQuery.data.itemCount} {previewQuery.data.itemCount === 1 ? "item" : "items"}</span> : null}</div>
              {previewQuery.isLoading ? <div className="mt-3 space-y-2"><div className="skeleton h-12 w-full" /><div className="skeleton h-12 w-full" /></div> : previewQuery.isError ? <p className="mt-3 text-sm text-destructive" role="alert">Preview is unavailable right now. Your choices have not changed.</p> : previewItems.length === 0 ? <div className="mt-3 border border-dashed border-[var(--border-strong)] p-4 text-sm text-[color:var(--text-2)]"><Info className="mb-2 h-4 w-4 text-[var(--accent-ink)]" /><p>No saved content matches these rules yet. When there is something to share, it will appear here.</p></div> : <div className="mt-3 space-y-2">{previewItems.map((item, index) => <Link key={`${item.href}-${index}`} href={item.href} onClick={() => trackDigestPreviewItemOpened({ kind: item.kind, sectionKey: item.sectionKey, position: index + 1 })} className="block border-l-2 border-[var(--accent)] bg-[var(--surface-2)] px-3 py-2 transition-colors hover:bg-[var(--surface-3)]"><span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent-ink)]">{item.sectionTitle}</span><span className="mt-1 block text-sm font-semibold">{item.title}</span><span className="mt-0.5 block text-xs text-[color:var(--text-2)]">{item.description}</span></Link>)}</div>}
            </section>
          </>
        )}
      </CardContent>
    </Card>
  );
}