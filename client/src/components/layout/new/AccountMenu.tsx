import { useEffect, useRef } from "react";
import { Bookmark, Bell, History, Settings, User, LogOut, LogIn, Palette, Shield, UserPlus } from "lucide-react";
import { requestClerk } from "@/lib/clerk-bridge";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import AccountPill, { type AccountPillProps } from "./AccountPill";

/** How the visitor asked for the menu before it had loaded. */
export type MenuIntent = "pointer" | "Enter" | " " | "ArrowDown";

export interface AccountMenuProps extends AccountPillProps {
  unreadCount: number;
  guestSavedCount: number;
  navigate: (to: string) => void;
  onSignIn: () => void;
  onLogout?: () => void;
}

/** The account menu; a separate chunk, so Radix's menu stays out of the entry. */
export default function AccountMenu({
  user, reviewAlert, unreadCount, guestSavedCount, navigate, onSignIn, onLogout, takeFocus, intent,
}: AccountMenuProps & { takeFocus: boolean; intent: MenuIntent | null }) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  // Hand over from the placeholder: keep its focus and replay its press as the
  // event Radix listens for. A passive effect in the parent runs after the
  // menu's own, so the menu already knows whether the keyboard opened it.
  useEffect(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    if (takeFocus) trigger.focus({ preventScroll: true });
    if (!intent) return;
    trigger.dispatchEvent(intent === "pointer"
      ? new PointerEvent("pointerdown", { bubbles: true, cancelable: true, button: 0, pointerType: "mouse" })
      : new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: intent }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the handover happens once, on mount
  }, []);

  return (
    <DropdownMenu modal={false} onOpenChange={(open) => { if (open) requestClerk(); }}>
      <DropdownMenuTrigger asChild>
        <AccountPill ref={triggerRef} user={user} reviewAlert={reviewAlert} onPointerEnter={requestClerk} />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="header-account-menu w-56" align="end" sideOffset={8}>
        <DropdownMenuLabel className="font-normal">
          {user ? <div className="flex min-w-0 flex-col space-y-1">
            <p className="truncate text-sm font-medium">{user.name?.trim() ? user.name : user.email}</p>
            <p className="break-all text-xs text-muted-foreground">{user.email}</p>
          </div> : "Your account"}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {!user && <DropdownMenuItem onSelect={onSignIn} aria-label="Sign in"><LogIn className="mr-2 h-4 w-4" />Sign in</DropdownMenuItem>}
        {!user && <DropdownMenuItem onSelect={() => navigate("/sign-up")}><UserPlus className="mr-2 h-4 w-4" />Sign up</DropdownMenuItem>}
        {user && <>
          <DropdownMenuItem onSelect={() => navigate("/profile")}><User className="mr-2 h-4 w-4" />Profile</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate("/continue-learning")}><History className="mr-2 h-4 w-4" />Continue Learning</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate("/bookmarks")}><Bookmark className="mr-2 h-4 w-4" />Bookmarks</DropdownMenuItem>
          {reviewAlert && <DropdownMenuItem onSelect={() => navigate("/admin/approvals")}><Shield className="mr-2 h-4 w-4 shrink-0" />{reviewAlert}</DropdownMenuItem>}
          <DropdownMenuItem onSelect={() => navigate("/notifications")} data-testid="button-notifications" aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}>
            <Bell className="mr-2 h-4 w-4" />Notifications
            {unreadCount > 0 && <span className="ml-auto" data-testid="badge-notification-count">{unreadCount > 99 ? "99+" : unreadCount}</span>}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate("/settings")}><Settings className="mr-2 h-4 w-4" />Settings</DropdownMenuItem>
        </>}
        {!user && guestSavedCount > 0 && <DropdownMenuItem onSelect={() => navigate("/bookmarks")} data-testid="button-guest-saved" aria-label={`Saved resources, ${guestSavedCount} on this device`}>
          <Bookmark className="mr-2 h-4 w-4" />Saved resources <span className="ml-auto" data-testid="badge-guest-saved-count">{guestSavedCount > 99 ? "99+" : guestSavedCount}</span>
        </DropdownMenuItem>}
        <DropdownMenuItem onSelect={() => navigate("/settings/theme")} aria-label="Theme Settings" title="Theme settings"><Palette className="mr-2 h-4 w-4" />Theme Settings</DropdownMenuItem>
        {user?.role === "admin" && <DropdownMenuItem onSelect={() => navigate("/admin")}><Shield className="mr-2 h-4 w-4" />Admin</DropdownMenuItem>}
        {user && <><DropdownMenuSeparator /><DropdownMenuItem onSelect={onLogout}><LogOut className="mr-2 h-4 w-4" />Sign out</DropdownMenuItem></>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
