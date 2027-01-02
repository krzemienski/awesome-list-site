import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { Bell, LogIn } from "lucide-react";
import type { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";

export interface AccountPillProps {
  user?: ReturnType<typeof useAuth>["user"];
  reviewAlert?: string | null | false;
}

/** The header's account button, shared by the placeholder and the loaded menu
 * so swapping one for the other changes nothing on screen. */
const AccountPill = forwardRef<HTMLButtonElement, AccountPillProps & ComponentPropsWithoutRef<"button">>(
  function AccountPill({ user, reviewAlert, ...props }, ref) {
    const firstName = user?.name?.trim() ? user.name.trim().split(/\s+/)[0] : "Account";
    return (
      <button ref={ref} type="button" className="user-pill" {...props}>
        {user ? <Avatar className="header-avatar" aria-hidden="true">
          <AvatarImage src={user.avatar} alt="" />
          {/* The header chip shows one letter, as in the reference design. */}
          <AvatarFallback>{Array.from(getInitials(user.name, user.email))[0]}</AvatarFallback>
        </Avatar> : <span className="header-avatar"><LogIn size={12} aria-hidden="true" /></span>}
        {reviewAlert && <Bell size={15} aria-label={reviewAlert} />}
        <span className="header-account-name hide-mobile" aria-hidden="true">{user ? firstName : "Sign in"}</span>
        <span className="sr-only">{user ? firstName : "Sign in"}, account menu</span>
      </button>
    );
  },
);

export default AccountPill;
