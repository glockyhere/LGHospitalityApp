"use client";
import { useState } from "react";
import type { RemoteSession } from "@procentric/schemas";
import { attachOperatorChannel } from "../lib/api";

export function RemoteSessionShelf({ sessions }: { sessions: RemoteSession[] }) {
  const [attached, setAttached] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const attach = async (s: RemoteSession) => {
    setError(null);
    try {
      const chan = await attachOperatorChannel({ sessionId: s.id, mode: "view+input" });
      setAttached(chan.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "attach failed");
    }
  };

  return (
    <div className="session-shelf">
      {sessions.map((s) => (
        <article key={s.id}>
          <header>
            <code>{s.deviceId.slice(0, 12)}</code>
            <span>{s.propertyName}</span>
            <span className={`pill pill--${s.state === "active" ? "ok" : "warn"}`}>{s.state}</span>
          </header>
          <footer>
            <span>operator: {s.assignedOperator ?? "unassigned"}</span>
            <button disabled={s.state !== "active" || attached === s.id} onClick={() => attach(s)}>
              {attached === s.id ? "attached" : "Take over"}
            </button>
          </footer>
        </article>
      ))}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
