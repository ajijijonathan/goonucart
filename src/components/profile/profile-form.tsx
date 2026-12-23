"use client";

import * as React from "react";
import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Lock } from "lucide-react";
import type { ActionState } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Tables } from "@/lib/types/database";
import { formatWhatsAppDisplay } from "@/lib/utils/whatsapp";

interface ProfileFormProps {
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
  campuses: Pick<Tables<"campuses">, "id" | "name" | "short_name" | "areas">[];
  defaultValues: {
    fullName: string;
    username: string;
    campusId: string;
    hostelOrArea: string;
    whatsappNumber: string;
    bio: string;
  };
  submitLabel: string;
}

const initialState: ActionState = {};

export function ProfileForm({
  action,
  campuses,
  defaultValues,
  submitLabel,
}: ProfileFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [selectedCampusId, setSelectedCampusId] = React.useState(
    defaultValues.campusId || campuses[0]?.id || ""
  );
  const [hostelOrArea, setHostelOrArea] = React.useState(defaultValues.hostelOrArea);

  const selectedCampus = campuses.find((c) => c.id === selectedCampusId) ?? campuses[0];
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

      {state.success && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-success/30 bg-success/10 p-3.5 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{state.success}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="fullName">Full name</Label>
        <Input
          id="fullName"
          name="fullName"
          defaultValue={defaultValues.fullName}
          placeholder="e.g. Amina Yusuf"
          required
        />
        {state.fieldErrors?.fullName?.[0] && (
          <p className="text-xs text-destructive">{state.fieldErrors.fullName[0]}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="username">Shop username</Label>
        <div className="flex items-center rounded-xl border border-input bg-card focus-within:ring-2 focus-within:ring-ring">
          <span className="pl-3.5 text-sm text-muted-foreground select-none">
            goonucart/s/
          </span>
          <input
            id="username"
            name="username"
            defaultValue={defaultValues.username}
            placeholder="amina_gadgets"
            required
            className="h-11 w-full bg-transparent px-1.5 text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Lowercase letters, numbers, and underscores (3–24 chars). Used for your public shop link.
        </p>
        {state.fieldErrors?.username?.[0] && (
          <p className="text-xs text-destructive">{state.fieldErrors.username[0]}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="campusId">Campus</Label>
        <select
          id="campusId"
          name="campusId"
          value={selectedCampusId}
          onChange={(e) => setSelectedCampusId(e.target.value)}
          required
          className="flex h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {campuses.map((campus) => (
            <option key={campus.id} value={campus.id}>
              {campus.name} ({campus.short_name})
            </option>
          ))}
        </select>
        {state.fieldErrors?.campusId?.[0] && (
          <p className="text-xs text-destructive">{state.fieldErrors.campusId[0]}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="hostelOrArea">Hostel or campus area</Label>
        <Input
          id="hostelOrArea"
          name="hostelOrArea"
          value={hostelOrArea}
          onChange={(e) => setHostelOrArea(e.target.value)}
          placeholder="e.g. Village Hostel, Naraguta, Farin Gada"
          required
        />
        {suggestedAreas.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {suggestedAreas.slice(0, 8).map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => setHostelOrArea(area)}
                className="rounded-full border border-border bg-secondary/70 px-2.5 py-1 text-xs font-medium text-secondary-foreground hover:bg-secondary transition-colors cursor-pointer"
              >
                {area}
              </button>
            ))}
          </div>
        )}
        {state.fieldErrors?.hostelOrArea?.[0] && (
          <p className="text-xs text-destructive">{state.fieldErrors.hostelOrArea[0]}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="whatsappNumber">WhatsApp number</Label>
        <Input
          id="whatsappNumber"
          name="whatsappNumber"
          type="tel"
          inputMode="tel"
          defaultValue={
            defaultValues.whatsappNumber
              ? formatWhatsAppDisplay(defaultValues.whatsappNumber)
              : ""
          }
          placeholder="e.g. 0803 123 4567"
          required
        />
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>
            Hidden from logged-out visitors and search crawlers. Only signed-in campus members see your WhatsApp button.
          </span>
        </p>
        {state.fieldErrors?.whatsappNumber?.[0] && (
          <p className="text-xs text-destructive">{state.fieldErrors.whatsappNumber[0]}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="bio">Short bio (optional)</Label>
        <Textarea
          id="bio"
          name="bio"
          defaultValue={defaultValues.bio}
          placeholder="e.g. 300L Computer Science. Clean gadgets & quick handover at Permanent Site."
          maxLength={240}
        />
        {state.fieldErrors?.bio?.[0] && (
          <p className="text-xs text-destructive">{state.fieldErrors.bio[0]}</p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {isPending ? "Saving..." : submitLabel}
      </Button>
    </form>
  );
}
