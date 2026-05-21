"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Boxes, CreditCard, KeyRound, MonitorSmartphone, Package, Radio, Tv, Users } from "lucide-react";

const NAV = [
  { href: "/fleet", label: "Fleet", icon: Boxes },
  { href: "/ota", label: "OTA (.epk)", icon: Radio },
  { href: "/ipk-apps", label: "IPK channel apps", icon: Package },
  { href: "/channel-maps", label: "RF / FTG maps", icon: Tv },
  { href: "/proidiom", label: "Pro:Idiom keys", icon: KeyRound },
  { href: "/telemetry", label: "Telemetry", icon: Activity },
  { href: "/sessions", label: "Remote sessions", icon: MonitorSmartphone },
  { href: "/tenants", label: "Tenants", icon: Users },
  { href: "/billing", label: "Billing", icon: CreditCard }
];

export function Sidebar() {
  const path = usePathname();
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">PRO:CENTRIC / CLOUD</div>
      <nav className="sidebar__nav">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} data-current={path.startsWith(href)}>
            <Icon size={16} /> {label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
