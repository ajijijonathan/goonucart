"use client";

import * as React from "react";
import { useActionState } from "react";
import { AlertCircle, Loader2, Package, Plus, Trash2 } from "lucide-react";
import { createBundleAction } from "@/actions/bundles";
import type { ActionState } from "@/actions/auth";
import { computeBundleSavings } from "@/lib/validators/bundle";
import {
  CONDITION_LABELS,
  LISTING_CONDITIONS,
  type ListingCondition,
} from "@/lib/validators/listing";
import { PhotoUploader, type UploadedPhoto } from "@/components/listings/photo-uploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { formatNaira } from "@/lib/utils/format";
import type { Tables } from "@/lib/types/database";

interface DraftItem {
  key: string;
  title: string;
  individualPriceNgn: string;
  condition: ListingCondition;
  photos: UploadedPhoto[];
}

interface BundleFormProps {
  userId: string;
  campuses: Pick<Tables<"campuses">, "id" | "name" | "short_name" | "areas">[];
  defaultCampusId: string;
  defaultHostelOrArea: string;
}

const initialState: ActionState = {};

export function BundleForm({
  userId,
  campuses,
  defaultCampusId,
  defaultHostelOrArea,
}: BundleFormProps) {
  const [state, formAction, isPending] = useActionState(createBundleAction, initialState);
  const [campusId, setCampusId] = React.useState(defaultCampusId || campuses[0]?.id || "");
  const [hostelOrArea, setHostelOrArea] = React.useState(defaultHostelOrArea);
  const [bundlePrice, setBundlePrice] = React.useState("45000");
  const [items, setItems] = React.useState<DraftItem[]>([
    { key: "item-1", title: "", individualPriceNgn: "", condition: "good", photos: [] },
    { key: "item-2", title: "", individualPriceNgn: "", condition: "good", photos: [] },
  ]);

  const selectedCampus = campuses.find((c) => c.id === campusId) ?? campuses[0];
  const suggestedAreas = selectedCampus?.areas ?? [];

  function addItem() {
    if (items.length >= 12) return;
    setItems((prev) => [
      ...prev,
      {
        key: `item-${Date.now()}-${prev.length}`,
        title: "",
        individualPriceNgn: "",
        condition: "good",
        photos: [],
      },
    ]);
  }

  function removeItem(key: string) {
    if (items.length <= 2) return;
    setItems((prev) => prev.filter((i) => i.key !== key));
  }

  function updateItem(key: string, patch: Partial<DraftItem>) {
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  }

  const parsedItemsPayload = items.map((i) => ({
    title: i.title,
    individualPriceNgn: Number(i.individualPriceNgn) || 0,
    condition: i.condition,
    photoUrl: i.photos[0]?.publicUrl ?? "",
    photoStoragePath: i.photos[0]?.storagePath ?? "",
  }));

  const savings = computeBundleSavings(Number(bundlePrice) || 0, parsedItemsPayload);

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="itemsJson" value={JSON.stringify(parsedItemsPayload)} />

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="bundle-title">Bundle Title</Label>
        <Input
          id="bundle-title"
          name="title"
          placeholder="e.g. Final Year Village Hostel Room Clearance (5 items)"
          maxLength={120}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="bundle-desc">Description &amp; Pickup Notes</Label>
        <Textarea
          id="bundle-desc"
          name="description"
          placeholder="Explain why you're clearing out, pickup window, and whether you're open to selling items separately too."
          rows={3}
          minLength={10}
          maxLength={2000}
          required
        />
      </div>

      {/* Items List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <Label>Items in this Move-out Bundle ({items.length})</Label>
            <p className="text-xs text-muted-foreground">
              Add at least 2 items with their individual prices so buyers see the bundle discount.
            </p>
          </div>
          {items.length < 12 && (
            <Button type="button" variant="outline" size="sm" onClick={addItem}>
              <Plus className="h-3.5 w-3.5" />
              Add Item
            </Button>
          )}
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => (
            <div
              key={item.key}
              className="rounded-2xl border border-border bg-secondary/30 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-primary">
                  Item #{idx + 1}
                </span>
                {items.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeItem(item.key)}
                    aria-label="Remove item"
                    className="rounded-lg p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2 space-y-1">
                  <Label className="text-xs">Item name</Label>
                  <Input
                    value={item.title}
                    onChange={(e) => updateItem(item.key, { title: e.target.value })}
                    placeholder="e.g. 6kg Gas Cylinder + Burner"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Individual Price (₦)</Label>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={item.individualPriceNgn}
                    onChange={(e) =>
                      updateItem(item.key, { individualPriceNgn: e.target.value })
                    }
                    placeholder="18000"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 items-start">
                <div className="space-y-1">
                  <Label className="text-xs">Condition</Label>
                  <select
                    value={item.condition}
                    onChange={(e) =>
                      updateItem(item.key, {
                        condition: e.target.value as ListingCondition,
                      })
                    }
                    className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-xs text-foreground"
                  >
                    {LISTING_CONDITIONS.map((c) => (
                      <option key={c} value={c}>
                        {CONDITION_LABELS[c]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Photo (optional)</Label>
                  <PhotoUploader
                    userId={userId}
                    bucket="listing-images"
                    maxPhotos={1}
                    value={item.photos}
                    onChange={(photos) => updateItem(item.key, { photos })}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bundle Price + Live Savings Preview */}
      <div className="rounded-2xl border border-primary/25 bg-primary/5 p-4 space-y-3">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="bundle-price">Whole-Bundle Discounted Price (₦)</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">
                ₦
              </span>
              <Input
                id="bundle-price"
                name="bundlePriceNgn"
                type="number"
                inputMode="numeric"
                min={100}
                value={bundlePrice}
                onChange={(e) => setBundlePrice(e.target.value)}
                className="pl-8 bg-card"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="move-out-date">Moving out by (optional)</Label>
            <Input
              id="move-out-date"
              name="moveOutDate"
              type="date"
              className="bg-card"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-primary/15">
          <span className="text-muted-foreground">
            Sum of individual prices:{" "}
            <strong className="text-foreground">
              {formatNaira(savings.individualTotal)}
            </strong>
          </span>
          {savings.savingsNgn > 0 ? (
            <Badge variant="success">
              Buyer saves {formatNaira(savings.savingsNgn)} ({savings.savingsPercent}% off)
            </Badge>
          ) : (
            <span className="text-muted-foreground">
              Tip: set bundle price below total to attract fast buyers
            </span>
          )}
        </div>
      </div>

      {/* Campus & Location */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="bundle-campus">Campus</Label>
          <select
            id="bundle-campus"
            name="campusId"
            value={campusId}
            onChange={(e) => setCampusId(e.target.value)}
            required
            className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground"
          >
            {campuses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.short_name})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="bundle-area">Hostel / pickup area</Label>
          <Input
            id="bundle-area"
            name="hostelOrArea"
            value={hostelOrArea}
            onChange={(e) => setHostelOrArea(e.target.value)}
            placeholder="e.g. Village Hostel Block C"
            required
          />
        </div>
      </div>

      {suggestedAreas.length > 0 && (
        <div className="flex flex-wrap gap-1.5 -mt-2">
          {suggestedAreas.slice(0, 7).map((area) => (
            <button
              key={area}
              type="button"
              onClick={() => setHostelOrArea(area)}
              className="rounded-full border border-border bg-secondary/70 px-2.5 py-1 text-xs font-medium text-secondary-foreground hover:bg-secondary cursor-pointer"
            >
              {area}
            </button>
          ))}
        </div>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Package className="h-4 w-4" />}
        {isPending ? "Publishing Move-out Bundle..." : "Publish Move-out Bundle"}
      </Button>
    </form>
  );
}
