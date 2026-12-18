import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  FileBarChart,
  FileDown,
  Search,
  Filter,
  RefreshCw,
  Loader2,
  Eye,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Calendar,
  Layers,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout.jsx";
import { getReports, downloadInspectionReportPdf } from "../../api/reports.js";
import { useAuth } from "../../context/AuthContext.jsx";
import StatusPill, { healthColor } from "../../components/dashboard/StatusPill.jsx";

export default function ReportsPage({ role: propRole }) {
  const { user } = useAuth();
  const currentRole = propRole || (user?.Role || "admin").toLowerCase();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [downloadingId, setDownloadingId] = useState(null);
  const [errorNotice, setErrorNotice] = useState(null);

  const fetchReports = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setErrorNotice(null);

    try {
      const res = await getReports();
      const list = res?.data || [];
      setReports(list);
    } catch (err) {
      console.error("Failed to load reports:", err);
      setErrorNotice("Unable to load inspection reports from server.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleDownload = async (inspectionId) => {
    try {
      setDownloadingId(inspectionId);
      setErrorNotice(null);
      await downloadInspectionReportPdf(inspectionId);
    } catch (err) {
      console.error("PDF download failed:", err);
      setErrorNotice(`Failed to generate PDF for inspection #${inspectionId}`);
    } finally {
      setDownloadingId(null);
    }
  };

  const filteredReports = useMemo(() => {
    return reports.filter((item) => {
      const statusMatch =
        statusFilter === "all" ||
        String(item.health_status || item.asset_status || "").toLowerCase() === statusFilter.toLowerCase();

      const q = search.toLowerCase().trim();
      const searchMatch =
        !q ||
        String(item.AssetID || "").includes(q) ||
        String(item.inspection_id || "").includes(q) ||
        String(item.TrackNumber || "").toLowerCase().includes(q) ||
        String(item.Location || "").toLowerCase().includes(q) ||
        String(item.class_name || "").toLowerCase().includes(q) ||
        String(item.FittingType || "").toLowerCase().includes(q);

      return statusMatch && searchMatch;
    });
  }, [reports, statusFilter, search]);

  const stats = useMemo(() => {
    const total = reports.length;
    let healthy = 0;
    let warning = 0;
    let critical = 0;

    reports.forEach((r) => {
      const st = String(r.health_status || r.asset_status || "").toLowerCase();
      if (st.includes("healthy")) healthy++;
      else if (st.includes("warning") || st.includes("need")) warning++;
      else if (st.includes("critical")) critical++;
    });

    return { total, healthy, warning, critical };
  }, [reports]);

  return (
    <DashboardLayout role={currentRole}>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[1.35rem] font-bold text-brand-text">Inspection Reports & Audits</h1>
            <span className="rounded-full bg-brand-mint/15 px-2.5 py-0.5 text-[0.72rem] font-bold text-brand-mintDark border border-brand-mint/30">
              Live Database
            </span>
          </div>
          <p className="mt-1 text-[0.82rem] text-brand-sub">
            Review comprehensive safety inspection records and download official AI assessment PDF reports.
          </p>
        </div>

        <button
          onClick={() => fetchReports(true)}
          disabled={refreshing || loading}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-brand-border bg-brand-card px-3.5 py-2 text-[0.82rem] font-semibold text-brand-text shadow-sm transition hover:bg-brand-off disabled:opacity-50"
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {errorNotice && (
        <div className="mt-4 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-[0.82rem] text-rose-500">
          {errorNotice}
        </div>
      )}

      {/* KPI Stats */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-brand-border bg-brand-card p-4">
          <div className="flex items-center justify-between text-brand-sub">
            <span className="text-[0.75rem] font-medium uppercase tracking-wider">Total Reports</span>
            <FileBarChart size={17} className="text-brand-info" />
          </div>
          <div className="mt-2 text-[1.6rem] font-bold text-brand-text">{stats.total}</div>
          <div className="mt-0.5 text-[0.72rem] text-brand-sub">Recorded track assessments</div>
        </div>

        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-[0.75rem] font-medium uppercase tracking-wider">Healthy</span>
            <CheckCircle2 size={17} />
          </div>
          <div className="mt-2 text-[1.6rem] font-bold text-emerald-700">{stats.healthy}</div>
          <div className="mt-0.5 text-[0.72rem] text-emerald-600/80">Track fittings compliant</div>
        </div>

        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4">
          <div className="flex items-center justify-between text-amber-600">
            <span className="text-[0.75rem] font-medium uppercase tracking-wider">Warning</span>
            <AlertTriangle size={17} />
          </div>
          <div className="mt-2 text-[1.6rem] font-bold text-amber-700">{stats.warning}</div>
          <div className="mt-0.5 text-[0.72rem] text-amber-600/80">Missing screws or fasteners</div>
        </div>

        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4">
          <div className="flex items-center justify-between text-rose-600">
            <span className="text-[0.75rem] font-medium uppercase tracking-wider">Critical</span>
            <AlertCircle size={17} />
          </div>
          <div className="mt-2 text-[1.6rem] font-bold text-rose-700">{stats.critical}</div>
          <div className="mt-0.5 text-[0.72rem] text-rose-600/80">Joint cracks requiring action</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-brand-border bg-brand-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-sub" />
          <input
            type="text"
            placeholder="Search by Asset ID, Track, Location, or YOLO Class…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-brand-border bg-brand-off/60 pl-10 pr-4 py-2 text-[0.85rem] text-brand-text placeholder-brand-sub/70 outline-none transition focus:border-brand-mint"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter size={15} className="text-brand-sub" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter reports by status"
            className="rounded-xl border border-brand-border bg-brand-off/60 px-3 py-2 text-[0.82rem] font-medium text-brand-text outline-none transition focus:border-brand-mint"
          >
            <option value="all">All Statuses</option>
            <option value="healthy">Healthy</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
          </select>
        </div>
      </div>

      {/* Reports Table */}
      <div className="mt-4 overflow-hidden rounded-2xl border border-brand-border bg-brand-card shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center p-16 text-brand-sub">
            <Loader2 size={24} className="animate-spin mr-2 text-brand-mint" />
            Loading inspection reports from database…
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="p-12 text-center text-brand-sub">
            <FileBarChart size={36} className="mx-auto mb-2 opacity-50" />
            <p className="text-[0.95rem] font-medium text-brand-text">No inspection reports match your criteria</p>
            <p className="mt-1 text-[0.8rem]">Try clearing search filters or initiate a new track scan.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[0.82rem]">
              <thead>
                <tr className="border-b border-brand-border bg-brand-off/40 text-[0.72rem] font-bold uppercase tracking-wider text-brand-sub">
                  <th className="py-3 px-4">Inspection ID</th>
                  <th className="py-3 px-4">Asset & Track</th>
                  <th className="py-3 px-4">Inspection Date</th>
                  <th className="py-3 px-4">YOLO Detected Class</th>
                  <th className="py-3 px-4">Health Assessment</th>
                  <th className="py-3 px-4">Maintenance Priority</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {filteredReports.map((row, idx) => {
                  const inspId = row.inspection_id || idx;
                  const isDownloading = downloadingId === inspId;

                  return (
                    <tr key={`${inspId}-${idx}`} className="transition hover:bg-brand-off/30">
                      <td className="py-3.5 px-4 font-semibold text-brand-text">
                        <Link
                          to={`/dashboard/${currentRole}/inspections/${inspId}`}
                          className="text-brand-info hover:underline"
                        >
                          #{inspId}
                        </Link>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-brand-text">
                          <Link
                            to={`/dashboard/${currentRole}/assets/${row.AssetID}`}
                            className="hover:underline text-brand-mintDark"
                          >
                            Asset #{row.AssetID}
                          </Link>
                          {" · "}
                          <span className="font-normal text-brand-sub">{row.FittingType}</span>
                        </div>
                        <div className="text-[0.75rem] text-brand-sub">
                          {row.TrackNumber} — {row.Location}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-brand-sub">
                        <div className="flex items-center gap-1.5">
                          <Calendar size={13} />
                          <span>
                            {row.inspection_date
                              ? new Date(row.inspection_date).toLocaleDateString("en-US", {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                })
                              : "N/A"}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {row.class_name ? (
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-md px-2 py-0.5 text-[0.72rem] font-bold ${
                                row.class_name.includes("Good")
                                  ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                                  : row.class_name.includes("Joint")
                                  ? "bg-rose-500/10 text-rose-600 border border-rose-500/20"
                                  : "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                              }`}
                            >
                              {row.class_name}
                            </span>
                            {row.confidence && (
                              <span className="text-[0.7rem] text-brand-sub">
                                {(Number(row.confidence) * 100).toFixed(1)}%
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-brand-sub text-[0.75rem]">Standard fitting</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <StatusPill status={row.health_status || row.asset_status || "Healthy"} />
                          <span className="text-[0.75rem] font-semibold text-brand-sub">
                            {row.health_score || row.CurrentHealth || 96}%
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {row.maintenance_priority ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[0.7rem] font-bold ${
                              row.maintenance_priority === "Critical"
                                ? "bg-rose-500/15 text-rose-600"
                                : row.maintenance_priority === "High"
                                ? "bg-amber-500/15 text-amber-600"
                                : "bg-emerald-500/15 text-emerald-600"
                            }`}
                          >
                            {row.maintenance_priority}
                          </span>
                        ) : (
                          <span className="text-brand-sub text-[0.75rem]">Routine</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleDownload(inspId)}
                            disabled={isDownloading}
                            className="inline-flex items-center gap-1 rounded-lg border border-brand-border bg-brand-off/60 px-2.5 py-1 text-[0.75rem] font-semibold text-brand-text transition hover:border-brand-mint/50 hover:bg-brand-off disabled:opacity-50"
                            title="Download PDF Report"
                          >
                            {isDownloading ? (
                              <Loader2 size={13} className="animate-spin text-brand-mint" />
                            ) : (
                              <FileDown size={13} className="text-brand-mint" />
                            )}
                            <span>PDF</span>
                          </button>

                          <Link
                            to={`/dashboard/${currentRole}/inspections/${inspId}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-brand-border bg-brand-off/60 px-2.5 py-1 text-[0.75rem] font-semibold text-brand-text transition hover:border-brand-mint/50 hover:bg-brand-off"
                            title="View Full Inspection"
                          >
                            <Eye size={13} />
                            <span>View</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
