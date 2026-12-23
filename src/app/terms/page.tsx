import type { Metadata } from "next";
import { AlertTriangle, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service & Campus Safety",
  description:
    "Rules, campus handover safety tips, and prohibited items policy for goonucart.",
};

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">
          Terms of Service & Campus Safety Rules
        </h1>
        <p className="text-sm text-muted-foreground">
          Effective Date: December 2026 • By using goonucart, you agree to trade honestly and keep our campus community safe.
        </p>
      </header>

      <section id="safety" className="rounded-2xl border border-primary/25 bg-primary/5 p-5 space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
          <ShieldCheck className="h-5 w-5 text-primary" />
          Campus Handover Safety Checklist
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-foreground/90">
          <li><strong>Always meet in a public campus location</strong> during daylight hours (e.g., Faculty quadrangle, Library entrance, Student Center, or busy hostel gate).</li>
          <li><strong>Inspect the item thoroughly before paying.</strong> Test phones, chargers, laptops, and electronics in person.</li>
          <li><strong>Never pay advance &ldquo;delivery fees&rdquo;</strong> to strangers before seeing the item. goonucart does not handle payments or escrow in this version.</li>
          <li><strong>Protect your 4-digit Deal Code:</strong> Only share your handover code with the seller once you have inspected and received your item.</li>
        </ul>
      </section>

      <section id="prohibited" className="rounded-2xl border border-destructive/25 bg-destructive/5 p-5 space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-destructive">
          <AlertTriangle className="h-5 w-5" />
          Strictly Prohibited Items & Services
        </h2>
        <p className="text-sm text-foreground/90">
          Posting or requesting any of the following will result in immediate content removal and permanent account ban:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-foreground/90">
          <li>Illegal or controlled substances, narcotics, and prescription-only pharmaceuticals.</li>
          <li>Weapons, firearms, ammunition, combat blades, or explosives.</li>
          <li>Academic dishonesty services: exam malpractice materials, leaked papers, impersonation, forged IDs, or fake certificates.</li>
          <li>Stolen property, locked/unverified devices with suspicious provenance, counterfeit currency, or fraud tools.</li>
          <li>Harassment, hate speech, explicit adult content, or spam.</li>
        </ul>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-foreground/90">
        <h2 className="text-lg font-bold text-foreground">Platform Role & Liability</h2>
        <p>
          goonucart provides the campus discovery platform connecting student buyers and sellers. We do not inspect physical goods, hold funds, or guarantee transactions. Students are solely responsible for verifying items and complying with Nigerian law and their university&apos;s student handbook.
        </p>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-foreground/90">
        <h2 className="text-lg font-bold text-foreground">Enforcement & Appeals</h2>
        <p>
          Moderators may hide listings, delete content, revoke verification badges, or suspend accounts that violate these terms or accumulate verified safety reports.
        </p>
      </section>
    </article>
  );
}
