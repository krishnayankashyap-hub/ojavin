import type { PackStatus, SafetyGrade } from "../types";

const STATUS_META: Record<PackStatus, { label: string; classes: string; dot: string }> = {
  ACTIVE_UNLOCKED: {
    label: "Live Unlocked (24h)",
    classes: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
    dot: "bg-emerald-500 animate-pulse",
  },
  READY_AT_HUB: {
    label: "Ready at Kirana Hub",
    classes: "bg-sky-50 text-sky-700 ring-1 ring-sky-600/20",
    dot: "bg-sky-500",
  },
  CHARGING_03C: {
    label: "0.3C Rack Charging",
    classes: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20",
    dot: "bg-amber-500",
  },
  AUTO_LOCKED: {
    label: "24h Expired (Locked)",
    classes: "bg-slate-100 text-slate-700 ring-1 ring-slate-600/20",
    dot: "bg-slate-500",
  },
  TAMPER_LOCKED: {
    label: "Tamper Lockout",
    classes: "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20",
    dot: "bg-rose-600",
  },
  QUARANTINED: {
    label: "Quarantined (Unsafe)",
    classes: "bg-rose-50 text-rose-800 ring-1 ring-rose-600/30",
    dot: "bg-rose-600",
  },
  RECYCLED_EPR: {
    label: "CPCB EPR Recycled",
    classes: "bg-purple-50 text-purple-700 ring-1 ring-purple-600/20",
    dot: "bg-purple-500",
  },
};

const GRADE_META: Record<SafetyGrade, { label: string; classes: string }> = {
  GRADE_A: {
    label: "Grade A • Cart Ready",
    classes: "bg-emerald-500/10 text-emerald-800 border border-emerald-500/25",
  },
  GRADE_B: {
    label: "Grade B • LED/USB Only",
    classes: "bg-amber-500/10 text-amber-800 border border-amber-500/25",
  },
  QUARANTINED: {
    label: "Rejected • Fire Risk",
    classes: "bg-rose-500/10 text-rose-800 border border-rose-500/25",
  },
};

export function PackStatusBadge({ status }: { status: PackStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap w-fit ${meta.classes}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function SafetyGradeBadge({ grade }: { grade: SafetyGrade }) {
  const meta = GRADE_META[grade];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold tracking-tight ${meta.classes}`}>
      {meta.label}
    </span>
  );
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function formatShortTime(iso: string | null): string {
  if (!iso) return "—";
  const dt = new Date(iso);
  return dt.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
