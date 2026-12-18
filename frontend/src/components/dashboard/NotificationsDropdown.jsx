import { useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  AlertOctagon,
  AlertTriangle,
  Info,
  Clock,
  ArrowRight,
  ExternalLink,
} from "lucide-react";

const PRIORITY_THEME = {
  Critical: {
    badge: "bg-red-500/15 text-red-500 border-red-500/20",
    dot: "bg-red-500",
    icon: AlertOctagon,
  },
  High: {
    badge: "bg-amber-500/15 text-amber-500 border-amber-500/20",
    dot: "bg-amber-500",
    icon: AlertTriangle,
  },
  Medium: {
    badge: "bg-yellow-500/15 text-yellow-600 border-yellow-500/20",
    dot: "bg-yellow-500",
    icon: Info,
  },
  Low: {
    badge: "bg-blue-500/15 text-blue-500 border-blue-500/20",
    dot: "bg-blue-500",
    icon: Info,
  },
};

function formatTimeAgo(dateString) {
  if (!dateString) return "Recent";
  const now = Date.now();
  const past = new Date(dateString).getTime();
  const diffSec = Math.floor((now - past) / 1000);

  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export default function NotificationsDropdown({
  open,
  onClose,
  alerts = [],
  unreadCount = 0,
  onMarkAsRead = () => {},
  onMarkAllAsRead = () => {},
  role = "admin",
}) {
  const panelRef = useRef(null);
  const navigate = useNavigate();

  // Close on click outside
  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open, onClose]);

  if (!open) return null;

  const handleAlertClick = async (alert) => {
    if ((alert.status || "").toLowerCase() === "unread") {
      await onMarkAsRead(alert.alert_id);
    }
    onClose();
    if (alert.inspection_id) {
      navigate(`/dashboard/${role}/inspections/${alert.inspection_id}`);
    } else {
      navigate(`/dashboard/${role}/alerts`);
    }
  };

  return (
    <div
      ref={panelRef}
      className="absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-2xl border border-brand-border bg-brand-card shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-brand-border px-4 py-3 bg-brand-card">
        <div className="flex items-center gap-2">
          <Bell size={16} className="text-brand-mint" />
          <h4 className="text-[0.92rem] font-semibold text-brand-text">Notifications</h4>
          {unreadCount > 0 && (
            <span className="rounded-full bg-brand-crit px-2 py-0.5 text-[0.68rem] font-bold text-white">
              {unreadCount} new
            </span>
          )}
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllAsRead}
            className="inline-flex items-center gap-1 text-[0.72rem] font-medium text-brand-mintDark hover:underline"
          >
            <CheckCheck size={13} />
            Mark all read
          </button>
        )}
      </div>

      {/* Notifications List */}
      <div className="max-h-[380px] overflow-y-auto divide-y divide-brand-border/60">
        {alerts.length > 0 ? (
          alerts.slice(0, 8).map((a) => {
            const isUnread = (a.status || "").toLowerCase() === "unread";
            const theme = PRIORITY_THEME[a.priority] || PRIORITY_THEME.Medium;
            const Icon = theme.icon;

            return (
              <div
                key={a.alert_id}
                onClick={() => handleAlertClick(a)}
                className={`flex items-start gap-3 p-3.5 cursor-pointer transition-colors ${
                  isUnread
                    ? "bg-brand-mint/[0.04] hover:bg-brand-mint/[0.08]"
                    : "hover:bg-brand-off/70 opacity-85"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${theme.badge}`}
                >
                  <Icon size={14} />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[0.82rem] font-semibold text-brand-text truncate">
                      {a.alert_type || "Track Alert"}
                    </span>
                    <span className="shrink-0 text-[0.68rem] text-brand-sub flex items-center gap-1">
                      <Clock size={10} />
                      {formatTimeAgo(a.created_at)}
                    </span>
                  </div>

                  <p className="mt-0.5 text-[0.76rem] text-brand-sub line-clamp-2 leading-relaxed">
                    {a.message}
                  </p>

                  <div className="mt-1.5 flex items-center gap-2 text-[0.68rem]">
                    {a.fitting_type && (
                      <span className="font-medium text-brand-text">
                        {a.fitting_type} #{a.asset_id}
                      </span>
                    )}
                    {a.location && (
                      <>
                        <span className="text-brand-sub">·</span>
                        <span className="text-brand-sub truncate">{a.location}</span>
                      </>
                    )}
                    {isUnread && (
                      <span className="ml-auto inline-block h-2 w-2 rounded-full bg-brand-crit shrink-0" />
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-8 text-center">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-brand-ok/10 text-brand-ok mb-2">
              <CheckCheck size={20} />
            </span>
            <p className="text-[0.85rem] font-medium text-brand-text">All caught up!</p>
            <p className="mt-0.5 text-[0.74rem] text-brand-sub">
              No active track alerts or unread notifications.
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-brand-border bg-brand-off/40 px-4 py-2.5 text-center">
        <Link
          to={`/dashboard/${role}/alerts`}
          onClick={onClose}
          className="inline-flex items-center gap-1.5 text-[0.78rem] font-semibold text-brand-mintDark hover:text-brand-mint"
        >
          View all in Alerts Console
          <ArrowRight size={13} />
        </Link>
      </div>
    </div>
  );
}

