const styles = {
  Critical: "bg-brand-critBg text-brand-crit",
  Warning: "bg-brand-warnBg text-brand-warn",
  "Needs Inspection": "bg-brand-warnBg text-brand-warn",
  Completed: "bg-brand-okBg text-brand-ok",
  "Under Review": "bg-brand-infoBg text-brand-info",
  Healthy: "bg-brand-okBg text-brand-ok",
  High: "bg-brand-critBg text-brand-crit",
  Medium: "bg-brand-warnBg text-brand-warn",
  Low: "bg-brand-okBg text-brand-ok",
};

export default function StatusPill({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[0.72rem] font-medium ${
        styles[status] ?? "bg-brand-off text-brand-sub"
      }`}
    >
      {status}
    </span>
  );
}

export function healthColor(value) {
  if (value < 50) return "text-brand-crit";
  if (value < 80) return "text-brand-warn";
  return "text-brand-ok";
}
