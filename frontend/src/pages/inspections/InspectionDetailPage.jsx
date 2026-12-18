import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, MapPin, User, CalendarClock, ImageOff, Loader2 } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout.jsx";
import StatusPill, { healthColor } from "../../components/dashboard/StatusPill.jsx";
import AIResultsPanel from "../../components/inspections/AIResultsPanel.jsx";
import { getInspectionById as getMockInspectionById } from "../../data/inspectionsData.js";
import { getInspectionById as getApiInspectionById } from "../../api/inspections.js";

function mapBackendDetectionsToAiResult(detections = [], assetType = "Fastener", healthScore = 90, healthStatus = null) {
  const crackDet = detections.find(
    (d) =>
      (d.class_name || "").toLowerCase().includes("defective joint") ||
      (d.class_name || "").toLowerCase().includes("crack") ||
      (d.class_name || "").toLowerCase().includes("broken")
  );
  const boltDet = detections.find(
    (d) =>
      (d.class_name || "").toLowerCase().includes("missing fastener") ||
      (d.class_name || "").toLowerCase().includes("missing dogscrew") ||
      (d.class_name || "").toLowerCase().includes("missing bolt")
  );
  const goodJoint = detections.find((d) => (d.class_name || "").toLowerCase().includes("good joint"));
  const goodFastener = detections.find((d) => (d.class_name || "").toLowerCase().includes("good fasteners"));

  const toPct = (c) => Math.round(Number(c) > 1 ? Number(c) : Number(c) * 100);
  const topDet = goodFastener || goodJoint || crackDet || boltDet || detections[0];

  const hasJoint = Boolean(crackDet || goodJoint);
  const hasFastener = Boolean(boltDet || goodFastener);
  const inferredLabel =
    hasJoint && hasFastener
      ? "Track Joint & Fastener"
      : hasJoint
      ? "Track Joint"
      : hasFastener
      ? "Rail Fastener"
      : assetType;

  return {
    fitting: {
      label: inferredLabel,
      confidence: topDet ? toPct(topDet.confidence) : 0,
    },
    crack: {
      detected: Boolean(crackDet),
      confidence: crackDet ? toPct(crackDet.confidence) : (goodJoint ? Math.max(2, 100 - toPct(goodJoint.confidence)) : 0),
    },
    missingBolt: {
      detected: Boolean(boltDet),
      confidence: boltDet ? toPct(boltDet.confidence) : (goodFastener ? Math.max(2, 100 - toPct(goodFastener.confidence)) : 0),
    },
    healthScore,
    healthStatus: healthStatus || (healthScore >= 80 ? "Healthy" : healthScore >= 50 ? "Warning" : "Critical"),
    predictions: detections,
  };
}

export default function InspectionDetailPage({ role }) {
  const { id } = useParams();
  const [inspection, setInspection] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      const cleanId = String(id || "").replace(/\D/g, "");

      try {
        if (cleanId) {
          const res = await getApiInspectionById(cleanId);
          if (res?.data && !cancelled) {
            const row = res.data;
            const dateObj = row.inspection_date ? new Date(row.inspection_date) : new Date();
            const filename = row.image_path ? row.image_path.split(/[\\/]/).pop() : null;

            const mapped = {
              id: `#${row.inspection_id}`,
              assetId: String(row.asset_id),
              assetType: row.asset_type || "Fastener",
              location: row.location || "Railway Track",
              inspector: row.inspector_name || "Inspector",
              date: dateObj.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
              time: dateObj.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
              healthScore: Number(row.health_score || 90),
              status: row.status || row.health_status || "Completed",
              remarks: row.remarks || row.health_recommendation || "No inspector remarks provided.",
              images: filename
                ? [{ label: row.image_type || "Fitting Photo", url: `/uploads/${filename}` }]
                : [{ label: "Fitting Photo", url: null }],
              aiResult: mapBackendDetectionsToAiResult(
                row.detections || [],
                row.asset_type || "Fastener",
                Number(row.health_score ?? 90),
                row.health_status || row.status
              ),
            };
            setInspection(mapped);
            setLoading(false);
            return;
          }
        }
      } catch (err) {
        console.warn("Backend inspection query error, falling back to mock record:", err.message);
      }

      if (!cancelled) {
        const mock = getMockInspectionById(`#${id}`) || getMockInspectionById(id);
        setInspection(mock || null);
        setLoading(false);
      }
    }

    loadData();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <DashboardLayout role={role}>
        <div className="flex h-64 items-center justify-center gap-2 text-brand-sub">
          <Loader2 size={18} className="animate-spin" />
          <span>Loading inspection details…</span>
        </div>
      </DashboardLayout>
    );
  }

  if (!inspection) {
    return (
      <DashboardLayout role={role}>
        <p className="text-[0.9rem] text-brand-sub">
          Inspection #{id} was not found.{" "}
          <Link to={`/dashboard/${role}/inspections`} className="text-brand-info underline">
            Back to Inspections
          </Link>
        </p>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role={role}>
      <Link
        to={`/dashboard/${role}/inspections`}
        className="inline-flex items-center gap-1.5 text-[0.85rem] text-brand-sub transition-colors hover:text-brand-text"
      >
        <ArrowLeft size={15} /> Back to Inspections
      </Link>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-[1.4rem] font-semibold leading-tight text-brand-text">
              Inspection {inspection.id}
            </h1>
            <StatusPill status={inspection.status} />
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.85rem] text-brand-sub">
            <span>
              Asset{" "}
              <Link to={`/dashboard/${role}/assets/${inspection.assetId}`} className="font-medium text-brand-info hover:underline">
                {inspection.assetId}
              </Link>{" "}
              · {inspection.assetType}
            </span>
            <span className="flex items-center gap-1"><MapPin size={13} /> {inspection.location}</span>
            <span className="flex items-center gap-1"><User size={13} /> {inspection.inspector}</span>
            <span className="flex items-center gap-1"><CalendarClock size={13} /> {inspection.date} · {inspection.time}</span>
          </div>
        </div>

        <div className={`shrink-0 rounded-xl border px-4 py-2.5 text-center ${healthColor(inspection.healthScore)} border-current/20 bg-current/5`}>
          <div className="text-[1.4rem] font-semibold leading-none">{inspection.healthScore}%</div>
          <div className="mt-0.5 text-[0.68rem] opacity-80">Health score</div>
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        {/* Images */}
        <div className="rounded-2xl border border-brand-border bg-brand-card p-5">
          <h3 className="text-[0.95rem] font-semibold text-brand-text">Inspection Images</h3>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {inspection.images.map((img, idx) => (
              <div key={img.label || idx} className="flex flex-col items-center gap-1.5">
                <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-brand-border bg-brand-off">
                  {img.url ? (
                    <img
                      src={img.url}
                      alt={img.label}
                      className="h-full w-full object-cover transition-transform hover:scale-105"
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                  ) : (
                    <ImageOff size={18} className="text-brand-sub" strokeWidth={1.6} />
                  )}
                </div>
                <span className="text-[0.7rem] text-brand-sub">{img.label}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[0.72rem] text-brand-sub">
            Inspection image evidence processed through railway track defect detection.
          </p>
        </div>

        <AIResultsPanel result={inspection.aiResult} imageUrl={inspection.images?.[0]?.url} />
      </div>

      {/* Remarks */}
      <div className="mt-6 rounded-2xl border border-brand-border bg-brand-card p-5">
        <h3 className="text-[0.95rem] font-semibold text-brand-text">Inspector Remarks</h3>
        <p className="mt-2 text-[0.88rem] leading-relaxed text-brand-text/75">{inspection.remarks}</p>
      </div>
    </DashboardLayout>
  );
}
