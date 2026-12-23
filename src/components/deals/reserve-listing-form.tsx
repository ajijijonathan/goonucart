"use client";

import * as React from "react";
import { useActionState } from "react";
import { AlertCircle, KeyRound, Loader2 } from "lucide-react";
import { reserveListingForBuyerAction } from "@/actions/deals";
import type { ActionState } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: ActionState = {};

export function ReserveListingForm({
  listingId,
  defaultPriceNgn,
}: {
  listingId: string;
  defaultPriceNgn: number;
}) {
  const [open, setOpen] = React.useState(false);
  const [state, formAction, isPending] = useActionState(
    reserveListingForBuyerAction,
    initialState
  );

  if (!open) {
    return (
      <Button
        type="button"
        variant="accent"
        size="sm"
        className="w-full"
        onClick={() => setOpen(true)}
      >
        <KeyRound className="h-4 w-4" />
        Reserve for Buyer &amp; Create Deal Code
      </Button>
    );
  }

  return (
    <form
      action={formAction}
      className="rounded-xl border border-brand-orange/30 bg-accent/40 p-3.5 space-y-3"
    >
      <input type="hidden" name="listingId" value={listingId} />

      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-extrabold text-foreground">
          Reserve &amp; Send 4-Digit Deal Code
        </p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
        >
          Cancel
        </button>
      </div>

      <p className="text-[11px] text-muted-foreground leading-relaxed">
        The buyer receives a private 4-digit code. Enter their code at campus handover to confirm the sale and unlock verified ratings.
      </p>

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive"
        >
          <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      <div className="space-y-1">
        <Label htmlFor="buyer-username" className="text-xs">
          Buyer&apos;s goonucart username
        </Label>
        <Input
          id="buyer-username"
          name="buyerUsername"
          placeholder="e.g. amina_unijos"
          required
          className="h-9 text-xs"
        />
      </div>

      <div className="space-y-1">
        <Label htmlFor="agreed-price" className="text-xs">
          Agreed price (₦)
        </Label>
        <Input
          id="agreed-price"
          name="agreedPriceNgn"
          type="number"
          inputMode="numeric"
          min={0}
          defaultValue={defaultPriceNgn}
          required
          className="h-9 text-xs"
        />
      </div>

      <Button type="submit" size="sm" variant="accent" className="w-full" disabled={isPending}>
        {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
        {isPending ? "Reserving..." : "Confirm Reserve & Issue Code"}
      </Button>
    </form>
  );
}
