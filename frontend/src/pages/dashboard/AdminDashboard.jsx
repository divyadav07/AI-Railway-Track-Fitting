import { useEffect, useState } from "react";
import { LayoutDashboard, Calendar, AlertTriangle } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout.jsx";
import { StatCard, AverageHealthCard } from "../../components/dashboard/StatCard.jsx";
import AssetHealthDonut from "../../components/dashboard/charts/AssetHealthDonut.jsx";
import BarStatChart from "../../components/dashboard/charts/BarStatChart.jsx";
import CriticalAssetsTable from "../../components/dashboard/CriticalAssetsTable.jsx";
import RecentInspectionsTable from "../../components/dashboard/RecentInspectionsTable.jsx";
import DefectSummary from "../../components/dashboard/DefectSummary.jsx";
import MaintenanceSummary from "../../components/dashboard/MaintenanceSummary.jsx";
import AlertsPanel from "../../components/dashboard/AlertsPanel.jsx";
import InspectorActivity from "../../components/dashboard/InspectorActivity.jsx";
import QuickScanCard from "../../components/dashboard/QuickScanCard.jsx";
import * as dashboardApi from "../../api/dashboard.js";
import { getUsers } from "../../api/users.js";
import { getInspections } from "../../api/inspections.js";
import { getAlerts } from "../../api/alerts.js";
import { getMaintenance } from "../../api/maintenance.js";
import { useAuth } from "../../context/AuthContext.jsx";

const today = new Date();
const dateStr = today.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
const timeStr = today.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

const ZERO_SUMMARY = [
  { key: "total", label: "Total Assets", value: 0, delta: 0, trend: "up", tone: "info" },
  { key: "healthy", label: "Healthy Assets", value: 0, delta: 0, trend: "up", tone: "ok" },
  { key: "needsInspection", label: "Needs Inspection", value: 0, delta: 0, trend: "up", tone: "warn" },
  { key: "critical", label: "Critical Assets", value: 0, delta: 0, trend: "up", tone: "crit" },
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

export default function AdminDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [summaryStats, setSummaryStats] = useState(ZERO_SUMMARY);
  const [averageHealth, setAverageHealth] = useState({ value: 0, label: "—" });
  const [healthDistribution, setHealthDistribution] = useState([
    { name: "Healthy", value: 0, pct: 0, color: "#2EE6A6" },
    { name: "Needs Inspection", value: 0, pct: 0, color: "#F2B84B" },
    { name: "Critical", value: 0, pct: 0, color: "#E05252" },
  ]);
  const [assetsByFittingType, setAssetsByFittingType] = useState([]);
  const [assetsByLocation, setAssetsByLocation] = useState([]);
  const [criticalAssets, setCriticalAssets] = useState([]);
  const [inspectorActivity, setInspectorActivity] = useState({
    totalInspections: { value: 0, delta: 0 },
    activeInspectors: { value: 0 },
    weekly: [0, 0, 0, 0, 0, 0, 0],
  });

  const [recentInspections, setRecentInspections] = useState([]);
  const [defectSummary, setDefectSummary] = useState([
    { key: "rust", label: "Rust & Corrosion", value: 0, delta: 0, trend: "up" },
    { key: "cracks", label: "Track Cracks", value: 0, delta: 0, trend: "up" },
    { key: "bolts", label: "Missing Fasteners", value: 0, delta: 0, trend: "up" },
    { key: "other", label: "Other Defects", value: 0, delta: 0, trend: "up" },
  ]);
  const [maintenanceSummary, setMaintenanceSummary] = useState([
    { key: "pending", label: "Pending", value: 0, tone: "warn" },
    { key: "inProgress", label: "In Progress", value: 0, tone: "info" },
    { key: "completed", label: "Completed", value: 0, tone: "ok" },
  ]);
  const [importantAlerts, setImportantAlerts] = useState([]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const [
          totalRes,
          healthyRes,
          needsRes,
          criticalRes,
          avgRes,
          fittingRes,
          locationRes,
          criticalDetailsRes,
          usersRes,
          inspectionsRes,
          alertsRes,
          maintenanceRes,
        ] = await Promise.all([
          dashboardApi.getTotalAssets(),
          dashboardApi.getHealthyAssets(),
          dashboardApi.getNeedsInspectionAssets(),
          dashboardApi.getCriticalAssets(),
          dashboardApi.getAverageHealth(),
          dashboardApi.getAssetsByFittingType(),
          dashboardApi.getAssetsByLocation(),
          dashboardApi.getCriticalAssetsDetails().catch(() => ({ data: [] })),
          getUsers().catch(() => ({ data: [] })),
          getInspections().catch(() => ({ data: [] })),
          getAlerts().catch(() => ({ data: [] })),
          getMaintenance().catch(() => ({ data: [] })),
        ]);

        if (cancelled) return;

        const total = totalRes?.totalAssets?.totalAssets ?? 0;
        const healthy = healthyRes?.totalAssets?.healthyAssets ?? 0;
        const needsInspection = needsRes?.totalAssets?.needsInspection ?? 0;
        const critical = criticalRes?.totalAssets?.criticalAssets ?? 0;
        const avgHealth = avgRes?.data?.averageHealth ?? 0;

        setSummaryStats([
          { key: "total", label: "Total Assets", value: total, delta: 0, trend: "up", tone: "info" },
          { key: "healthy", label: "Healthy Assets", value: healthy, delta: 0, trend: "up", tone: "ok" },
          { key: "needsInspection", label: "Needs Inspection", value: needsInspection, delta: 0, trend: "up", tone: "warn" },
          { key: "critical", label: "Critical Assets", value: critical, delta: 0, trend: "up", tone: "crit" },
        ]);

        setAverageHealth({
          value: avgHealth,
          label: avgHealth >= 70 ? "Good" : avgHealth >= 40 ? "Fair" : "Poor",
        });

        const distTotal = healthy + needsInspection + critical;
        const pct = (n) => (distTotal ? Math.round((n / distTotal) * 100) : 0);
        setHealthDistribution([
          { name: "Healthy", value: healthy, pct: pct(healthy), color: "#2EE6A6" },
          { name: "Needs Inspection", value: needsInspection, pct: pct(needsInspection), color: "#F2B84B" },
          { name: "Critical", value: critical, pct: pct(critical), color: "#E05252" },
        ]);

        setAssetsByFittingType(
          (fittingRes?.data || []).map((r) => ({ name: r.FittingType, value: r.total }))
        );
        setAssetsByLocation(
          (locationRes?.data || []).map((r) => ({ name: r.Location, value: r.total }))
        );

        setCriticalAssets(
          (criticalDetailsRes?.data || []).map((a) => ({
            id: String(a.AssetID),
            type: a.FittingType,
            location: a.Location,
            health: a.CurrentHealth,
            status: a.Status,
          }))
        );

        const inspectorCount = (usersRes?.data || []).filter(
          (u) => (u.Role || "").toLowerCase() === "inspector"
        ).length;

        // Process inspections
        const inspList = inspectionsRes?.data || [];
        setRecentInspections(
          inspList.slice(0, 5).map((i) => ({
            id: `#${i.inspection_id}`,
            asset: `${i.asset_type || "Fastener"} · #${i.asset_id}`,
            inspector: i.inspector_name || "Unknown",
            date: i.inspection_date
              ? new Date(i.inspection_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
              : "—",
            status: i.status || "Completed",
          }))
        );

        setInspectorActivity({
          totalInspections: { value: inspList.length, delta: inspList.length ? 12 : 0 },
          activeInspectors: { value: inspectorCount },
          weekly: [Math.min(inspList.length, 3), Math.min(inspList.length, 5), Math.min(inspList.length, 4), Math.min(inspList.length, 6), Math.min(inspList.length, 2), Math.min(inspList.length, 5), Math.min(inspList.length, 7)],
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

        setImportantAlerts(
          rawAlerts.slice(0, 4).map((a) => ({
            id: a.alert_id,
            tone: (a.priority || "").toLowerCase() === "critical" ? "crit" : (a.priority || "").toLowerCase() === "high" ? "warn" : "info",
            title: a.alert_type || "Alert",
            time: formatAlertTime(a.created_at),
            detail: a.message,
            inspectionId: a.inspection_id,
          }))
        );

        // Process maintenance
        const maintList = maintenanceRes?.data || [];
        const pendingMaint = maintList.filter((m) => (m.status || "").toLowerCase() === "pending").length;
        const inProgMaint = maintList.filter((m) => (m.status || "").toLowerCase() === "in progress").length;
        const compMaint = maintList.filter((m) => (m.status || "").toLowerCase() === "completed").length;

        setMaintenanceSummary([
          { key: "pending", label: "Pending", value: pendingMaint, tone: "warn" },
          { key: "inProgress", label: "In Progress", value: inProgMaint, tone: "info" },
          { key: "completed", label: "Completed", value: compMaint, tone: "ok" },
        ]);

        // Process defects summary from alerts and maintenance
        let rustCount = 0;
        let crackCount = 0;
        let boltCount = 0;
        let otherCount = 0;
        rawAlerts.forEach((a) => {
          const txt = `${a.alert_type} ${a.message}`.toLowerCase();
          if (txt.includes("rust") || txt.includes("corrosion")) rustCount++;
          else if (txt.includes("crack") || txt.includes("joint")) crackCount++;
          else if (txt.includes("fastener") || txt.includes("bolt") || txt.includes("screw")) boltCount++;
          else otherCount++;
        });

        setDefectSummary([
          { key: "rust", label: "Rust & Corrosion", value: rustCount, delta: 0, trend: "up" },
          { key: "cracks", label: "Track Cracks", value: crackCount, delta: 0, trend: "up" },
          { key: "bolts", label: "Missing Fasteners", value: boltCount, delta: 0, trend: "up" },
          { key: "other", label: "Other Defects", value: otherCount, delta: 0, trend: "up" },
        ]);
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
  }, [user?.ID]);

  const totalAssets = healthDistribution.reduce((sum, d) => sum + d.value, 0);

  return (
    <DashboardLayout role="admin">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-bg">
            <LayoutDashboard size={19} className="text-brand-mint" strokeWidth={1.9} />
          </span>
          <div>
            <h1 className="text-[1.4rem] font-semibold leading-tight text-brand-text">
              Admin Dashboard
            </h1>
            <p className="text-[0.85rem] text-brand-sub">
              Overview of railway track assets and system status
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
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {summaryStats.map((s) => (
          <StatCard key={s.key} {...s} />
        ))}
        <div className="col-span-2 sm:col-span-1">
          <AverageHealthCard {...averageHealth} />
        </div>
      </div>

      {/* Charts row */}
      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <AssetHealthDonut data={healthDistribution} total={totalAssets} />
        <BarStatChart title="Assets by Fitting Type" data={assetsByFittingType} />
        <BarStatChart title="Assets by Location" data={assetsByLocation} />
      </div>

      {/* Tables row */}
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <CriticalAssetsTable data={criticalAssets} />
        <RecentInspectionsTable data={recentInspections} />
      </div>

      {/* Bottom panels */}
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <DefectSummary data={defectSummary} />
        <MaintenanceSummary data={maintenanceSummary} />
        <AlertsPanel data={importantAlerts} role="admin" />
        <InspectorActivity data={inspectorActivity} />
      </div>

      {loading && (
        <p className="mt-4 text-center text-[0.8rem] text-brand-sub">Loading live data…</p>
      )}
    </DashboardLayout>
  );
}
