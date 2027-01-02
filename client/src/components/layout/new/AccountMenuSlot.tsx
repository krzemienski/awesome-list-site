import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { requestClerk } from "@/lib/clerk-bridge";
import { retryingImport } from "@/lib/lazy-optional";
import AccountPill from "./AccountPill";
import type AccountMenuComponent from "./AccountMenu";
import type { AccountMenuProps, MenuIntent } from "./AccountMenu";

let Menu: typeof AccountMenuComponent | null = null;
let pending: Promise<typeof AccountMenuComponent> | null = null;
const importMenu = retryingImport(() => import("./AccountMenu"));

/** One import at a time; after a failure the next call asks the server again. */
function loadMenu() {
  pending ??= importMenu().then(
    (module) => (Menu = module.default),
    (error: unknown) => {
      pending = null;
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
  const pointerPress = useRef(false);
  const [path] = useLocation();
  const search = useSearch();

  // Going to another page, Back included, withdraws a press that is still waiting.
  useEffect(() => {
    intentRef.current = null;
  }, [path, search]);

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
    // So do a press elsewhere, Escape and Tab. Heard on the document because
    // Safari does not focus a button that is clicked.
    const withdrawPress = (event: PointerEvent) => {
      if (event.target instanceof Node && !buttonRef.current?.contains(event.target)) intentRef.current = null;
    };
    const withdrawKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Tab") intentRef.current = null;
    };
    document.addEventListener("pointerdown", withdrawPress, true);
    document.addEventListener("keydown", withdrawKey, true);
    return () => {
      mounted.current = false;
      if (hasIdle) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      document.removeEventListener("pointerdown", withdrawPress, true);
      document.removeEventListener("keydown", withdrawKey, true);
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
      onPointerCancel={() => {
        pointerPress.current = false;
        intentRef.current = null;
      }}
      onPointerDown={(event) => {
        if (event.button !== 0 || event.ctrlKey) return;
        pointerPress.current = true;
        ask("pointer");
      }}
      // One press, one action: the click that ends a pointer press asks nothing
      // more, even if that press has already failed over to sign-in.
      onClick={() => {
        if (!pointerPress.current && !intentRef.current) ask("pointer");
        pointerPress.current = false;
      }}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " " && event.key !== "ArrowDown") return;
        event.preventDefault();
        if (!event.repeat) ask(event.key);
      }}
    />
  );
}
