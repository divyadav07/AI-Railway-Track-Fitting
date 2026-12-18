import { Bell, ArrowRight, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";

const dotTone = {
  crit: "bg-brand-crit",
  warn: "bg-brand-warn",
  info: "bg-brand-info",
  ok: "bg-brand-ok",
};

export default function AlertsPanel({ data = [], role = "admin" }) {
  return (
    <div className="rounded-2xl border border-brand-border bg-brand-card p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-[0.95rem] font-semibold text-brand-text">
            <Bell size={16} className="text-brand-sub" strokeWidth={1.9} />
            Important Alerts
          </h3>
          {data.length > 0 && (
            <span className="rounded-full bg-brand-mint/15 px-2 py-0.5 text-[0.7rem] font-semibold text-brand-mintDark">
              {data.length} Live
            </span>
          )}
        </div>

        {data.length > 0 ? (
          <ul className="mt-4 space-y-3.5">
            {data.slice(0, 4).map((a) => (
              <li key={a.id} className="flex items-start gap-3 rounded-lg p-1.5 transition-colors hover:bg-brand-off/60">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotTone[a.tone] || dotTone.info}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[0.84rem] font-medium text-brand-text truncate">{a.title}</span>
                    <span className="shrink-0 text-[0.7rem] text-brand-sub">{a.time}</span>
                  </div>
                  <p className="mt-0.5 text-[0.76rem] text-brand-sub line-clamp-2">{a.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-6 flex flex-col items-center justify-center py-4 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-ok/10 text-brand-ok mb-2">
              <CheckCircle2 size={20} />
            </span>
            <p className="text-[0.84rem] font-medium text-brand-text">All systems normal</p>
            <p className="mt-0.5 text-[0.74rem] text-brand-sub">No critical track alerts currently open.</p>
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-brand-border/60">
        <Link
          to={`/dashboard/${role}/alerts`}
          className="flex items-center justify-between text-[0.78rem] font-medium text-brand-mintDark hover:underline"
        >
          <span>View all track alerts & notifications</span>
          <ArrowRight size={13} />
        </Link>
      </div>
    </div>
  );
}
