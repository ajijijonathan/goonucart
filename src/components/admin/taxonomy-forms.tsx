"use client";

import * as React from "react";
import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Plus } from "lucide-react";
import { createCampusAction, createCategoryAction } from "@/actions/admin";
import type { ActionState } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: ActionState = {};

export function AddCampusForm() {
  const [state, formAction, isPending] = useActionState(createCampusAction, initialState);

  return (
    <form action={formAction} className="space-y-3">
      {state.error && (
        <div className="flex items-center gap-2 rounded-xl bg-destructive/10 p-3 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}
      {state.success && (
        <div className="flex items-center gap-2 rounded-xl bg-success/10 p-3 text-xs text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{state.success}</span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="campus-name" className="text-xs">University Name</Label>
          <Input id="campus-name" name="name" placeholder="e.g. Ahmadu Bello University" required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="campus-short" className="text-xs">Short Name</Label>
          <Input id="campus-short" name="shortName" placeholder="e.g. ABU Zaria" required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="campus-slug" className="text-xs">URL Slug</Label>
          <Input id="campus-slug" name="slug" placeholder="e.g. abu-zaria" required />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label htmlFor="campus-city" className="text-xs">City</Label>
            <Input id="campus-city" name="city" placeholder="Zaria" required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="campus-state" className="text-xs">State</Label>
            <Input id="campus-state" name="state" placeholder="Kaduna" required />
          </div>
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="campus-areas" className="text-xs">
          Hostels / Campus Areas (comma-separated)
        </Label>
        <Input
          id="campus-areas"
          name="areasCsv"
          placeholder="Samaru Campus, Kongo Campus, Danfodio Hall, Suleiman Hall"
        />
      </div>

      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        Add Campus
      </Button>
    </form>
  );
}

export function AddCategoryForm() {
  const [state, formAction, isPending] = useActionState(createCategoryAction, initialState);

  return (
    <form action={formAction} className="space-y-3">
      {state.error && (
        <div className="flex items-center gap-2 rounded-xl bg-destructive/10 p-3 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}
      {state.success && (
        <div className="flex items-center gap-2 rounded-xl bg-success/10 p-3 text-xs text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{state.success}</span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="cat-name" className="text-xs">Category Name</Label>
          <Input id="cat-name" name="name" placeholder="e.g. Sports & Fitness" required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="cat-slug" className="text-xs">Slug</Label>
          <Input id="cat-slug" name="slug" placeholder="sports-fitness" required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="cat-order" className="text-xs">Sort Order</Label>
          <Input id="cat-order" name="sortOrder" type="number" defaultValue={9} min={0} />
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="cat-desc" className="text-xs">Short Description</Label>
        <Input
          id="cat-desc"
          name="description"
          placeholder="Jerseys, boots, gym equipment"
        />
      </div>

      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        Add Category
      </Button>
    </form>
  );
}
