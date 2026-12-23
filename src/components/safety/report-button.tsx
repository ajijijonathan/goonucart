"use client";

import * as React from "react";
import { useActionState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AlertCircle, CheckCircle2, Flag, Loader2, X } from "lucide-react";
import { submitReportAction } from "@/actions/moderation";
import type { ActionState } from "@/actions/auth";
import { REPORT_REASONS, REPORT_REASON_LABELS } from "@/lib/validators/moderation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const initialState: ActionState = {};

export function ReportButton({
  targetType,
  targetId,
  label = "Report",
  isSignedIn,
}: {
  targetType: "listing" | "request" | "bundle" | "user";
  targetId: string;
  label?: string;
  isSignedIn: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [state, formAction, isPending] = useActionState(submitReportAction, initialState);

  if (!isSignedIn) {
    return null;
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button type="button" variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive">
          <Flag className="h-3.5 w-3.5" />
          {label}
        </Button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-5 shadow-xl space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <Dialog.Title className="text-lg font-extrabold">
                Report {targetType}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-muted-foreground">
                Help keep goonucart safe. Reports are reviewed by campus moderators.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close"
                className="rounded-lg p-1 text-muted-foreground hover:bg-secondary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          {state.success ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2 rounded-xl border border-success/30 bg-success/10 p-3.5 text-sm text-success">
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{state.success}</span>
              </div>
              <Button type="button" className="w-full" onClick={() => setOpen(false)}>
                Done
              </Button>
            </div>
          ) : (
            <form action={formAction} className="space-y-4">
              <input type="hidden" name="targetType" value={targetType} />
              <input type="hidden" name="targetId" value={targetId} />

              {state.error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{state.error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="report-reason">Reason</Label>
                <select
                  id="report-reason"
                  name="reason"
                  defaultValue="prohibited_item"
                  className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {REPORT_REASON_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="report-details">Additional details (optional)</Label>
                <Textarea
                  id="report-details"
                  name="details"
                  placeholder="Share any context that helps moderators review quickly..."
                  rows={3}
                  maxLength={1000}
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="destructive" disabled={isPending}>
                  {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Submit Report
                </Button>
              </div>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
