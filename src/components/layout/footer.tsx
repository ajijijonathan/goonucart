import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border bg-card pb-24 md:pb-10">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <BrandLogo />
            <p className="text-sm text-muted-foreground leading-relaxed">
              The two-way campus marketplace built for students. Sell what you no
              longer need, or post a Goonu Request and let campus sellers come to you.
            </p>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span>Launching at University of Jos (UNIJOS)</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-sm font-bold text-foreground">Marketplace</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/browse" className="hover:text-foreground">Browse Listings</Link></li>
              <li><Link href="/requests" className="hover:text-foreground">Goonu Requests</Link></li>
              <li><Link href="/bundles" className="hover:text-foreground">Move-out Bundles</Link></li>
              <li><Link href="/listings/new" className="hover:text-foreground">Sell an Item</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-sm font-bold text-foreground">Safety & Trust</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/profile/verify" className="hover:text-foreground">Student Verification</Link></li>
              <li><Link href="/terms#prohibited" className="hover:text-foreground">Prohibited Items</Link></li>
              <li><Link href="/terms#safety" className="hover:text-foreground">Campus Handover Safety</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-sm font-bold text-foreground">Legal (NDPA 2023)</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-foreground">Terms of Service</Link></li>
              <li><Link href="/profile/settings#delete-account" className="hover:text-foreground">Delete My Account</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} goonucart. Built for Nigerian university campuses.</p>
          <p>Always meet in a public campus spot and inspect before paying.</p>
        </div>
      </div>
    </footer>
  );
}
