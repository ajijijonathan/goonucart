"use client";

import * as React from "react";
import { useActionState } from "react";
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { verifyDealCodeAction } from "@/actions/deals";
import type { ActionState } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: ActionState = {};

export function VerifyCodeForm({
  dealId,
  attemptsUsed,
}: {
  dealId: string;
  attemptsUsed: number;
}) {
  const [state, formAction, isPending] = useActionState(verifyDealCodeAction, initialState);
  const remaining = Math.max(0, 5 - attemptsUsed);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="dealId" value={dealId} />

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

      <div className="space-y-1.5">
        <Label htmlFor="handover-code">Buyer&apos;s 4-digit handover code</Label>
        <Input
          id="handover-code"
          name="code"
          type="text"
          inputMode="numeric"
          pattern="\d{4}"
          maxLength={4}
          placeholder="0000"
          required
          className="h-14 text-center font-mono text-2xl font-extrabold tracking-[0.6em]"
        />
        <p className="text-xs text-muted-foreground">
          Ask the buyer for their 4-digit code only after they inspect the item. {remaining} of 5 attempts left.
        </p>
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={isPending || remaining === 0}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
        {isPending ? "Verifying code..." : "Verify Handover & Complete Deal"}
      </Button>
    </form>
  );
}
