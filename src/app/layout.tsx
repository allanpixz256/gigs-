import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { getLang } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/client";
import { ensureSeed } from "@/lib/seed";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BottomNav from "@/components/BottomNav";

export const metadata: Metadata = {
  title: "GIGS — Work. Earn. Connect.",
  description:
    "GIGS is Uganda's simple job marketplace. Find work, find workers, get things done — from one-day gigs to full-time jobs.",
  verification: {
    google: "hEO7bXl4aMfDqBhWhP2mEd8FwWthyEnj7FBlauBBmUE",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b1f4b",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: ReactNode }) {
  await ensureSeed();
  const lang = await getLang();
  const user = await getCurrentUser();
  return (
    <html lang={lang}>
      <body className="min-h-screen bg-white text-ink antialiased">
        <I18nProvider lang={lang}>
          <Header user={user ? { id: user.id, name: user.name, avatarUrl: user.avatarUrl, role: user.role, mode: user.mode } : null} />
          <main className="min-h-[70vh] pb-24 md:pb-0">{children}</main>
          <Footer />
          <BottomNav loggedIn={Boolean(user)} />
        </I18nProvider>
      </body>
    </html>
  );
}
