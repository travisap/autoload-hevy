import type { PrilepinAssessment } from "@/lib/engine";

const STYLES: Record<PrilepinAssessment["status"], string> = {
  optimal: "bg-[rgba(52,211,153,0.16)] text-[var(--green)]",
  "in-zone": "bg-[rgba(59,130,246,0.16)] text-[var(--sky)]",
  under: "bg-[rgba(251,191,36,0.16)] text-[var(--amber)]",
  over: "bg-[rgba(251,113,133,0.16)] text-[var(--rose)]",
};

const LABELS: Record<PrilepinAssessment["status"], string> = {
  optimal: "Optimal",
  "in-zone": "In zone",
  under: "Under",
  over: "Over",
};

export function PrilepinBadge({ assessment }: { assessment: PrilepinAssessment }) {
  return (
    <span className={`chip ${STYLES[assessment.status]}`} title={assessment.summary}>
      {LABELS[assessment.status]} · {assessment.zone.label}
    </span>
  );
}
