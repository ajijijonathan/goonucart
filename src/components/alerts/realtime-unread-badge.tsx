"use client";

import * as React from "react";
import { createClient } from "@/lib/supabase/client";

export function useRealtimeUnreadCount(userId: string | undefined, initialCount: number) {
  const [liveCount, setLiveCount] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (!userId) return;
    const supabase = createClient();

    async function refreshCount() {
      const { count: latest } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId!)
        .eq("is_read", false);
      if (typeof latest === "number") {
        setLiveCount(latest);
      }
    }

    const channel = supabase
      .channel(`unread-badge:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void refreshCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return liveCount ?? initialCount;
}

export function LiveUnreadPill({
  userId,
  initialCount,
  className = "absolute top-1.5 right-1.5",
}: {
  userId?: string;
  initialCount: number;
  className?: string;
}) {
  const count = useRealtimeUnreadCount(userId, initialCount);
  if (count <= 0) return null;

  return (
    <span
      className={`${className} flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-orange px-1 text-[10px] font-bold text-white`}
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}
