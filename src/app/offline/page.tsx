import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "You are offline",
};

export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-md flex-col items-center justify-center px-4 text-center space-y-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-primary">
        <WifiOff className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-extrabold">No campus network right now</h1>
      <p className="text-sm text-muted-foreground leading-relaxed">
        You appear to be offline. Once your mobile data or campus Wi-Fi reconnects, tap below to reload goonucart.
      </p>
      <Button asChild>
        <Link href="/">Try reconnecting</Link>
      </Button>
    </div>
  );
}
