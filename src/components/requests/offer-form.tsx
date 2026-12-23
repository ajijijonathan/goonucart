"use client";

import * as React from "react";
import { useActionState } from "react";
import { AlertCircle, CheckCircle2, ImagePlus, Link2, Loader2, Send } from "lucide-react";
import { submitOfferAction } from "@/actions/requests";
import type { ActionState } from "@/actions/auth";
import { PhotoUploader, type UploadedPhoto } from "@/components/listings/photo-uploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatNaira } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

interface SellerListingOption {
  id: string;
  title: string;
  price_ngn: number;
}

interface OfferFormProps {
  requestId: string;
  buyerBudget: number;
  userId: string;
  myActiveListings: SellerListingOption[];
}

const initialState: ActionState = {};

export function OfferForm({
  requestId,
  buyerBudget,
  userId,
  myActiveListings,
}: OfferFormProps) {
  const [state, formAction, isPending] = useActionState(submitOfferAction, initialState);
  const [mode, setMode] = React.useState<"listing" | "photo">(
    myActiveListings.length > 0 ? "listing" : "photo"
  );
  const [selectedListingId, setSelectedListingId] = React.useState(
    myActiveListings[0]?.id ?? ""
  );
  const [photos, setPhotos] = React.useState<UploadedPhoto[]>([]);
  const [priceNgn, setPriceNgn] = React.useState(
    myActiveListings.length > 0 ? String(myActiveListings[0].price_ngn) : String(buyerBudget)
  );

  function handleListingChange(id: string) {
    setSelectedListingId(id);
    const found = myActiveListings.find((l) => l.id === id);
    if (found) {
      setPriceNgn(String(found.price_ngn));
    }
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="requestId" value={requestId} />
      <input
        type="hidden"
        name="listingId"
        value={mode === "listing" ? selectedListingId : ""}
      />
      <input
        type="hidden"
        name="photoUrl"
        value={mode === "photo" ? photos[0]?.publicUrl ?? "" : ""}
      />
      <input
        type="hidden"
        name="photoStoragePath"
        value={mode === "photo" ? photos[0]?.storagePath ?? "" : ""}
      />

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

      {/* Switch: Link existing listing vs Upload new photo */}
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-secondary/40 p-1">
        <button
          type="button"
          onClick={() => setMode("listing")}
          disabled={myActiveListings.length === 0}
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
            mode === "listing"
              ? "bg-card text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Link2 className="h-3.5 w-3.5 text-primary" />
          Link My Listing ({myActiveListings.length})
        </button>
        <button
          type="button"
          onClick={() => setMode("photo")}
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer",
            mode === "photo"
              ? "bg-card text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <ImagePlus className="h-3.5 w-3.5 text-brand-orange" />
          Upload Photo
        </button>
      </div>

      {mode === "listing" ? (
        <div className="space-y-1.5">
          <Label htmlFor="offer-listing">Select your active listing</Label>
          <select
            id="offer-listing"
            value={selectedListingId}
            onChange={(e) => handleListingChange(e.target.value)}
            className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground"
          >
            {myActiveListings.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title} — {formatNaira(l.price_ngn)}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div className="space-y-1.5">
          <Label>Photo of your item</Label>
          <PhotoUploader
            userId={userId}
            bucket="offer-images"
            maxPhotos={1}
            value={photos}
            onChange={setPhotos}
          />
          {state.fieldErrors?.photoUrl?.[0] && (
            <p className="text-xs text-destructive">{state.fieldErrors.photoUrl[0]}</p>
          )}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="offer-price">Your offer price (₦)</Label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">
            ₦
          </span>
          <Input
            id="offer-price"
            name="priceNgn"
            type="number"
            inputMode="numeric"
            min={0}
            max={100000000}
            value={priceNgn}
            onChange={(e) => setPriceNgn(e.target.value)}
            className="pl-8"
            required
          />
        </div>
        <p className="text-[11px] text-muted-foreground">
          Buyer&apos;s stated budget: {formatNaira(buyerBudget)}
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="offer-message">Pitch / item condition</Label>
        <Textarea
          id="offer-message"
          name="message"
          placeholder="e.g. I have a neat one used for 2 months, can meet at Permanent Site library today."
          rows={3}
          minLength={5}
          maxLength={1000}
          required
        />
        {state.fieldErrors?.message?.[0] && (
          <p className="text-xs text-destructive">{state.fieldErrors.message[0]}</p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {isPending ? "Sending offer..." : "Send Offer to Buyer"}
      </Button>
    </form>
  );
}
