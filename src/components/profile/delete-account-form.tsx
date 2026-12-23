"use client";

import * as React from "react";
import { useActionState } from "react";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { deleteAccountAction } from "@/actions/profile";
import type { ActionState } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: ActionState = {};

export function DeleteAccountForm() {
  const [state, formAction, isPending] = useActionState(deleteAccountAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="delete-confirm">
          Type <span className="font-mono font-bold text-destructive">DELETE</span> to permanently erase your account and data
        </Label>
        <Input
          id="delete-confirm"
          name="confirmation"
          placeholder="DELETE"
          autoComplete="off"
          required
        />
      </div>

      <Button type="submit" variant="destructive" disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        {isPending ? "Deleting account..." : "Permanently delete my account"}
      </Button>
    </form>
  );
}
