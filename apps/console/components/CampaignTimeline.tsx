"use client";
import type { Campaign } from "@procentric/schemas";

export function CampaignTimeline({ campaigns }: { campaigns: Campaign[] }) {
  return (
    <ol className="campaign-timeline">
      {campaigns.map((c) => {
        const health = computeCohortHealth(c);
        return (
          <li key={c.id} data-state={c.state}>
            <header>
              <strong>{c.label}</strong>
              <code>{c.artifact.semver}</code>
              <span className={`pill pill--${stateTone(c.state)}`}>{c.state}</span>
            </header>
            <div className="campaign-timeline__cohorts">
              {c.cohorts.map((co) => (
                <div key={co.name} className="cohort">
                  <span>{co.name}</span>
                  <progress value={co.appliedCount} max={Math.max(1, co.targetCount)} />
                  <small>{co.appliedCount} / {co.targetCount}</small>
                </div>
              ))}
            </div>
            <footer>
              <span>cohort health: {(health.score * 100).toFixed(1)}%</span>
              <span>error budget remaining: {health.errorBudgetRemaining}</span>
            </footer>
          </li>
        );
      })}
    </ol>
  );
}

function computeCohortHealth(c: Campaign): { score: number; errorBudgetRemaining: number } {
  const totals = c.cohorts.reduce(
    (acc, co) => ({
      applied: acc.applied + co.appliedCount,
      target: acc.target + co.targetCount,
      errors: acc.errors + co.errorCount
    }),
    { applied: 0, target: 0, errors: 0 }
  );
  if (totals.applied === 0) return { score: 1, errorBudgetRemaining: 100 };
  const errorRate = totals.errors / totals.applied;
  const budget = 0.02;
  return {
    score: Math.max(0, 1 - errorRate / budget),
    errorBudgetRemaining: Math.max(0, Math.floor((budget - errorRate) * 10_000))
  };
}

function stateTone(s: Campaign["state"]) {
  switch (s) {
    case "rolling-forward": return "ok";
    case "pinned": return "warn";
    case "halted":
    case "rolling-back": return "crit";
    default: return "warn";
  }
}
