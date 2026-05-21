"use client";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function MeteringChart({ series, dimension }: { series: Array<{ t: string; v: number }>; dimension: string }) {
  return (
    <div className="metering-chart">
      <h3>Metering — {dimension}</h3>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={series}>
          <XAxis dataKey="t" tick={{ fill: "#8a93a6", fontSize: 11 }} />
          <YAxis tick={{ fill: "#8a93a6", fontSize: 11 }} />
          <Tooltip />
          <Area type="monotone" dataKey="v" stroke="#6ea8ff" fill="rgba(110,168,255,0.15)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
