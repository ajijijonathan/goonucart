"use client";

import * as React from "react";
import { useActionState } from "react";
import { AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import type { ActionState } from "@/actions/auth";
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
import { cn } from "@/lib/utils/cn";
import type { Tables } from "@/lib/types/database";

interface ListingFormProps {
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
  userId: string;
  categories: Pick<Tables<"categories">, "id" | "name" | "slug">[];
  campuses: Pick<Tables<"campuses">, "id" | "name" | "short_name" | "areas">[];
  defaultValues: {
    listingId?: string;
    title: string;
    description: string;
    priceNgn: string;
    isNegotiable: boolean;
    condition: ListingCondition;
    categoryId: string;
    campusId: string;
    hostelOrArea: string;
    photos: UploadedPhoto[];
  };
  submitLabel: string;
}

const initialState: ActionState = {};

export function ListingForm({
  action,
  userId,
  categories,
  campuses,
  defaultValues,
  submitLabel,
}: ListingFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [photos, setPhotos] = React.useState<UploadedPhoto[]>(defaultValues.photos);
  const [condition, setCondition] = React.useState<ListingCondition>(defaultValues.condition);
  const [campusId, setCampusId] = React.useState(
    defaultValues.campusId || campuses[0]?.id || ""
  );
  const [hostelOrArea, setHostelOrArea] = React.useState(defaultValues.hostelOrArea);

  const selectedCampus = campuses.find((c) => c.id === campusId) ?? campuses[0];
  const suggestedAreas = selectedCampus?.areas ?? [];

  return (
    <form action={formAction} className="space-y-6">
      {defaultValues.listingId && (
        <input type="hidden" name="listingId" value={defaultValues.listingId} />
      )}
      <input type="hidden" name="photosJson" value={JSON.stringify(photos)} />
      <input type="hidden" name="condition" value={condition} />

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      {/* 1. Photos */}
      <div className="space-y-2">
        <Label>Photos (up to 5)</Label>
        <PhotoUploader userId={userId} value={photos} onChange={setPhotos} maxPhotos={5} />
      </div>

      {/* 2. Title */}
      <div className="space-y-1.5">
        <Label htmlFor="title">What are you selling?</Label>
        <Input
          id="title"
          name="title"
          defaultValue={defaultValues.title}
          placeholder="e.g. HP EliteBook 840 G5 — 8GB RAM, 256GB SSD"
          maxLength={120}
          required
        />
        {state.fieldErrors?.title?.[0] && (
          <p className="text-xs text-destructive">{state.fieldErrors.title[0]}</p>
        )}
      </div>

      {/* 3. Category & Price */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="categoryId">Category</Label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={defaultValues.categoryId || categories[0]?.id || ""}
            required
            className="flex h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          {state.fieldErrors?.categoryId?.[0] && (
            <p className="text-xs text-destructive">{state.fieldErrors.categoryId[0]}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="priceNgn">Price (₦)</Label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">
              ₦
            </span>
            <Input
              id="priceNgn"
              name="priceNgn"
              type="number"
              inputMode="numeric"
              min={0}
              max={100000000}
              step={50}
              defaultValue={defaultValues.priceNgn}
              placeholder="25000"
              className="pl-8"
              required
            />
          </div>
          <label className="inline-flex items-center gap-2 pt-1 text-xs font-medium text-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              name="isNegotiable"
              defaultChecked={defaultValues.isNegotiable}
              className="h-4 w-4 rounded border-input accent-primary"
            />
            Price is negotiable
          </label>
          {state.fieldErrors?.priceNgn?.[0] && (
            <p className="text-xs text-destructive">{state.fieldErrors.priceNgn[0]}</p>
          )}
        </div>
      </div>

      {/* 4. Condition pills */}
      <div className="space-y-2">
        <Label>Condition</Label>
        <div className="flex flex-wrap gap-2">
          {LISTING_CONDITIONS.map((cond) => {
            const active = condition === cond;
            return (
              <button
                key={cond}
                type="button"
                onClick={() => setCondition(cond)}
                className={cn(
                  "rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-border bg-card text-foreground hover:bg-secondary"
                )}
              >
                {CONDITION_LABELS[cond]}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Description */}
      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={defaultValues.description}
          placeholder="Share key specs, flaws (if any), and your preferred campus pickup spot..."
          rows={4}
          minLength={10}
          maxLength={3000}
          required
        />
        {state.fieldErrors?.description?.[0] && (
          <p className="text-xs text-destructive">{state.fieldErrors.description[0]}</p>
        )}
      </div>

      {/* 6. Campus & Hostel/Area */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="campusId">Campus</Label>
          <select
            id="campusId"
            name="campusId"
            value={campusId}
            onChange={(e) => setCampusId(e.target.value)}
            required
            className="flex h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {campuses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.short_name})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="hostelOrArea">Pickup hostel / area</Label>
          <Input
            id="hostelOrArea"
            name="hostelOrArea"
            value={hostelOrArea}
            onChange={(e) => setHostelOrArea(e.target.value)}
            placeholder="e.g. Permanent Site, Village Hostel"
            required
          />
          {state.fieldErrors?.hostelOrArea?.[0] && (
            <p className="text-xs text-destructive">{state.fieldErrors.hostelOrArea[0]}</p>
          )}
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

      <div className="flex items-start gap-2 rounded-xl bg-secondary/60 p-3 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-primary mt-0.5 shrink-0" />
        <span>
          Listings stay active for 30 days and can be renewed in one tap. Prohibited items are blocked automatically.
        </span>
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {isPending ? "Publishing..." : submitLabel}
      </Button>
    </form>
  );
}
