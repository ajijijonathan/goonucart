import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { Navbar } from "@/components/layout/navbar";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Footer } from "@/components/layout/footer";
import { PwaInstallBanner } from "@/components/layout/pwa-install-banner";
import { getCurrentUserWithProfile } from "@/lib/security/auth-guards";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/supabase/env";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "goonucart — Campus Marketplace for UNIJOS & Beyond",
    template: "%s | goonucart",
  },
  description:
    "Buy, sell, and post Goonu Requests on your campus. Fast, student-verified campus marketplace launching at University of Jos (UNIJOS).",
  applicationName: "goonucart",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    title: "goonucart",
    statusBarStyle: "default",
  },
  keywords: [
    "goonucart",
    "UNIJOS marketplace",
    "University of Jos",
    "campus marketplace",
    "Nigeria student marketplace",
    "Goonu Requests",
  ],
  openGraph: {
    type: "website",
    siteName: "goonucart",
    title: "goonucart — Campus Marketplace",
    description:
      "Trade runs both ways on campus. Sell items, post Goonu Requests, and grab Move-out Bundles at UNIJOS.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf9f6" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1120" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { user, profile } = await getCurrentUserWithProfile();
  let unreadCount = 0;

  if (user) {
    const supabase = await createClient();
    const { count } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("is_read", false);
    unreadCount = count ?? 0;
  }

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col antialiased">
        <ThemeProvider>
          <Navbar profile={profile} unreadCount={unreadCount} />
          <main className="flex-1 pb-20 md:pb-0">{children}</main>
          <Footer />
          <BottomNav userId={user?.id} unreadCount={unreadCount} />
          <PwaInstallBanner />
          <Toaster richColors position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
