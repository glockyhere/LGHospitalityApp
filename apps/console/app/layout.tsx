import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Sidebar } from "../components/Sidebar";
import { FleetBreadcrumb } from "../components/FleetBreadcrumb";
import { TenantProvider } from "../lib/tenant-context";
import { getCurrentTenant } from "../lib/tenant";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "cyrillic"], display: "swap" });

export const metadata: Metadata = {
  title: "Pro:Centric Cloud Console",
  description:
    "Centralized fleet management for LG Pro:Centric hospitality TVs — over-the-air .epk firmware rollouts, IPK channel-app deployment, FTG channel-map distribution, Pro:Idiom key rotation, EZ-Manager onboarding, CCMS bridging, and webOS Hospitality telemetry.",
  robots: { index: false, follow: false }
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const tenant = await getCurrentTenant();

  return (
    <html lang="en" className={inter.className}>
      <body>
        <TenantProvider tenant={tenant}>
          <div className="shell">
            <Sidebar />
            <main className="shell__main">
              <FleetBreadcrumb />
              {children}
            </main>
          </div>
        </TenantProvider>
      </body>
    </html>
  );
}
