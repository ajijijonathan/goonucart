"use client";

import * as React from "react";
import Image from "next/image";
import { ArrowLeft, Camera, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { compressImageFile } from "@/lib/utils/image-compress";

export interface UploadedPhoto {
  storagePath: string;
  publicUrl: string;
}

interface PhotoUploaderProps {
  userId: string;
  bucket?: "listing-images" | "offer-images";
  maxPhotos?: number;
  value: UploadedPhoto[];
  onChange: (photos: UploadedPhoto[]) => void;
}

export function PhotoUploader({
  userId,
  bucket = "listing-images",
  maxPhotos = 5,
  value,
  onChange,
}: PhotoUploaderProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploadingCount, setUploadingCount] = React.useState(0);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    const remaining = maxPhotos - value.length;
    if (remaining <= 0) {
      toast.error(`You can upload at most ${maxPhotos} photos.`);
      return;
    }

    const toUpload = files.slice(0, remaining);
    setUploadingCount(toUpload.length);

    const supabase = createClient();
    const added: UploadedPhoto[] = [];

    for (const file of toUpload) {
      try {
        const { blob, ext, contentType } = await compressImageFile(file, {
          maxDimension: 1200,
          quality: 0.78,
          maxBytes: 320 * 1024,
        });

        const uniqueId =
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

        const storagePath = `${userId}/${uniqueId}.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from(bucket)
          .upload(storagePath, blob, {
            contentType,
            cacheControl: "31536000",
            upsert: false,
          });

        if (uploadErr) {
          throw new Error(uploadErr.message);
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from(bucket).getPublicUrl(storagePath);

        added.push({ storagePath, publicUrl });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to upload photo";
        toast.error(msg);
      } finally {
        setUploadingCount((c) => Math.max(0, c - 1));
      }
    }

    if (added.length > 0) {
      onChange([...value, ...added]);
    }
  }

  async function handleRemove(index: number) {
    const target = value[index];
    const next = value.filter((_, i) => i !== index);
    onChange(next);

    if (target) {
      const supabase = createClient();
      await supabase.storage.from(bucket).remove([target.storagePath]);
    }
  }

  function makeCover(index: number) {
    if (index === 0) return;
    const copy = [...value];
    const [picked] = copy.splice(index, 1);
    copy.unshift(picked);
    onChange(copy);
  }

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
        {value.map((photo, index) => (
          <div
            key={photo.storagePath}
            className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-muted"
          >
            <Image
              src={photo.publicUrl}
              alt={`Upload ${index + 1}`}
              fill
              sizes="(max-width: 640px) 30vw, 140px"
              className="object-cover"
            />
            {index === 0 && (
              <span className="absolute left-1.5 top-1.5 rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground shadow-xs">
                Cover
              </span>
            )}
            <div className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1">
              {index > 0 ? (
                <button
                  type="button"
                  onClick={() => makeCover(index)}
                  title="Make cover photo"
                  className="inline-flex h-7 items-center gap-0.5 rounded-lg bg-black/70 px-1.5 text-[10px] font-semibold text-white hover:bg-black/85 cursor-pointer"
                >
                  <ArrowLeft className="h-3 w-3" />
                  Cover
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => handleRemove(index)}
                aria-label="Remove photo"
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-destructive/90 text-white hover:bg-destructive cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}

        {value.length < maxPhotos && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploadingCount > 0}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-input bg-secondary/40 text-muted-foreground transition-colors hover:border-primary hover:bg-secondary/70 hover:text-primary disabled:opacity-60 cursor-pointer"
          >
            {uploadingCount > 0 ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                <span className="text-[11px] font-semibold">Compressing...</span>
              </>
            ) : (
              <>
                <Camera className="h-5 w-5" />
                <span className="text-[11px] font-semibold">
                  Add ({value.length}/{maxPhotos})
                </span>
              </>
            )}
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={handleFileSelect}
        className="hidden"
      />

      <p className="text-xs text-muted-foreground">
        Photos are automatically compressed in your browser so uploads stay fast on campus data. First photo is the cover.
      </p>
    </div>
  );
}
