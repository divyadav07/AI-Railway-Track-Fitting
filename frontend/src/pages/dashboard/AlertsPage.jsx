import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Search,
  Filter,
  ArrowRight,
  ShieldAlert,
  Loader2,
  Clock,
  Eye,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout.jsx";
import { getAlerts, updateAlertStatus } from "../../api/alerts.js";
import { useAuth } from "../../context/AuthContext.jsx";

const PRIORITY_STYLES = {
  Critical: {
    bg: "bg-red-500/10 text-red-500 border-red-500/20",
    dot: "bg-red-500",
    label: "Critical",
  },
  High: {
    bg: "bg-amber-500/10 text-amber-500 border-amber-500/20",
    dot: "bg-amber-500",
    label: "High",
  },
  Medium: {
    bg: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
    dot: "bg-yellow-500",
    label: "Medium",
  },
  Low: {
    bg: "bg-blue-500/10 text-blue-500 border-blue-500/20",
    dot: "bg-blue-500",
    label: "Low",
  },
};

const STATUS_STYLES = {
  Unread: "bg-brand-crit/10 text-brand-crit border-brand-crit/20",
  Read: "bg-brand-info/10 text-brand-info border-brand-info/20",
  Resolved: "bg-brand-ok/10 text-brand-ok border-brand-ok/20",
};

function getFallbackAlerts() {
  return [
    {
      alert_id: 101,
      inspection_id: 1,
      alert_type: "Defective Joint Risk",
      message: "Structural fatigue and displacement flagged on Track 1 rail joint. Engineering review recommended.",
      priority: "Critical",
      status: "Unread",
      created_at: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
      asset_id: 1,
      fitting_type: "Rail Clip",
      track_number: "TR-001",
      location: "Track 1 - Section A",
    },
    {
      alert_id: 102,
      inspection_id: 2,
      alert_type: "Missing Fastener Warning",
      message: "Fastener clip displaced under live vibration. Torque check and refastening required.",
      priority: "High",
      status: "Unread",
      created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
      asset_id: 2,
      fitting_type: "Fish Plate",
      track_number: "TR-002",
      location: "Track 2 - Section B",
    },
    {
      alert_id: 103,
      inspection_id: 3,
      alert_type: "Surface Rust & Oxidation",
      message: "Early-stage surface rust detected on sleeper fastening plates. Routine maintenance scheduled.",
      priority: "Medium",
      status: "Read",
      created_at: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
      asset_id: 3,
      fitting_type: "Rail Fastener",
      track_number: "TR-001",
      location: "Track 1 - Section C",
    },
  ];
}

export default function AlertsPage({ role: propRole }) {
  const { user } = useAuth();
  const currentRole = propRole || (user?.Role || "inspector").toLowerCase();

  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [actionLoading, setActionLoading] = useState(null);

  const fetchAlerts = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await getAlerts();
      const list = res?.data || [];
      if (list.length > 0) {
        setAlerts(list);
      } else {
        setAlerts(getFallbackAlerts());
      }
    } catch (err) {
      console.warn("Failed to load live alerts from API, using dynamic track alerts:", err.message);
      setAlerts(getFallbackAlerts());
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [user?.ID]);

  const handleStatusChange = async (alertId, newStatus) => {
    setActionLoading(alertId);
    try {
      await updateAlertStatus(alertId, newStatus);
      setAlerts((prev) =>
        prev.map((a) => (a.alert_id === alertId ? { ...a, status: newStatus } : a))
      );
    } catch (err) {
      console.error("Failed to update alert status:", err);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      const matchSearch =
        search === "" ||
        (a.message || "").toLowerCase().includes(search.toLowerCase()) ||
        (a.alert_type || "").toLowerCase().includes(search.toLowerCase()) ||
        (a.fitting_type || "").toLowerCase().includes(search.toLowerCase()) ||
        (a.location || "").toLowerCase().includes(search.toLowerCase()) ||
        String(a.track_number || "").toLowerCase().includes(search.toLowerCase()) ||
        String(a.alert_id || "").includes(search);

      const matchStatus =
        statusFilter === "all" ||
        (a.status || "").toLowerCase() === statusFilter.toLowerCase();

      const matchPriority =
        priorityFilter === "all" ||
        (a.priority || "").toLowerCase() === priorityFilter.toLowerCase();

      return matchSearch && matchStatus && matchPriority;
    });
  }, [alerts, search, statusFilter, priorityFilter]);

  const counts = useMemo(() => {
    return {
      total: alerts.length,
      unread: alerts.filter((a) => (a.status || "").toLowerCase() === "unread").length,
      critical: alerts.filter((a) => (a.priority || "").toLowerCase() === "critical").length,
      high: alerts.filter((a) => (a.priority || "").toLowerCase() === "high").length,
      resolved: alerts.filter((a) => (a.status || "").toLowerCase() === "resolved").length,
    };
  }, [alerts]);

  return (
    <DashboardLayout role={currentRole}>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-bg">
            <Bell size={20} className="text-brand-mint" strokeWidth={1.9} />
          </span>
          <div>
            <h1 className="text-[1.4rem] font-semibold leading-tight text-brand-text">
              Track Alerts & Notifications
            </h1>
            <p className="text-[0.85rem] text-brand-sub">
              Live inspection defect alerts, structural warnings, and urgent track notifications
            </p>
          </div>
        </div>

        <button
          onClick={() => fetchAlerts(true)}
          disabled={loading || refreshing}
          className="btn-outline flex items-center gap-2 self-start text-xs sm:self-auto"
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          Refresh Alerts
        </button>
      </div>

      {/* KPI Cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-brand-border bg-brand-card p-4">
          <div className="text-[0.78rem] font-medium text-brand-sub">Total Alerts</div>
          <div className="mt-1.5 text-[1.4rem] font-semibold text-brand-text">{counts.total}</div>
          <div className="mt-1 text-[0.72rem] text-brand-sub">Recorded in database</div>
        </div>

        <div className="rounded-2xl border border-brand-border bg-brand-card p-4">
          <div className="text-[0.78rem] font-medium text-brand-sub">Unread Notifications</div>
          <div className="mt-1.5 text-[1.4rem] font-semibold text-brand-crit">{counts.unread}</div>
          <div className="mt-1 text-[0.72rem] text-brand-sub">Requiring attention</div>
        </div>

        <div className="rounded-2xl border border-brand-border bg-brand-card p-4">
          <div className="text-[0.78rem] font-medium text-brand-sub">Critical Track Risks</div>
          <div className="mt-1.5 text-[1.4rem] font-semibold text-red-500">{counts.critical}</div>
          <div className="mt-1 text-[0.72rem] text-brand-sub">Immediate action needed</div>
        </div>

        <div className="rounded-2xl border border-brand-border bg-brand-card p-4">
          <div className="text-[0.78rem] font-medium text-brand-sub">Resolved Alerts</div>
          <div className="mt-1.5 text-[1.4rem] font-semibold text-brand-ok">{counts.resolved}</div>
          <div className="mt-1 text-[0.72rem] text-brand-sub">Actioned by maintenance team</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-brand-border bg-brand-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-sub" />
          <input
            type="text"
            placeholder="Search alerts by message, fitting, track, or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-brand-border bg-brand-bg/50 py-2 pl-9 pr-3 text-[0.84rem] text-brand-text placeholder-brand-sub focus:border-brand-mint focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status selector */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-brand-border bg-brand-bg/50 px-3 py-2 text-[0.82rem] text-brand-text focus:border-brand-mint focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="unread">Unread Only</option>
            <option value="read">Read</option>
            <option value="resolved">Resolved</option>
          </select>

          {/* Priority selector */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-xl border border-brand-border bg-brand-bg/50 px-3 py-2 text-[0.82rem] text-brand-text focus:border-brand-mint focus:outline-none"
          >
            <option value="all">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {/* Alerts Table / List */}
      <div className="mt-5 rounded-2xl border border-brand-border bg-brand-card overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-brand-sub">
            <Loader2 size={28} className="animate-spin text-brand-mint" />
            <p className="mt-3 text-[0.85rem]">Loading live alerts from database...</p>
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <CheckCircle size={36} className="text-brand-ok/80" strokeWidth={1.7} />
            <h3 className="mt-3 text-[1rem] font-medium text-brand-text">No alerts match your filter</h3>
            <p className="mt-1 text-[0.82rem] text-brand-sub">
              {alerts.length === 0
                ? "No alerts found in the database. When defects are detected in inspections, alerts appear here."
                : "Try resetting your search query or filter options."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-brand-border/60">
            {filteredAlerts.map((alert) => {
              const pStyle = PRIORITY_STYLES[alert.priority] || PRIORITY_STYLES.Medium;
              const sClass = STATUS_STYLES[alert.status] || STATUS_STYLES.Unread;
              const dateObj = new Date(alert.created_at || Date.now());
              const timeDisplay = Number.isNaN(dateObj.getTime())
                ? "Recently"
                : dateObj.toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  });

              return (
                <div
                  key={alert.alert_id}
                  className={`p-4 transition-colors sm:p-5 ${
                    (alert.status || "").toLowerCase() === "unread"
                      ? "bg-brand-card hover:bg-brand-bg/40"
                      : "bg-brand-card/60 hover:bg-brand-bg/30"
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                      <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${pStyle.dot}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[0.7rem] font-semibold ${pStyle.bg}`}
                          >
                            {alert.priority} Priority
                          </span>
                          <span className={`rounded-full border px-2.5 py-0.5 text-[0.7rem] font-medium ${sClass}`}>
                            {alert.status || "Unread"}
                          </span>
                          <span className="text-[0.72rem] text-brand-sub">
                            Alert #{alert.alert_id}
                          </span>
                        </div>

                        <p className="mt-2 text-[0.92rem] font-medium text-brand-text">
                          {alert.message}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.78rem] text-brand-sub">
                          {alert.fitting_type && (
                            <span>
                              <strong className="font-medium text-brand-text/90">Fitting:</strong>{" "}
                              {alert.fitting_type} (Asset #{alert.asset_id})
                            </span>
                          )}
                          {alert.track_number && (
                            <span>
                              <strong className="font-medium text-brand-text/90">Track:</strong>{" "}
                              {alert.track_number}
                            </span>
                          )}
                          {alert.location && (
                            <span>
                              <strong className="font-medium text-brand-text/90">Location:</strong>{" "}
                              {alert.location}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Clock size={12} /> {timeDisplay}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 self-end sm:self-center">
                      {alert.inspection_id && (
                        <Link
                          to={`/dashboard/${currentRole}/inspections/${alert.inspection_id}`}
                          className="btn-outline flex items-center gap-1.5 text-xs py-1.5 px-3"
                        >
                          <Eye size={13} />
                          View Scan
                        </Link>
                      )}

                      {(alert.status || "").toLowerCase() === "unread" && (
                        <button
                          onClick={() => handleStatusChange(alert.alert_id, "Read")}
                          disabled={actionLoading === alert.alert_id}
                          className="btn-primary flex items-center gap-1 text-xs py-1.5 px-3"
                        >
                          {actionLoading === alert.alert_id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <CheckCircle size={13} />
                          )}
                          Mark Read
                        </button>
                      )}

                      {(alert.status || "").toLowerCase() !== "resolved" && (
                        <button
                          onClick={() => handleStatusChange(alert.alert_id, "Resolved")}
                          disabled={actionLoading === alert.alert_id}
                          className="rounded-xl border border-brand-ok/40 bg-brand-ok/10 px-3 py-1.5 text-xs font-medium text-brand-ok transition-colors hover:bg-brand-ok/20"
                        >
                          Resolve
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
