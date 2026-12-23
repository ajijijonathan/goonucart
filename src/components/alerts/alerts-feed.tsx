"use client";

import * as React from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bell,
  CheckCheck,
  KeyRound,
  Megaphone,
  MessageSquareText,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import {
  deleteNotificationAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/actions/deals";
import { Button } from "@/components/ui/button";
import { formatRelativeTime } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { Tables } from "@/lib/types/database";

type NotificationRow = Tables<"notifications">;

function getAlertIcon(type: string) {
  switch (type) {
    case "request_match":
      return Megaphone;
    case "new_offer":
    case "offer_accepted":
    case "offer_declined":
      return MessageSquareText;
    case "deal_created":
    case "deal_completed":
    case "deal_cancelled":
      return KeyRound;
    case "rating_received":
      return Star;
    case "verification_approved":
    case "verification_rejected":
      return BadgeCheck;
    default:
      return Bell;
  }
}

export function AlertsFeed({
  userId,
  initialAlerts,
}: {
  userId: string;
  initialAlerts: NotificationRow[];
}) {
  const [alerts, setAlerts] = React.useState<NotificationRow[]>(initialAlerts);
  const [isMarkingAll, startMarkAll] = React.useTransition();

  React.useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`alerts:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const incoming = payload.new as NotificationRow;
          setAlerts((prev) => {
            if (prev.some((a) => a.id === incoming.id)) return prev;
            return [incoming, ...prev];
          });
          toast.info(incoming.title, { description: incoming.body });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const updated = payload.new as NotificationRow;
          setAlerts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const removedId = (payload.old as { id?: string })?.id;
          if (removedId) {
            setAlerts((prev) => prev.filter((a) => a.id !== removedId));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const unreadCount = alerts.filter((a) => !a.is_read).length;

  async function handleRead(id: string) {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, is_read: true } : a)));
    await markNotificationReadAction(id);
  }

  async function handleDelete(id: string) {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    await deleteNotificationAction(id);
  }

  function handleMarkAll() {
    setAlerts((prev) => prev.map((a) => ({ ...a, is_read: true })));
    startMarkAll(async () => {
      await markAllNotificationsReadAction();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-block h-2 w-2 rounded-full bg-success animate-pulse" />
          <span>Live updates active • {unreadCount} unread</span>
        </div>

        {unreadCount > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isMarkingAll}
            onClick={handleMarkAll}
          >
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </Button>
        )}
      </div>

      {alerts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
            <Bell className="h-6 w-6" />
          </div>
          <h2 className="text-base font-extrabold">All caught up!</h2>
          <p className="mx-auto max-w-md text-sm text-muted-foreground">
            You&apos;ll get instant alerts here when buyers post requests in categories you follow, sellers send offers, or a 4-digit handover code is issued.
          </p>
          <Button size="sm" variant="outline" asChild>
            <Link href="/requests">Follow Categories on Requests</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {alerts.map((alert) => {
            const Icon = getAlertIcon(alert.type);
            const inner = (
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <span
                  className={cn(
                    "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                    alert.is_read
                      ? "bg-secondary text-muted-foreground"
                      : "bg-primary/12 text-primary"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p
                      className={cn(
                        "text-sm leading-snug truncate",
                        alert.is_read ? "font-semibold text-foreground/85" : "font-extrabold text-foreground"
                      )}
                    >
                      {alert.title}
                    </p>
                    {!alert.is_read && (
                      <span className="h-2 w-2 rounded-full bg-brand-orange shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{alert.body}</p>
                  <p className="text-[11px] text-muted-foreground/80 pt-0.5">
                    {formatRelativeTime(alert.created_at)}
                  </p>
                </div>
              </div>
            );

            return (
              <div
                key={alert.id}
                className={cn(
                  "flex items-start justify-between gap-2 rounded-2xl border p-4 transition-colors",
                  alert.is_read
                    ? "border-border bg-card"
                    : "border-primary/30 bg-primary/5"
                )}
              >
                {alert.href ? (
                  <Link
                    href={alert.href}
                    onClick={() => {
                      if (!alert.is_read) void handleRead(alert.id);
                    }}
                    className="min-w-0 flex-1"
                  >
                    {inner}
                  </Link>
                ) : (
                  <div
                    onClick={() => {
                      if (!alert.is_read) void handleRead(alert.id);
                    }}
                    className="min-w-0 flex-1 cursor-pointer"
                  >
                    {inner}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleDelete(alert.id)}
                  aria-label="Delete alert"
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-destructive transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
