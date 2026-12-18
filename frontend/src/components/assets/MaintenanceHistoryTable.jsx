import { Wrench, CheckCircle2, Clock, AlertTriangle, ShieldAlert } from "lucide-react";

export default function MaintenanceHistoryTable({ records = [], loading = false }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-8 text-[0.85rem] text-brand-sub">
        <Clock size={16} className="mr-2 animate-spin text-brand-mint" />
        Loading maintenance history…
      </div>
    );
  }

  if (!records || records.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-brand-border bg-brand-off/50 p-6 text-center">
        <Wrench size={28} className="mx-auto text-brand-sub/60" />
        <h4 className="mt-2 text-[0.88rem] font-medium text-brand-text">No Maintenance Records Found</h4>
        <p className="mt-1 text-[0.8rem] text-brand-sub">
          This fitting has no recorded maintenance or service interventions yet. Maintenance recommendations will appear here after inspections.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] text-left text-[0.85rem]">
        <thead>
          <tr className="border-b border-brand-border text-[0.75rem] text-brand-sub">
            <th className="py-2.5 font-medium">Record ID</th>
            <th className="py-2.5 font-medium">Date</th>
            <th className="py-2.5 font-medium">Priority</th>
            <th className="py-2.5 font-medium">Recommendation / Action</th>
            <th className="py-2.5 font-medium">Status</th>
            <th className="py-2.5 font-medium">Health Score</th>
          </tr>
        </thead>
        <tbody>
          {records.map((rec, idx) => {
            const id = rec.recommendation_id || rec.record_id || rec.inspection_id || `#M-${idx + 1}`;
            const date = rec.created_at || rec.inspection_date || rec.date || "Recent";
            const formattedDate = date && date.includes("T") ? date.split("T")[0] : date;
            const priority = rec.priority || rec.maintenance_priority || "Medium";
            const recommendation =
              rec.recommendation ||
              rec.maintenance_recommendation ||
              rec.notes ||
              rec.remarks ||
              "Scheduled maintenance & fitting inspection";
            const status = rec.status || rec.maintenance_status || "Completed";
            const health = rec.health_score ?? rec.healthScore ?? null;

            return (
              <tr key={idx} className="border-b border-brand-border/60 last:border-0 hover:bg-brand-off/30 transition-colors">
                <td className="py-3 font-medium text-brand-text">#{id}</td>
                <td className="py-3 text-brand-text/80">{formattedDate}</td>
                <td className="py-3">
                  <PriorityBadge priority={priority} />
                </td>
                <td className="py-3 text-brand-text/90 max-w-xs truncate" title={recommendation}>
                  {recommendation}
                </td>
                <td className="py-3">
                  <StatusBadge status={status} />
                </td>
                <td className="py-3 font-medium text-brand-text">
                  {health != null ? `${health}%` : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function PriorityBadge({ priority }) {
  const p = (priority || "").toLowerCase();
  let style = "bg-brand-info/10 text-brand-info border-brand-info/30";
  if (p === "critical" || p === "urgent") {
    style = "bg-brand-crit/10 text-brand-crit border-brand-crit/30";
  } else if (p === "high") {
    style = "bg-amber-500/10 text-amber-500 border-amber-500/30";
  } else if (p === "low") {
    style = "bg-brand-mint/10 text-brand-mintDark border-brand-mint/30";
  }

  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.72rem] font-medium capitalize ${style}`}>
      {priority}
    </span>
  );
}

function StatusBadge({ status }) {
  const s = (status || "").toLowerCase();
  let style = "bg-brand-off text-brand-sub border-brand-border";
  let icon = <Clock size={11} />;

  if (s === "completed" || s === "resolved") {
    style = "bg-brand-mint/10 text-brand-mintDark border-brand-mint/30";
    icon = <CheckCircle2 size={11} />;
  } else if (s === "pending" || s === "needs attention") {
    style = "bg-amber-500/10 text-amber-500 border-amber-500/30";
    icon = <AlertTriangle size={11} />;
  } else if (s === "critical" || s === "action required") {
    style = "bg-brand-crit/10 text-brand-crit border-brand-crit/30";
    icon = <ShieldAlert size={11} />;
  }

  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.72rem] font-medium ${style}`}>
      {icon}
      {status}
    </span>
  );
}
