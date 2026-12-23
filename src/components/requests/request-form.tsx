"use client";

import * as React from "react";
import { useActionState } from "react";
import { AlertCircle, Loader2, Megaphone } from "lucide-react";
import { createRequestAction } from "@/actions/requests";
import type { ActionState } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Tables } from "@/lib/types/database";

interface RequestFormProps {
  categories: Pick<Tables<"categories">, "id" | "name" | "slug">[];
  campuses: Pick<Tables<"campuses">, "id" | "name" | "short_name" | "areas">[];
  defaultCampusId: string;
  defaultHostelOrArea: string;
  minDate: string;
  defaultNeededBy: string;
}

const initialState: ActionState = {};

export function RequestForm({
  categories,
  campuses,
  defaultCampusId,
  defaultHostelOrArea,
  minDate,
  defaultNeededBy,
}: RequestFormProps) {
  const [state, formAction, isPending] = useActionState(createRequestAction, initialState);
  const [campusId, setCampusId] = React.useState(defaultCampusId || campuses[0]?.id || "");
  const [hostelOrArea, setHostelOrArea] = React.useState(defaultHostelOrArea);

  const selectedCampus = campuses.find((c) => c.id === campusId) ?? campuses[0];
  const suggestedAreas = selectedCampus?.areas ?? [];

  return (
    <form action={formAction} className="space-y-5">
      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="req-title">I need...</Label>
        <Input
          id="req-title"
          name="title"
          placeholder="e.g. Oraimo 20,000mAh power bank or CHM 101 textbook"
          maxLength={120}
          required
        />
        {state.fieldErrors?.title?.[0] && (
          <p className="text-xs text-destructive">{state.fieldErrors.title[0]}</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="req-budget">My budget (₦)</Label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">
              ₦
            </span>
            <Input
              id="req-budget"
              name="budgetNgn"
              type="number"
              inputMode="numeric"
              min={100}
              max={100000000}
              step={100}
              placeholder="15000"
              className="pl-8"
              required
            />
          </div>
          {state.fieldErrors?.budgetNgn?.[0] && (
            <p className="text-xs text-destructive">{state.fieldErrors.budgetNgn[0]}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="req-needed">Needed by</Label>
          <Input
            id="req-needed"
            name="neededBy"
            type="date"
            min={minDate}
            defaultValue={defaultNeededBy}
            required
          />
          {state.fieldErrors?.neededBy?.[0] && (
            <p className="text-xs text-destructive">{state.fieldErrors.neededBy[0]}</p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="req-category">Category</Label>
        <select
          id="req-category"
          name="categoryId"
          defaultValue={categories[0]?.id ?? ""}
          required
          className="flex h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="req-desc">Details &amp; preferences</Label>
        <Textarea
          id="req-desc"
          name="description"
          placeholder="Specify brand, edition, condition you're okay with, or any must-have specs..."
          rows={4}
          minLength={10}
          maxLength={2000}
          required
        />
        {state.fieldErrors?.description?.[0] && (
          <p className="text-xs text-destructive">{state.fieldErrors.description[0]}</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="req-campus">Campus</Label>
          <select
            id="req-campus"
            name="campusId"
            value={campusId}
            onChange={(e) => setCampusId(e.target.value)}
            required
            className="flex h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm text-foreground"
          >
            {campuses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.short_name})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="req-area">Your hostel / area</Label>
          <Input
            id="req-area"
            name="hostelOrArea"
            value={hostelOrArea}
            onChange={(e) => setHostelOrArea(e.target.value)}
            placeholder="e.g. Abuja Hostel, Permanent Site"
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

      <Button type="submit" size="lg" variant="accent" className="w-full" disabled={isPending}>
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Megaphone className="h-4 w-4" />
        )}
        {isPending ? "Broadcasting request..." : "Post Goonu Request"}
      </Button>
    </form>
  );
}
