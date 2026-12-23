import type { Metadata } from "next";
import { requireUser } from "@/lib/security/auth-guards";
import { getUserNotifications } from "@/lib/queries/deals";
import { AlertsFeed } from "@/components/alerts/alerts-feed";

export const metadata: Metadata = {
  title: "Alerts",
  description: "Live campus alerts for requests, seller offers, 4-digit handover codes, and verified ratings.",
};

export default async function AlertsPage() {
  const { user } = await requireUser({ allowIncompleteOnboarding: true });
  const initialAlerts = await getUserNotifications(user.id);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Campus Alerts</h1>
        <p className="text-sm text-muted-foreground">
          Real-time notifications powered by Supabase Realtime.
        </p>
      </div>

      <AlertsFeed userId={user.id} initialAlerts={initialAlerts} />
    </div>
  );
}
