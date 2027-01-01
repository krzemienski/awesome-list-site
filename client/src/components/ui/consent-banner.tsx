import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useAppBottomInset } from "@/hooks/use-app-bottom-inset";
import {
  ANALYTICS_VENDORS,
  getAnalyticsConsent,
  isConsentDecidedOrDismissed,
  isConsentDismissedForSession,
  dismissConsentForSession,
  setAnalyticsConsent,
  optOutGA,
} from "@/lib/analytics";
import { startAnalyticsOnThisPage } from "@/lib/analytics-start";
import { optOutMixpanel } from "@/lib/mixpanel";
import { optOutPosthog } from "@/lib/posthog";
import { optOutAmplitude } from "@/lib/amplitude";
import { clearAcquisition } from "@/lib/acquisition";
import { adoptSavedGrant, isAnalyticsSuppressed, syncReplitPageviewOptOut } from "@/lib/analytics-suppression";
import { documentTemplate } from "@shared/doc-template";
import { viewportClass, type ConsentOutcome } from "@shared/consent-telemetry";
import "@/styles/pages/system-overlays.css";
import { useHomeBoot } from "@/lib/home-boot";

// R5-025 (run24): custom event that re-opens the consent banner. Dispatched
// by the "Cookie settings" links in Footer and /privacy via
// openCookieSettings() so users can change a persisted consent choice.
function stopAnalytics() {
  optOutGA();
  optOutMixpanel();
  optOutPosthog();
  optOutAmplitude();
  clearAcquisition();
  syncReplitPageviewOptOut();
}

const OPEN_COOKIE_SETTINGS_EVENT = "open-cookie-settings";
export function openCookieSettings() {
  window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
}

/**
 * Anonymous outcome counter (`POST /api/telemetry/consent`): three enum values,
 * no cookie, no id. It runs whatever the visitor chose, because the point is to
 * measure how many visitors the consent-gated analytics tools never see.
 */
function sendConsentOutcome(outcome: ConsentOutcome) {
  // Automated, QA and admin sessions stay out of the counts, as in every other analytics path.
  if (isAnalyticsSuppressed()) return;
  // The page type and screen class are fixed when `shown` is sent, so the
  // visitor's answer is counted against the page that showed the banner.
  if (outcome === "shown" || !shownContext) {
    shownContext = {
      template: documentTemplate(window.location.pathname),
      viewport_class: viewportClass(window.innerWidth),
    };
  }
  const body = JSON.stringify({ outcome, ...shownContext });
  const url = "/api/telemetry/consent";
  try {
    if (navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" }))) return;
    void fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Telemetry never gets in the way of the consent choice.
  }
}

let shownContext: { template: ReturnType<typeof documentTemplate>; viewport_class: ReturnType<typeof viewportClass> } | null = null;

/** One `shown` per page load: SPA navigation and re-renders keep this module alive. */
let shownReported = false;

/** False when this build has no analytics vendor keys, so there is nothing to consent to. */
export const hasAnalyticsVendors = ANALYTICS_VENDORS.length > 0;

const vendorList = new Intl.ListFormat("en", { type: "conjunction" }).format(ANALYTICS_VENDORS);

// BUG-020 (run13): analytics consent banner. Google Analytics loads ONLY
// after an explicit "Accept" (see the consent gate inside initGA); declining
// keeps the site fully functional with zero analytics. The choice persists in
// localStorage, so the banner appears once per browser.
export default function ConsentBanner() {
  const homeBoot = useHomeBoot();
  const isInitialHomeHydration = homeBoot?.isAnonymous === true;
  // The first client render must use the same public cookie value as SSR.
  // Legacy localStorage is reconciled after hydration by the normal decision
  // path, while new choices mirror to the cookie in setAnalyticsConsent().
  const [choiceMade, setChoiceMade] = useState(
    () => isInitialHomeHydration
      ? homeBoot?.consent !== null
      : isConsentDecidedOrDismissed(),
  );
  // Cookie settings is a modal dialog, separate from the first-visit banner:
  // it shows the saved choice, lets the visitor change it, and Cancel/Escape
  // leave that choice exactly as it was.
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [draft, setDraft] = useState<"granted" | "denied" | "">("");
  const [savedChoice, setSavedChoice] = useState(getAnalyticsConsent);
  // True once the visitor picked a radio in the open dialog; a deliberate,
  // unsaved pick must survive a decision made in another tab.
  const draftEditedRef = useRef(false);
  // Whether this tab already knows of a grant: main.tsx starts the tools after
  // first paint for one that is there at first render.
  const grantSeenRef = useRef<boolean | null>(null);
  grantSeenRef.current ??= getAnalyticsConsent() === "granted";
  const [legacyConsentReconciled, setLegacyConsentReconciled] = useState(
    () => !isInitialHomeHydration,
  );
  // Never paint an inert banner over the server document. Wait for page
  // content and a paint before showing live controls; routes without a
  // visible heading still get the choice after a bounded delay.
  const [painted, setPainted] = useState(false);
  useEffect(() => {
    if (!hasAnalyticsVendors || choiceMade || !legacyConsentReconciled) return;
    let frame = 0;
    const reveal = () => { observer.disconnect(); setPainted(true); };
    const observer = new MutationObserver(check);
    const timeout = window.setTimeout(reveal, 3000);
    function check() {
      if (document.getElementById("ssr-seo-hold") || document.documentElement.hasAttribute("data-home-layout-pending") ||
          !document.querySelector("#root h1:not(.sr-only)")) return;
      observer.disconnect();
      window.clearTimeout(timeout);
      frame = requestAnimationFrame(() => { frame = requestAnimationFrame(reveal); });
    }
    observer.observe(document.body, { childList: true, subtree: true });
    observer.observe(document.documentElement, { attributeFilter: ["data-home-layout-pending"] });
    check();
    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
      cancelAnimationFrame(frame);
    };
  }, [choiceMade, legacyConsentReconciled]);
  const bannerRef = useRef<HTMLDivElement | null>(null);
  // Two consumers of the same node: `bannerRef` for the focus move on re-open,
  // and state so the inset hook re-observes if React ever swaps the element.
  const [bannerEl, setBannerEl] = useState<HTMLDivElement | null>(null);
  const attachBanner = useCallback((node: HTMLDivElement | null) => {
    bannerRef.current = node;
    setBannerEl(node);
  }, []);
  // Closing unmounts the banner, so a keyboard user focused inside it would
  // drop to BODY. Remember who re-opened it and hand focus back there (or to
  // the main landmark when the banner appeared on its own).
  const openerRef = useRef<HTMLElement | null>(null);
  const restoreFocusRef = useRef(false);
  const closeBanner = useCallback(() => {
    const banner = bannerRef.current;
    // A duplicate close after the banner node detached must not clear a
    // handoff the first close already queued for the focus effect.
    if (banner) restoreFocusRef.current = banner.contains(document.activeElement);
    setChoiceMade(true);
  }, []);

  useEffect(() => {
    if (!choiceMade || !restoreFocusRef.current) return;
    restoreFocusRef.current = false;
    const opener = openerRef.current;
    openerRef.current = null;
    if (opener?.isConnected) {
      opener.focus();
    } else {
      document.getElementById("main")?.focus({ preventScroll: true });
    }
  }, [choiceMade]);

  // Task #380: the banner no longer reaches into layout it does not own. It is
  // the last row of the #root column (index.css), `position: sticky; bottom: 0`
  // at every width, so normal flow keeps page content and the footer clear of
  // it without any padding written onto body, #root or the footer's container.
  // Being last in the DOM and last on screen at every width keeps focus order
  // and visual order the same (WCAG 2.4.3). The one thing flow cannot move is
  // viewport-fixed UI, which reads the shell's --app-bottom-inset instead.
  useAppBottomInset(bannerEl, !choiceMade);

  // Existing installations stored consent only in localStorage. New decisions
  // also set a small same-site cookie for SSR, while this one-time post-hydrate
  // reconciliation preserves the legacy value without a server/client mismatch.
  useEffect(() => {
    if (!homeBoot || legacyConsentReconciled) return;
    const legacyConsent = getAnalyticsConsent();
    if (homeBoot?.consent === null && legacyConsent !== null) {
      // Migrate the legacy choice to the public SSR cookie without changing
      // its analytics semantics. This is intentionally post-hydration.
      setAnalyticsConsent(legacyConsent);
      setChoiceMade(true);
    } else if (homeBoot?.consent === null && isConsentDismissedForSession()) {
      setChoiceMade(true);
    }
    setLegacyConsentReconciled(true);
  }, [homeBoot, isInitialHomeHydration, legacyConsentReconciled]);


  // R4-071 / BUG-054 (run26): the banner used to steal focus on mount, which
  // made its Privacy link the page's FIRST tab stop — ahead of the skip link
  // (WCAG 2.4.1). It no longer autofocuses on initial appearance (it renders
  // after the router in App.tsx, so keyboard users reach its controls right
  // after the page content); focus IS moved here on the explicit
  // "Cookie settings" re-open below, because that's a user-initiated action.
  // R5-025 (run24): Escape is dismiss-ONLY — it hides the banner for this
  // session without persisting any choice (the old behavior silently wrote a
  // permanent "denied" the user never knowingly made). The dismissal is kept
  // in sessionStorage, so reloads and navigation in this tab keep it hidden;
  // a new session shows the banner again because localStorage stays null.
  useEffect(() => {
    if (choiceMade || !painted) return;
    const onKeyDown = (e: KeyboardEvent) => {
      // An overlay that consumed this Escape (Radix dialogs, sheets and the
      // search palette preventDefault when they close) owns it; the banner
      // only dismisses on an Escape nothing else claimed.
      if (e.key !== "Escape" || e.defaultPrevented) return;
      sendConsentOutcome("dismissed");
      dismissConsentForSession();
      closeBanner();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [choiceMade, closeBanner, painted]);

  const bannerVisible = painted && hasAnalyticsVendors && !choiceMade && legacyConsentReconciled;
  useEffect(() => {
    if (!bannerVisible || shownReported) return;
    shownReported = true;
    sendConsentOutcome("shown");
  }, [bannerVisible]);

  const openSettings = useCallback(() => {
    // The dialog preselects the saved choice; with none saved (the banner
    // was dismissed with Escape) nothing is preselected and Save waits.
    draftEditedRef.current = false;
    setSavedChoice(getAnalyticsConsent());
    setDraft(getAnalyticsConsent() ?? "");
    setSettingsOpen(true);
  }, []);

  // R5-025 (run24): consent-reset path. "Cookie settings" links (Footer,
  // /privacy) dispatch this event to re-open the banner so a persisted choice
  // (or an Escape dismissal) can always be revisited in-product.
  useEffect(() => {
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, openSettings);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, openSettings);
  }, [openSettings]);

  // A choice made in another tab starts or stops this tab’s SDKs as well as its UI.
  // A visible first-visit banner is dismissed through closeBanner (which keeps
  // focus handling); an open, untouched settings draft follows the stored
  // choice, while a draft the visitor edited is left for them to Save/Cancel.
  useEffect(() => {
    const apply = () => {
      const stored = getAnalyticsConsent();
      setSavedChoice(stored);
      if (stored === null) return;
      if (!choiceMade) closeBanner();
      if (settingsOpen && !draftEditedRef.current) setDraft(stored);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key !== "analytics-consent" && e.key !== null) return;
      adoptSavedGrant(e.newValue);
      const granted = getAnalyticsConsent() === "granted";
      if (!granted) {
        grantSeenRef.current = false;
        stopAnalytics();
      }
      window.dispatchEvent(new Event("analytics-consent-changed"));
      apply();
      // Two quick changes arrive as two events that both read the last choice:
      // only the one that brought the grant starts the tools.
      if (granted && e.newValue === "granted") {
        grantSeenRef.current = true;
        startAnalyticsOnThisPage();
      }
    };
    window.addEventListener("storage", onStorage);
    // Render/open read the preference before this listener existed; re-read
    // once now that it is registered so a save in that gap is not lost. Wait
    // for the one-time legacy reconciliation so it keeps owning that path.
    if (legacyConsentReconciled) {
      apply();
      // A grant saved in that gap was not there at first render: start for it.
      if (!grantSeenRef.current && getAnalyticsConsent() === "granted") {
        grantSeenRef.current = true;
        startAnalyticsOnThisPage();
      }
    }
    return () => window.removeEventListener("storage", onStorage);
  }, [choiceMade, settingsOpen, legacyConsentReconciled, closeBanner]);

  if (!hasAnalyticsVendors) return null;

  // ph-no-capture on the banner and dialog roots keeps PostHog autocapture off
  // these controls: the Decline/Save click would otherwise be queued while
  // consent is still on and sent after the visitor said no.
  const decide = (value: "granted" | "denied") => {
    // Count only answers to the banner itself, not later changes in Cookie settings.
    if (!choiceMade) sendConsentOutcome(value === "granted" ? "granted" : "declined");
    setAnalyticsConsent(value);
    closeBanner();
    grantSeenRef.current = value === "granted";
    if (value === "granted") {
      startAnalyticsOnThisPage();
    } else {
      // Consent revoked (possibly after a prior grant via Cookie settings):
      // stop every vendor immediately and clear any app-side pending events.
      stopAnalytics();
    }
  };

  const settingsDialog = (
    <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
      <DialogContent className="ph-no-capture" data-testid="cookie-settings-dialog">
        <DialogHeader>
          <DialogTitle>Cookie settings</DialogTitle>
          <DialogDescription>
            We use analytics ({vendorList}) to understand how the site is used — only if you allow
            it. Decline and none of them load. Unless you decline, our host Replit counts page views
            without cookies; Decline stops that on this browser.
            {ANALYTICS_VENDORS.includes("Mixpanel")
              ? " Allow and, if you are signed in, analytics can use your account ID, but not your name or email."
              : ""}{" "}
            {savedChoice === null
              ? "You have not chosen yet."
              : `Your saved choice is ${savedChoice === "granted" ? "Allow" : "Decline"}; Cancel keeps it unchanged.`}{" "}
            See our{" "}
            <Link href="/privacy" onClick={() => setSettingsOpen(false)} className="system-consent-banner__privacy-link" data-testid="cookie-settings-privacy-link">
              Privacy Policy
            </Link>
          </DialogDescription>
        </DialogHeader>
        <RadioGroup
          value={draft}
          onValueChange={(v) => {
            draftEditedRef.current = true;
            setDraft(v as "granted" | "denied");
          }}
          aria-label="Analytics cookies"
          data-testid="cookie-settings-choice"
        >
          <div className="flex min-h-[44px] items-center gap-3">
            <RadioGroupItem value="granted" id="cookie-settings-granted" data-testid="cookie-settings-granted" />
            <Label htmlFor="cookie-settings-granted" className="flex min-h-[44px] flex-1 cursor-pointer items-center">Allow analytics</Label>
          </div>
          <div className="flex min-h-[44px] items-center gap-3">
            <RadioGroupItem value="denied" id="cookie-settings-denied" data-testid="cookie-settings-denied" />
            <Label htmlFor="cookie-settings-denied" className="flex min-h-[44px] flex-1 cursor-pointer items-center">Decline analytics</Label>
          </div>
        </RadioGroup>
        <DialogFooter className="gap-2">
          <Button variant="ghost" className="min-h-[44px]" onClick={() => setSettingsOpen(false)} data-testid="cookie-settings-cancel">Cancel</Button>
          <Button
            className="min-h-[44px]"
            disabled={draft === ""}
            onClick={() => {
              if (draft === "") return;
              if (draft !== getAnalyticsConsent()) decide(draft);
              setSettingsOpen(false);
            }}
            data-testid="cookie-settings-save"
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  // One stable tree: the dialog stays mounted while the banner appears and
  // disappears, so saving a choice never remounts it (and drops focus return).
  const banner = !bannerVisible ? null : (
    <div
      ref={attachBanner}
      role="region"
      aria-label="Analytics consent"
      tabIndex={-1}
      className="system-consent-banner outline-none ph-no-capture"
      data-testid="consent-banner"
    >
      <div className="system-consent-banner__inner mx-auto w-full flex flex-col items-start gap-2 px-4 py-2 sm:flex-row sm:items-center sm:gap-3 sm:px-6 sm:py-3 md:px-12">
        <p className="system-consent-banner__copy flex-1 text-xs sm:text-sm">
          {/* Two short lines on phones: one wrapped block would be larger than the
              page heading and count as the page's main content. */}
          <span className="max-sm:block">We use analytics only if you allow it.</span>{" "}
          <span className="max-sm:block">
            <button
              type="button"
              className="system-consent-banner__details"
              onClick={openSettings}
              data-testid="consent-details"
            >
              Details
            </button>{" "}
          See our{" "}
          {/* An inline link in running text is exempt from the 24px target
              minimum (WCAG 2.5.8); a taller box would stretch its line. */}
          <Link
            href="/privacy"
            className="system-consent-banner__privacy-link"
            data-testid="consent-privacy-link"
          >
            Privacy Policy
          </Link>
          .
          </span>
        </p>
        <div className="system-consent-banner__actions flex shrink-0 items-center gap-2 max-sm:w-full">
          <Button
            variant="ghost"
            size="sm"
            className="system-consent-banner__action min-h-[44px] max-sm:flex-1"
            onClick={() => decide("denied")}
            data-testid="consent-decline"
          >
            Decline
          </Button>
          {/* Not a primary: the banner overlays pages that own their one primary action. */}
          <Button
            variant="outline"
            size="sm"
            className="system-consent-banner__action min-h-[44px] max-sm:flex-1"
            onClick={() => decide("granted")}
            data-testid="consent-accept"
          >
            Allow analytics
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {settingsDialog}
      {banner}
    </>
  );
}
