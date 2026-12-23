import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function MilestonePlaceholder({
  title,
  description,
  milestoneLabel,
}: {
  title: string;
  description: string;
  milestoneLabel: string;
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <Card>
        <CardContent className="p-6 text-center space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            {milestoneLabel}
          </span>
          <h1 className="text-2xl font-extrabold">{title}</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
          <Button variant="outline" asChild>
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
