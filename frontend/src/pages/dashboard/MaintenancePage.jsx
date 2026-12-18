import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Wrench,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  Search,
  Filter,
  Eye,
  Loader2,
  ArrowRight,
  ShieldCheck,
  PlayCircle,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout.jsx";
import { getMaintenance, updateMaintenanceStatus } from "../../api/maintenance.js";
import { useAuth } from "../../context/AuthContext.jsx";
import StatusPill from "../../components/dashboard/StatusPill.jsx";

const PRIORITY_STYLES = {
  Critical: {
    bg: "bg-red-500/10 text-red-500 border-red-500/20",
    dot: "bg-red-500",
  },
  High: {
    bg: "bg-amber-500/10 text-amber-500 border-amber-500/20",
    dot: "bg-amber-500",
  },
  Medium: {
    bg: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
    dot: "bg-yellow-500",
  },
  Low: {
    bg: "bg-blue-500/10 text-blue-500 border-blue-500/20",
    dot: "bg-blue-500",
  },
};

const STATUS_BADGES = {
  Pending: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  "In Progress": "bg-brand-info/10 text-brand-info border-brand-info/20",
  Completed: "bg-brand-ok/10 text-brand-ok border-brand-ok/20",
  Cancelled: "bg-brand-sub/10 text-brand-sub border-brand-sub/20",
};

export default function MaintenancePage({ role: propRole }) {
  const { user } = useAuth();
  const currentRole = propRole || (user?.Role || "admin").toLowerCase();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [actionLoading, setActionLoading] = useState(null);

  const fetchMaintenance = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await getMaintenance();
      const list = res?.data || [];
      setRecords(list);
    } catch (err) {
      console.error("Failed to load maintenance records:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMaintenance();
  }, []);

  const handleStatusChange = async (recommendationId, newStatus) => {
    setActionLoading(recommendationId);
    try {
      await updateMaintenanceStatus(recommendationId, newStatus);
      setRecords((prev) =>
        prev.map((r) =>
          r.recommendation_id === recommendationId ? { ...r, status: newStatus } : r
        )
      );
    } catch (err) {
      console.error("Failed to update maintenance status:", err);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchSearch =
        search === "" ||
        (r.recommendation || "").toLowerCase().includes(search.toLowerCase()) ||
        (r.fitting_type || "").toLowerCase().includes(search.toLowerCase()) ||
        (r.location || "").toLowerCase().includes(search.toLowerCase()) ||
        String(r.track_number || "").toLowerCase().includes(search.toLowerCase()) ||
        String(r.recommendation_id || "").includes(search);

      const matchStatus =
        statusFilter === "all" ||
        (r.status || "Pending").toLowerCase() === statusFilter.toLowerCase();

      const matchPriority =
        priorityFilter === "all" ||
        (r.priority || "Medium").toLowerCase() === priorityFilter.toLowerCase();

      return matchSearch && matchStatus && matchPriority;
    });
  }, [records, search, statusFilter, priorityFilter]);

  const counts = useMemo(() => {
    return {
      total: records.length,
      pending: records.filter((r) => (r.status || "Pending").toLowerCase() === "pending").length,
      inProgress: records.filter((r) => (r.status || "").toLowerCase() === "in progress").length,
      completed: records.filter((r) => (r.status || "").toLowerCase() === "completed").length,
      critical: records.filter((r) => (r.priority || "").toLowerCase() === "critical").length,
    };
  }, [records]);

  return (
    <DashboardLayout role={currentRole}>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-bg">
            <Wrench size={20} className="text-brand-mint" strokeWidth={1.9} />
          </span>
          <div>
            <h1 className="text-[1.4rem] font-semibold leading-tight text-brand-text">
              Predictive Maintenance
            </h1>
            <p className="text-[0.85rem] text-brand-sub">
              AI-driven repair recommendations, defect mitigations, and track engineering tasks
            </p>
          </div>
        </div>

        <button
          onClick={() => fetchMaintenance(true)}
          disabled={loading || refreshing}
          className="btn-outline flex items-center gap-2 self-start text-xs sm:self-auto"
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          Refresh Tasks
        </button>
      </div>

      {/* KPI Cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-brand-border bg-brand-card p-4">
          <div className="text-[0.78rem] font-medium text-brand-sub">Total Tasks</div>
          <div className="mt-1.5 text-[1.4rem] font-semibold text-brand-text">{counts.total}</div>
          <div className="mt-1 text-[0.72rem] text-brand-sub">Generated from scans</div>
        </div>

        <div className="rounded-2xl border border-brand-border bg-brand-card p-4">
          <div className="text-[0.78rem] font-medium text-brand-sub">Pending Review</div>
          <div className="mt-1.5 text-[1.4rem] font-semibold text-amber-500">{counts.pending}</div>
          <div className="mt-1 text-[0.72rem] text-brand-sub">Awaiting engineer dispatch</div>
        </div>

        <div className="rounded-2xl border border-brand-border bg-brand-card p-4">
          <div className="text-[0.78rem] font-medium text-brand-sub">In Progress</div>
          <div className="mt-1.5 text-[1.4rem] font-semibold text-brand-info">{counts.inProgress}</div>
          <div className="mt-1 text-[0.72rem] text-brand-sub">Currently being repaired</div>
        </div>

        <div className="rounded-2xl border border-brand-border bg-brand-card p-4">
          <div className="text-[0.78rem] font-medium text-brand-sub">Completed</div>
          <div className="mt-1.5 text-[1.4rem] font-semibold text-brand-ok">{counts.completed}</div>
          <div className="mt-1 text-[0.72rem] text-brand-sub">Successfully resolved</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-brand-border bg-brand-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-sub" />
          <input
            type="text"
            placeholder="Search recommendations by text, fitting, track, or ID..."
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
            <option value="pending">Pending</option>
            <option value="in progress">In Progress</option>
            <option value="completed">Completed</option>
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

      {/* Records Table / List */}
      <div className="mt-5 rounded-2xl border border-brand-border bg-brand-card overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-brand-sub">
            <Loader2 size={28} className="animate-spin text-brand-mint" />
            <p className="mt-3 text-[0.85rem]">Loading live maintenance tasks from database...</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <CheckCircle2 size={36} className="text-brand-ok/80" strokeWidth={1.7} />
            <h3 className="mt-3 text-[1rem] font-medium text-brand-text">No maintenance records found</h3>
            <p className="mt-1 text-[0.82rem] text-brand-sub">
              {records.length === 0
                ? "No maintenance tasks recorded yet. Completed scans automatically generate recommendations here."
                : "Try resetting your search query or filter options."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-brand-border/60">
            {filteredRecords.map((task) => {
              const pStyle = PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium;
              const sClass = STATUS_BADGES[task.status] || STATUS_BADGES.Pending;
              const dateObj = new Date(task.created_at || Date.now());
              const timeDisplay = Number.isNaN(dateObj.getTime())
                ? "Recently"
                : dateObj.toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  });

              return (
                <div
                  key={task.recommendation_id}
                  className="p-4 transition-colors hover:bg-brand-bg/30 sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[0.7rem] font-semibold ${pStyle.bg}`}
                        >
                          {task.priority} Priority
                        </span>
                        <span className={`rounded-full border px-2.5 py-0.5 text-[0.7rem] font-medium ${sClass}`}>
                          {task.status || "Pending"}
                        </span>
                        <span className="text-[0.72rem] text-brand-sub">
                          Task #{task.recommendation_id}
                        </span>
                      </div>

                      <p className="mt-2.5 text-[0.95rem] font-medium text-brand-text leading-relaxed">
                        {task.recommendation}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[0.78rem] text-brand-sub">
                        {task.fitting_type && (
                          <span>
                            <strong className="font-medium text-brand-text/90">Fitting:</strong>{" "}
                            {task.fitting_type} (Asset #{task.asset_id})
                          </span>
                        )}
                        {task.track_number && (
                          <span>
                            <strong className="font-medium text-brand-text/90">Track:</strong>{" "}
                            {task.track_number}
                          </span>
                        )}
                        {task.location && (
                          <span>
                            <strong className="font-medium text-brand-text/90">Location:</strong>{" "}
                            {task.location}
                          </span>
                        )}
                        {task.health_score != null && (
                          <span className="flex items-center gap-1.5">
                            <strong className="font-medium text-brand-text/90">Asset Health:</strong>
                            <StatusPill status={task.health_status || "Healthy"} />
                            <span className="font-semibold text-brand-text">{task.health_score}%</span>
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Clock size={12} /> {timeDisplay}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                      {task.inspection_id && (
                        <Link
                          to={`/dashboard/${currentRole}/inspections/${task.inspection_id}`}
                          className="btn-outline flex items-center gap-1.5 text-xs py-1.5 px-3"
                        >
                          <Eye size={13} />
                          View Scan
                        </Link>
                      )}

                      {(task.status || "Pending").toLowerCase() === "pending" && (
                        <button
                          onClick={() => handleStatusChange(task.recommendation_id, "In Progress")}
                          disabled={actionLoading === task.recommendation_id}
                          className="btn-primary flex items-center gap-1 text-xs py-1.5 px-3"
                        >
                          {actionLoading === task.recommendation_id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <PlayCircle size={13} />
                          )}
                          Start Work
                        </button>
                      )}

                      {(task.status || "").toLowerCase() === "in progress" && (
                        <button
                          onClick={() => handleStatusChange(task.recommendation_id, "Completed")}
                          disabled={actionLoading === task.recommendation_id}
                          className="rounded-xl border border-brand-ok/40 bg-brand-ok/10 px-3 py-1.5 text-xs font-medium text-brand-ok transition-colors hover:bg-brand-ok/20 flex items-center gap-1"
                        >
                          {actionLoading === task.recommendation_id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <CheckCircle2 size={13} />
                          )}
                          Mark Completed
                        </button>
                      )}

                      {(task.status || "").toLowerCase() === "completed" && (
                        <span className="flex items-center gap-1 text-xs font-medium text-brand-ok py-1.5 px-2">
                          <ShieldCheck size={14} /> Completed
                        </span>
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
