import StatePanel, { RetryButton } from "@/components/layout/StatePanel";
import { useMutation, useQuery } from "@tanstack/react-query";
import { handoffFocusOnUnmount } from "@/hooks/focus-handoff";
import { Bell, Check, CheckCheck } from "lucide-react";
import { Link } from "wouter";
import SEOHead from "@/components/layout/SEOHead";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { queryUnavailableReason } from "@/lib/query-availability";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { trackNotificationMarkedRead, trackNotificationOpened, trackNotificationsMarkedAllRead } from "@/lib/analytics-notifications";
import "@/styles/pages/account.css";

type Notification = { id: number | string; kind: string; title: string; description: string; href: string; readAt: string | null; createdAt: string };
type NotificationResponse = { notifications: Notification[]; unreadCount: number };
interface ReadRequest { id: Notification["id"]; kind: string; readVia: "opened" | "button" }

const kindLabel: Record<string, string> = { new_resource: "New resource", watch_next: "Watch next", journey_step: "Journey step" };
const actionLabel: Record<string, string> = { new_resource: "View resource", watch_next: "Open in bookmarks", journey_step: "Continue journey" };
const formatDate = (value: string) => new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export default function Notifications() {
  const query = useQuery<NotificationResponse>({ queryKey: ["/api/notifications?limit=50"] });
  const readMutation = useMutation({
    mutationFn: ({ id }: ReadRequest) => apiRequest(`/api/notifications/${id}/read`, { method: "PATCH" }),
    // Mutation-level callbacks still run after an "open" navigates away.
    onSuccess: (data: { id: Notification["id"]; read: boolean }, request: ReadRequest) => {
      trackNotificationMarkedRead(request);
      queryClient.setQueryData<NotificationResponse>(["/api/notifications?limit=50"], (old) => old ? { ...old, unreadCount: Math.max(0, old.unreadCount - (old.notifications.find((n) => n.id === data.id && !n.readAt) ? 1 : 0)), notifications: old.notifications.map((n) => n.id === data.id ? { ...n, readAt: new Date().toISOString() } : n) } : old);
      void queryClient.invalidateQueries({ queryKey: ["/api/notifications?limit=50"] });
    },
  });
  const allMutation = useMutation({
    mutationFn: () => apiRequest("/api/notifications/read-all", { method: "POST" }),
    onSuccess: (data: { updated: number }) => {
      trackNotificationsMarkedAllRead(data.updated);
      queryClient.setQueryData<NotificationResponse>(["/api/notifications?limit=50"], (old) => old ? { ...old, unreadCount: 0, notifications: old.notifications.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })) } : old);
      void queryClient.invalidateQueries({ queryKey: ["/api/notifications?limit=50"] });
    },
  });

  const mutationError = readMutation.error ?? allMutation.error;
  const unavailable = queryUnavailableReason(query);
  const online = useOnlineStatus();
  const stale = !online && Boolean(query.data) && unavailable === null;

  return (
    <div className="account-page account-page--form space-y-8 px-4 py-8 sm:px-6">
      <SEOHead title="Notifications" description="Your Awesome Video updates." noindex />
      <header className="flex flex-col items-start justify-between gap-4 sm:flex-row">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <span aria-hidden="true">──</span> Personal inbox
          </p>
          <h1 className="page-title mt-2 flex items-center gap-3 text-3xl">
            <Bell className="account-accent-icon h-7 w-7" />
            Notifications
          </h1>
          <p className="account-muted mt-2 text-sm">
            A private record of the updates you chose to receive.
          </p>
        </div>
        {query.data && query.data.unreadCount > 0 ? (
          <Button
            variant="outline"
            className="min-h-[44px] shrink-0"
            onClick={(e) => {
              if (allMutation.isPending) return;
              // C6-SWEEP-10: this button is removed once unreadCount hits 0.
              handoffFocusOnUnmount(e.currentTarget);
              allMutation.mutate();
            }}
            aria-disabled={allMutation.isPending}
            aria-busy={allMutation.isPending}
          >
            <CheckCheck className="mr-2 h-4 w-4" />
            Mark all read
          </Button>
        ) : null}
      </header>
      {mutationError ? (
        <p className="account-notification-error p-3 text-sm" role="alert">
          We couldn’t update the read state. Try again.
        </p>
      ) : null}
      {/* Always mounted so the change is announced; visible only with text. */}
      <p className={stale ? "rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm" : "sr-only"} role="status" data-testid="notifications-stale">
        {stale ? "You’re offline — showing your notifications from the last check." : ""}
      </p>
      {query.isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-5" aria-busy="true">
            <div className="skeleton h-20 w-full" />
            <div className="skeleton h-20 w-full" />
            <div className="skeleton h-20 w-full" />
          </CardContent>
        </Card>
      ) : unavailable ? (
        <StatePanel tone="error" label={unavailable === "offline" ? "Offline" : "Error · unavailable"}
          title={unavailable === "offline" ? "You’re offline" : "Couldn’t load your notifications"} inline
          testId={`notifications-${unavailable}`}
          actions={<RetryButton onRetry={() => void query.refetch()} />}>
          {unavailable === "offline"
            ? "Your notifications will load when your connection is back."
            : "Something went wrong while fetching your inbox. Please try again."}
        </StatePanel>
      ) : !query.data?.notifications.length ? (
        <StatePanel tone="empty" label="No notifications" title="Nothing here yet" inline
          actions={<Button asChild variant="outline"><Link href="/settings#notification-settings">Review notification choices</Link></Button>}>
          When you opt in to updates and something matches your choices, it
          will appear in this quiet inbox.
        </StatePanel>
      ) : (
        <Card>
          <CardHeader className="account-notification-header">
            <CardTitle className="text-base">
              {query.data.unreadCount
                ? `${query.data.unreadCount} unread`
                : "All caught up"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ul>
              {query.data.notifications.map((notification) => (
                <li
                  key={notification.id}
                  className={`account-notification-row ${
                    notification.readAt ? "" : "account-notification-row--unread"
                  }`}
                >
                  <div className="flex gap-3 p-4 sm:p-5">
                    <span
                      className={`account-notification-dot mt-1 h-2.5 w-2.5 shrink-0 ${
                        notification.readAt
                          ? "account-notification-dot--read"
                          : "account-notification-dot--unread"
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="eyebrow">
                          {kindLabel[notification.kind] ?? notification.kind}
                        </span>
                        <time
                          className="account-meta text-xs"
                          dateTime={notification.createdAt}
                        >
                          {formatDate(notification.createdAt)}
                        </time>
                      </div>
                      <h2 className="mt-1 text-sm font-semibold">
                        {notification.readAt ? null : <span className="sr-only">Unread: </span>}
                        {notification.title}
                      </h2>
                      <p className="account-muted mt-1 text-sm">
                        {notification.description}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Link
                          href={notification.href}
                          aria-label={`${actionLabel[notification.kind] ?? "Open"}: ${notification.title}`}
                          onClick={() => {
                            trackNotificationOpened({ id: notification.id, kind: notification.kind, unread: !notification.readAt });
                            if (!notification.readAt) {
                              readMutation.mutate({ id: notification.id, kind: notification.kind, readVia: "opened" });
                            }
                          }}
                          className="account-accent inline-flex min-h-[44px] items-center text-sm font-semibold underline underline-offset-4"
                        >
                          {actionLabel[notification.kind] ?? "Open"}
                        </Link>
                        {!notification.readAt ? (
                          <Button
                            variant="ghost"
                            className="min-h-[44px] px-2 text-xs"
                            onClick={(e) => {
                              if (readMutation.isPending) return;
                              // C6-SWEEP-09: becomes a "Read" span on success; focus the row's link.
                              const link = e.currentTarget.parentElement?.querySelector<HTMLElement>("a");
                              handoffFocusOnUnmount(e.currentTarget, () => link);
                              readMutation.mutate({ id: notification.id, kind: notification.kind, readVia: "button" });
                            }}
                            aria-label={`Mark read: ${notification.title}`}
                            aria-disabled={readMutation.isPending}
                            aria-busy={readMutation.isPending}
                          >
                            <Check className="mr-1.5 h-3.5 w-3.5" />
                            Mark read
                          </Button>
                        ) : (
                          <span className="account-meta text-xs">Read</span>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}