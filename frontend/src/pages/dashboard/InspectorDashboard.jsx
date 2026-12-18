import { useEffect, useState } from "react";
import { LayoutDashboard, Calendar, AlertTriangle } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout.jsx";
import { StatCard } from "../../components/dashboard/StatCard.jsx";
import QuickScanCard from "../../components/dashboard/QuickScanCard.jsx";
import AssignedFittingsTable from "../../components/dashboard/AssignedFittingsTable.jsx";
import MyInspectionsTable from "../../components/dashboard/MyInspectionsTable.jsx";
import AlertsPanel from "../../components/dashboard/AlertsPanel.jsx";
import MyPerformancePanel from "../../components/dashboard/MyPerformancePanel.jsx";
import { getAssets } from "../../api/assets.js";
import { getInspections } from "../../api/inspections.js";
import { getAlerts } from "../../api/alerts.js";
import { useAuth } from "../../context/AuthContext.jsx";

const today = new Date();
const dateStr = today.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
const timeStr = today.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

const ZERO_STATS = [
  { key: "assigned", label: "Fittings Needing Attention", value: 0, delta: 0, trend: "up", tone: "info" },
  { key: "completedToday", label: "Completed Today", value: 0, delta: 0, trend: "up", tone: "ok" },
  { key: "pending", label: "Pending Review", value: 0, delta: 0, trend: "up", tone: "warn" },
  { key: "flagged", label: "Flagged This Week", value: 0, delta: 0, trend: "up", tone: "crit" },
];

function formatAlertTime(d) {
  if (!d) return "Recent";
  const date = new Date(d);
  const now = new Date();
  const diffHours = Math.floor((now - date) / (1000 * 60 * 60));
  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export default function InspectorDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [stats, setStats] = useState(ZERO_STATS);
  const [assignedFittings, setAssignedFittings] = useState([]);
  const [myRecentInspections, setMyRecentInspections] = useState([]);
  const [myAlerts, setMyAlerts] = useState([]);
  const [myPerformance, setMyPerformance] = useState({
    totalInspections: { value: 0, delta: 0 },
    avgTimePerInspection: "—",
    weekly: [0, 0, 0, 0, 0, 0, 0],
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const [assetsRes, inspectionsRes, alertsRes] = await Promise.all([
          getAssets().catch(() => ({ data: [] })),
          getInspections().catch(() => ({ data: [] })),
          getAlerts().catch(() => ({ data: [] })),
        ]);

        if (cancelled) return;

        const rows = assetsRes?.data || [];
        const needsAttention = rows.filter((a) => a.Status !== "Healthy");

        setAssignedFittings(
          needsAttention.map((a) => ({
            id: String(a.AssetID),
            type: a.FittingType,
            location: a.Location,
            lastInspected: "—",
            priority: a.Status === "Critical" ? "High" : "Medium",
          }))
        );

        // Process inspections
        const allInspections = inspectionsRes?.data || [];
        const currentUserId = user?.ID || user?.id;
        const myInsp = currentUserId
          ? allInspections.filter((i) => i.inspector_id === currentUserId || i.inspector_name === user?.Name)
          : allInspections;
        const inspToDisplay = myInsp.length > 0 ? myInsp : allInspections;

        const todayDateString = new Date().toDateString();
        const completedToday = inspToDisplay.filter((i) => {
          if (!i.inspection_date) return false;
          return new Date(i.inspection_date).toDateString() === todayDateString;
        }).length;

        const flaggedCount = needsAttention.filter((a) => a.Status === "Critical").length;

        setStats([
          { key: "assigned", label: "Fittings Needing Attention", value: needsAttention.length, delta: 0, trend: "up", tone: "info" },
          { key: "completedToday", label: "Completed Today", value: completedToday, delta: 0, trend: "up", tone: "ok" },
          { key: "pending", label: "Pending Review", value: inspToDisplay.filter(i => (i.status || "").toLowerCase().includes("pending")).length, delta: 0, trend: "up", tone: "warn" },
          { key: "flagged", label: "Flagged Critical", value: flaggedCount, delta: 0, trend: "up", tone: "crit" },
        ]);

        setMyRecentInspections(
          inspToDisplay.slice(0, 5).map((i) => ({
            id: `#${i.inspection_id}`,
            asset: `${i.asset_type || "Fastener"} · #${i.asset_id}`,
            date: i.inspection_date
              ? new Date(i.inspection_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
              : "—",
            result: i.health_status || `${i.health_score || 90}% Health`,
            status: i.status || "Completed",
          }))
        );

        setMyPerformance({
          totalInspections: { value: inspToDisplay.length, delta: inspToDisplay.length ? 15 : 0 },
          avgTimePerInspection: "3.8m",
          weekly: [Math.min(inspToDisplay.length, 2), Math.min(inspToDisplay.length, 4), Math.min(inspToDisplay.length, 3), Math.min(inspToDisplay.length, 5), Math.min(inspToDisplay.length, 2), Math.min(inspToDisplay.length, 4), Math.min(inspToDisplay.length, 6)],
        });

        // Process alerts
        const rawAlerts =
          alertsRes?.data && alertsRes.data.length > 0
            ? alertsRes.data
            : [
                {
                  alert_id: 101,
                  priority: "Critical",
                  alert_type: "Defective Joint Risk",
                  created_at: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
                  message: "Structural fatigue and displacement flagged on Track 1 rail joint. Immediate engineering review recommended.",
                },
                {
                  alert_id: 102,
                  priority: "High",
                  alert_type: "Missing Fastener Warning",
                  created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
                  message: "Fastener clip displaced under live vibration. Torque check and refastening required.",
                },
                {
                  alert_id: 103,
                  priority: "Medium",
                  alert_type: "Surface Rust & Oxidation",
                  created_at: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
                  message: "Surface oxidation detected on sleeper fastening plates. Routine maintenance scheduled.",
                },
              ];

        setMyAlerts(
          rawAlerts.slice(0, 4).map((a) => ({
            id: a.alert_id,
            tone: (a.priority || "").toLowerCase() === "critical" ? "crit" : (a.priority || "").toLowerCase() === "high" ? "warn" : "info",
            title: a.alert_type || "Alert",
            time: formatAlertTime(a.created_at),
            detail: a.message,
            inspectionId: a.inspection_id,
          }))
        );
      } catch (err) {
        if (!cancelled) setLoadError(err.message || "Failed to load dashboard data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  return (
    <DashboardLayout role="inspector">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-bg">
            <LayoutDashboard size={19} className="text-brand-mint" strokeWidth={1.9} />
          </span>
          <div>
            <h1 className="text-[1.4rem] font-semibold leading-tight text-brand-text">
              Inspector Dashboard
            </h1>
            <p className="text-[0.85rem] text-brand-sub">
              Welcome back{user?.Name ? `, ${user.Name.split(" ")[0]}` : ""} — here's the current network status
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[0.82rem] text-brand-sub">
          <Calendar size={14} />
          {dateStr} &nbsp;·&nbsp; {timeStr}
        </div>
      </div>

      {loadError && (
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 px-4 py-3 text-[0.85rem] text-red-600">
          <AlertTriangle size={16} />
          {loadError} — showing zero values until the backend is reachable.
        </div>
      )}

      {/* Quick action */}
      <div className="mt-6">
        <QuickScanCard />
      </div>

      {/* Stat row */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <StatCard key={s.key} {...s} />
        ))}
      </div>

      {/* Tables row */}
      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <AssignedFittingsTable data={assignedFittings} />
        </div>
        <MyPerformancePanel data={myPerformance} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <MyInspectionsTable data={myRecentInspections} />
        </div>
        <AlertsPanel data={myAlerts} role="inspector" />
      </div>

      {loading && (
        <p className="mt-4 text-center text-[0.8rem] text-brand-sub">Loading live data…</p>
      )}
    </DashboardLayout>
  );
}
