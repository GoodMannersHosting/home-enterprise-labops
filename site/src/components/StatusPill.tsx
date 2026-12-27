import type { Status } from "../data";

const config: Record<Status, { label: string; className: string }> = {
  working: { label: "working", className: "pill-working" },
  "in-progress": { label: "in progress", className: "pill-wip" },
  "not-started": { label: "not started", className: "pill-planned" },
};

export function StatusPill({ status }: { status: Status }) {
  const c = config[status];
  return <span className={`pill ${c.className}`}>{c.label}</span>;
}
