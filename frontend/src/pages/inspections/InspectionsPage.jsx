import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Camera, Plus, ScanLine } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout.jsx";
import InspectionFilters from "../../components/inspections/InspectionFilters.jsx";
import InspectionsTable from "../../components/inspections/InspectionsTable.jsx";
import ScannerModal from "../../components/scanner/ScannerModal.jsx";
import { inspections as mockInspections, toISODate } from "../../data/inspectionsData.js";
import { getInspections } from "../../api/inspections.js";
import { useAuth } from "../../context/AuthContext.jsx";

const statuses = ["Healthy", "Warning", "Critical", "Completed", "Pending", "Under Review"];

export default function InspectionsPage({ role }) {
  const { user } = useAuth();
  const isAdmin = role === "admin";
  const currentInspector = user?.Name || "";

  const [allInspections, setAllInspections] = useState(mockInspections);
  const [query, setQuery] = useState("");
  const [inspector, setInspector] = useState("all");
  const [status, setStatus] = useState("all");
  const [date, setDate] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadLiveInspections() {
      try {
        const res = await getInspections();
        if (!cancelled && Array.isArray(res?.data) && res.data.length > 0) {
          const liveList = res.data.map((row) => ({
            id: `#${row.inspection_id}`,
            assetId: String(row.asset_id),
            assetType: row.asset_type || "Fastener",
            location: row.location || "Railway Track",
            inspector: row.inspector_name || "Inspector",
            date: row.inspection_date
              ? new Date(row.inspection_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
              : "—",
            healthScore: Number(row.health_score || 90),
            status: row.status || row.health_status || "Completed",
          }));

          // Merge live inspections with mock data, prioritizing live records by ID
          const liveIds = new Set(liveList.map((i) => i.id));
          const remainingMocks = mockInspections.filter((m) => !liveIds.has(m.id));
          setAllInspections([...liveList, ...remainingMocks]);
        }
      } catch (err) {
        console.warn("Could not fetch inspections from API, using default dataset:", err.message);
      }
    }

    loadLiveInspections();
    return () => {
      cancelled = true;
    };
  }, []);

  const scoped = isAdmin
    ? allInspections
    : allInspections.filter((i) => i.inspector === currentInspector || !currentInspector);

  const inspectorNames = useMemo(
    () => [...new Set(allInspections.map((i) => i.inspector).filter(Boolean))],
    [allInspections]
  );

  const filtered = useMemo(() => {
    return scoped.filter((i) => {
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        i.id.toLowerCase().includes(q) ||
        i.assetId.toLowerCase().includes(q) ||
        i.assetType.toLowerCase().includes(q);
      const matchesInspector = inspector === "all" || i.inspector === inspector;
      const matchesStatus =
        status === "all" ||
        (i.status || "").toLowerCase() === status.toLowerCase();
      const matchesDate = !date || toISODate(i.date) === date;
      return matchesQuery && matchesInspector && matchesStatus && matchesDate;
    });
  }, [scoped, query, inspector, status, date]);

  const basePath = `/dashboard/${role}/inspections`;

  return (
    <DashboardLayout role={role}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-bg">
            <Camera size={19} className="text-brand-mint" strokeWidth={1.9} />
          </span>
          <div>
            <h1 className="text-[1.4rem] font-semibold leading-tight text-brand-text">
              {isAdmin ? "Inspections" : "My Inspections"}
            </h1>
            <p className="text-[0.85rem] text-brand-sub">
              {isAdmin
                ? "Monitor and review every inspection submitted across the network"
                : "Your inspection history — review past submissions or start a new one"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="btn-primary flex items-center gap-2 shadow-sm"
          >
            <ScanLine size={16} />
            Start Scan
          </button>
          <Link
            to={`/dashboard/${role}/inspections/new`}
            className="btn-outline flex items-center gap-1.5"
          >
            <Plus size={16} />
            New Inspection
          </Link>
        </div>
      </div>

      <div className="mt-6">
        <InspectionFilters
          query={query}
          onQueryChange={setQuery}
          inspector={inspector}
          onInspectorChange={setInspector}
          status={status}
          onStatusChange={setStatus}
          date={date}
          onDateChange={setDate}
          inspectors={inspectorNames}
          statuses={statuses}
          showInspector={isAdmin}
        />
      </div>

      <div className="mt-5">
        <InspectionsTable data={filtered} basePath={basePath} showInspector={isAdmin} />
      </div>

      <ScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} />
    </DashboardLayout>
  );
}
