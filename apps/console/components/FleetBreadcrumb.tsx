"use client";
import { useSelectedLayoutSegments } from "next/navigation";
import { useTenant } from "../lib/tenant-context";

export function FleetBreadcrumb() {
  const segs = useSelectedLayoutSegments();
  const tenant = useTenant();
  if (!tenant) return null;
  return (
    <nav className="breadcrumb">
      <span>{tenant.name}</span>
      {segs.map((s, i) => <span key={i}> / {s}</span>)}
    </nav>
  );
}
