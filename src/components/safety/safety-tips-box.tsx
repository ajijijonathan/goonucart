import { ShieldCheck } from "lucide-react";

export function SafetyTipsBox() {
  return (
    <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 space-y-2">
      <div className="flex items-center gap-2 text-sm font-bold text-foreground">
        <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
        <span>Campus Safety Tips</span>
      </div>
      <ul className="space-y-1 text-xs text-muted-foreground list-disc pl-4 leading-relaxed">
        <li>Meet in a busy public spot on campus (e.g., Faculty quad, Library entrance, Student Center).</li>
        <li>Inspect and test the item thoroughly before paying.</li>
        <li>Never send advance payment or &ldquo;delivery fees&rdquo; to someone you haven&apos;t met.</li>
      </ul>
    </div>
  );
}
