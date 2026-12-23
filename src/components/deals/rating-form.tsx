"use client";

import * as React from "react";
import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Star } from "lucide-react";
import { submitRatingAction } from "@/actions/deals";
import type { ActionState } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils/cn";

const initialState: ActionState = {};

export function RatingForm({
  dealId,
  counterpartName,
}: {
  dealId: string;
  counterpartName: string;
}) {
  const [score, setScore] = React.useState(5);
  const [state, formAction, isPending] = useActionState(submitRatingAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="dealId" value={dealId} />
      <input type="hidden" name="score" value={score} />

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      {state.success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-success/30 bg-success/10 p-3 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{state.success}</span>
        </div>
      )}

      <div className="space-y-2">
        <Label>Rate your handover with {counterpartName}</Label>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setScore(n)}
              aria-label={`Rate ${n} out of 5 stars`}
              className="rounded-lg p-1.5 transition-transform active:scale-95 cursor-pointer"
            >
              <Star
                className={cn(
                  "h-7 w-7 transition-colors",
                  n <= score
                    ? "fill-amber-500 text-amber-500"
                    : "text-muted-foreground/40"
                )}
              />
            </button>
          ))}
          <span className="ml-2 text-sm font-bold text-foreground">{score} / 5</span>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="rating-comment">Short review (optional)</Label>
        <Textarea
          id="rating-comment"
          name="comment"
          placeholder="e.g. Punctual at Permanent Site, item exactly as described."
          maxLength={500}
          rows={3}
        />
      </div>

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {isPending ? "Submitting rating..." : "Submit Verified Rating"}
      </Button>
    </form>
  );
}
