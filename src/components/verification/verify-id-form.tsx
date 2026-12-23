"use client";

import * as React from "react";
import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Lock, Upload } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { compressImageFile } from "@/lib/utils/image-compress";
import { submitVerificationAction } from "@/actions/moderation";
import type { ActionState } from "@/actions/auth";
import { Button } from "@/components/ui/button";

const initialState: ActionState = {};

export function VerifyIdForm({ userId }: { userId: string }) {
  const [state, formAction, isPending] = useActionState(
    submitVerificationAction,
    initialState
  );
  const [storagePath, setStoragePath] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const [fileName, setFileName] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    try {
      const { blob, ext, contentType } = await compressImageFile(file, {
        maxDimension: 1200,
        quality: 0.82,
        maxBytes: 400 * 1024,
      });

      const uniqueId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}`;
      const path = `${userId}/${uniqueId}.${ext}`;

      const supabase = createClient();
      const { error } = await supabase.storage
        .from("student-ids")
        .upload(path, blob, {
          contentType,
          upsert: false,
        });

      if (error) {
        throw new Error(error.message);
      }

      setStoragePath(path);
      setFileName(file.name);
      toast.success("ID photo uploaded to private encrypted storage.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="idStoragePath" value={storagePath} />

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      {state.success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-success/30 bg-success/10 p-3.5 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{state.success}</span>
        </div>
      )}

      <div className="rounded-2xl border-2 border-dashed border-input bg-secondary/35 p-6 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : storagePath ? (
            <CheckCircle2 className="h-6 w-6 text-success" />
          ) : (
            <Upload className="h-6 w-6" />
          )}
        </div>

        <div className="space-y-1">
          <p className="text-sm font-bold text-foreground">
            {uploading
              ? "Compressing & encrypting upload..."
              : storagePath
                ? `Ready to submit (${fileName})`
                : "Upload a clear photo of your Student ID"}
          </p>
          <p className="text-xs text-muted-foreground">
            Make sure your name, photo, and university name are readable.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {storagePath ? "Choose a different photo" : "Select ID Photo"}
        </Button>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      <div className="flex items-start gap-2 rounded-xl bg-primary/5 border border-primary/20 p-3.5 text-xs text-muted-foreground">
        <Lock className="h-4 w-4 text-primary mt-0.5 shrink-0" />
        <span>
          <strong>NDPA 2023 Privacy Guarantee:</strong> Your ID is stored in a private bucket accessible only to authorized campus moderators and is{" "}
          <strong className="text-foreground">permanently deleted immediately</strong> after approval or rejection.
        </span>
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={!storagePath || uploading || isPending}
      >
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {isPending ? "Submitting..." : "Submit for Verification"}
      </Button>
    </form>
  );
}
