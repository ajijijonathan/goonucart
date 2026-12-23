import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-primary">
        <SearchX className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-extrabold">Page not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This listing, request, or shop may have been sold, removed, or the link is outdated.
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild>
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Back to campus feed
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/requests">View Requests</Link>
        </Button>
      </div>
    </div>
  );
}
