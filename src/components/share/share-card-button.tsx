"use client";

import * as React from "react";
import { Check, Copy, Download, Loader2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface ShareCardButtonProps {
  type: "listing" | "request" | "bundle";
  id: string;
  shortCode: string;
  title: string;
  shortUrl: string;
}

export function ShareCardButton({
  type,
  id,
  shortCode,
  title,
  shortUrl,
}: ShareCardButtonProps) {
  const [downloading, setDownloading] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  const cardEndpoint = `/api/share-card/${type}/${id}`;
  const fileName = `goonucart-${shortCode}-status.png`;

  async function handleDownloadOrShare() {
    setDownloading(true);
    try {
      const response = await fetch(cardEndpoint);
      if (!response.ok) {
        throw new Error("Could not generate WhatsApp Status card.");
      }
      const blob = await response.blob();
      const file = new File([blob], fileName, { type: "image/png" });

      // Prefer native mobile share sheet with image file when supported (Android Chrome / iOS Safari)
      if (
        typeof navigator !== "undefined" &&
        "canShare" in navigator &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title,
          text: `${title} on goonucart — ${shortUrl}`,
          files: [file],
        });
        return;
      }

      // Desktop / fallback: trigger direct PNG download
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
      toast.success("9:16 WhatsApp Status card downloaded!");
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        toast.error(err instanceof Error ? err.message : "Share failed");
      }
    } finally {
      setDownloading(false);
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopied(true);
      toast.success("Short link copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link.");
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleDownloadOrShare}
        disabled={downloading}
        className="flex-1"
      >
        {downloading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Download className="h-4 w-4 text-primary" />
        )}
        {downloading ? "Building card..." : "WhatsApp Status Card (9:16)"}
      </Button>

      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={handleCopyLink}
        aria-label="Copy short link"
      >
        {copied ? (
          <Check className="h-4 w-4 text-success" />
        ) : (
          <Copy className="h-4 w-4" />
        )}
        {copied ? "Copied" : "Copy Link"}
      </Button>

      <a
        href={cardEndpoint}
        target="_blank"
        rel="noopener noreferrer"
        className="sr-only"
        aria-label="Open share card preview"
      >
        <Share2 className="h-4 w-4" />
      </a>
    </div>
  );
}
