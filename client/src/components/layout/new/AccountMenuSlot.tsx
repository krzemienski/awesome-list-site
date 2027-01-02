import { useCallback, useEffect, useRef, useState } from "react";
import { requestClerk } from "@/lib/clerk-bridge";
import { failedChunkUrl } from "@/lib/lazy-optional";
import AccountPill from "./AccountPill";
import type AccountMenuComponent from "./AccountMenu";
import type { AccountMenuProps, MenuIntent } from "./AccountMenu";

let Menu: typeof AccountMenuComponent | null = null;
let pending: Promise<typeof AccountMenuComponent> | null = null;
let failedUrl: string | undefined;
let attempt = 0;

/** One import at a time. The browser caches a failed `import()` by URL, so a
 * retry asks for a URL it has not seen (see lazy-optional.tsx). */
function loadMenu() {
  pending ??= (failedUrl
    ? (import(/* @vite-ignore */ `${failedUrl}?retry=${++attempt}`) as Promise<typeof import("./AccountMenu")>)
    : import("./AccountMenu")
  ).then(
    (module) => (Menu = module.default),
    (error: unknown) => {
      pending = null;
      failedUrl = failedChunkUrl(error) ?? failedUrl;
      throw error;
    },
  );
  return pending;
}

/**
 * The account button, with its menu fetched after the first paint. Until the
 * chunk arrives this is the same button: a press on it is remembered and
 * replayed on the real menu, and if the chunk cannot be fetched the press goes
 * to the page that offers the same actions.
 */
export default function AccountMenuSlot(props: AccountMenuProps) {
  const [loaded, setLoaded] = useState<{ takeFocus: boolean; intent: MenuIntent | null } | null>(
    null,
  );
  const buttonRef = useRef<HTMLButtonElement>(null);
  const intentRef = useRef<MenuIntent | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const mounted = useRef(true);

  const load = useCallback(() => {
    loadMenu().then(
      () => {
        if (!mounted.current) return;
        const takeFocus = document.activeElement === buttonRef.current;
        setLoaded((current) => current ?? { takeFocus, intent: intentRef.current });
      },
      () => {
        if (!mounted.current || !intentRef.current) return;
        intentRef.current = null;
        const { user, navigate, onSignIn } = latest.current;
        if (user) navigate("/profile");
        else onSignIn();
      },
    );
  }, []);

  useEffect(() => {
    mounted.current = true;
    const hasIdle = "requestIdleCallback" in window;
    const idle = hasIdle
      ? window.requestIdleCallback(load, { timeout: 4000 })
      : window.setTimeout(load, 2000);
    // A press elsewhere withdraws the one that is still waiting.
    const withdraw = (event: Event) => {
      if (event.target instanceof Node && !buttonRef.current?.contains(event.target)) intentRef.current = null;
    };
    document.addEventListener("pointerdown", withdraw, true);
    return () => {
      mounted.current = false;
      if (hasIdle) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      document.removeEventListener("pointerdown", withdraw, true);
    };
  }, [load]);

  if (loaded && Menu) return <Menu {...props} {...loaded} />;

  const ask = (intent: MenuIntent) => {
    intentRef.current = intent;
    requestClerk();
    load();
  };
  return (
    <AccountPill
      ref={buttonRef}
      user={props.user}
      reviewAlert={props.reviewAlert}
      aria-haspopup="menu"
      aria-expanded={false}
      data-state="closed"
      onPointerEnter={() => { requestClerk(); load(); }}
      onFocus={load}
      onBlur={() => { intentRef.current = null; }}
      onPointerDown={(event) => { if (event.button === 0 && !event.ctrlKey) ask("pointer"); }}
      onClick={() => { if (!intentRef.current) ask("pointer"); }}
      onKeyDown={(event) => {
        if (event.key === "Escape" || event.key === "Tab") intentRef.current = null;
        if (event.key !== "Enter" && event.key !== " " && event.key !== "ArrowDown") return;
        event.preventDefault();
        ask(event.key);
      }}
    />
  );
}
