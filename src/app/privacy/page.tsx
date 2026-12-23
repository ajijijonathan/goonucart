import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy (NDPA 2023)",
  description:
    "How goonucart collects, protects, and deletes student personal data in compliance with the Nigeria Data Protection Act 2023.",
};

export default function PrivacyPolicyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          <ShieldCheck className="h-4 w-4" />
          Nigeria Data Protection Act (NDPA) 2023 Compliant
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground">
          Effective Date: December 2026 • Applies to goonucart campus marketplace users across Nigeria (launching at University of Jos).
        </p>
      </header>

      <section className="space-y-3 text-sm leading-relaxed text-foreground/90">
        <h2 className="text-lg font-bold text-foreground">1. Who We Are & Lawful Basis</h2>
        <p>
          goonucart (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;) operates a student-focused campus marketplace enabling students to buy, sell, and request goods and services on campus. We process personal data in accordance with the <strong>Nigeria Data Protection Act (NDPA) 2023</strong> based on your explicit consent, performance of the marketplace service you request, and our legitimate interest in keeping campus trade safe from fraud.
        </p>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-foreground/90">
        <h2 className="text-lg font-bold text-foreground">2. Data We Collect</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Account & Profile Data:</strong> Full name, email address, username, campus, hostel/area, optional bio, and avatar.</li>
          <li><strong>Contact Data (Access-Restricted):</strong> Your WhatsApp phone number is stored in an isolated database table protected by Row Level Security and is <strong>never</strong> exposed to logged-out visitors, public search engines, or crawlers. Only signed-in users can view your WhatsApp button to initiate trade.</li>
          <li><strong>Marketplace Activity:</strong> Listings, photos, Goonu Requests, seller offers, Move-out Bundles, 4-digit handover deal completion status, ratings, and safety reports.</li>
          <li><strong>Student ID Verification (Zero Long-Term Retention):</strong> If you apply for the Verified Student badge, you upload a photo of your student ID to an encrypted, private storage bucket accessible only to authorized moderators. <strong>Immediately after your application is approved or rejected, the student ID image is permanently deleted.</strong> We only retain your boolean verified status and review timestamp.</li>
        </ul>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-foreground/90">
        <h2 className="text-lg font-bold text-foreground">3. How We Protect Your Data</h2>
        <p>
          We apply defense-in-depth controls including HTTPS/TLS encryption in transit, PostgreSQL Row Level Security (RLS) on every table, server-side authorization checks, strict rate limiting, and buyer-only handover codes. We never sell student personal data to third-party data brokers or advertisers.
        </p>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-foreground/90">
        <h2 className="text-lg font-bold text-foreground">4. Your Rights Under NDPA 2023</h2>
        <p>Under Part VI of the Nigeria Data Protection Act 2023, you have the right to:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Access & Rectification:</strong> View and update your profile and WhatsApp number anytime in <Link href="/profile/settings" className="text-primary underline">Account Settings</Link>.</li>
          <li><strong>Erasure (&ldquo;Right to be Forgotten&rdquo;):</strong> Permanently delete your account, contact number, listings, and uploaded files immediately via the self-service <Link href="/profile/settings#delete-account" className="text-primary underline">Delete Account</Link> button.</li>
          <li><strong>Withdraw Consent & Object:</strong> Stop using optional features such as category alerts or student verification at any time.</li>
          <li><strong>Lodge a Complaint:</strong> You may escalate unresolved data protection concerns to the <strong>Nigeria Data Protection Commission (NDPC)</strong>.</li>
        </ul>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-foreground/90">
        <h2 className="text-lg font-bold text-foreground">5. Data Retention & Cookies</h2>
        <p>
          Active listings automatically expire after 30 days unless renewed. Essential authentication cookies are strictly used to keep you signed in securely; we do not deploy invasive cross-site ad trackers.
        </p>
      </section>
    </article>
  );
}
