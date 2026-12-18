import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { X, ScanLine, ExternalLink, MapPin, Calendar, QrCode, Wrench, ShieldCheck } from "lucide-react";
import StatusPill, { healthColor } from "../dashboard/StatusPill.jsx";
import AssetHealthBar from "./AssetHealthBar.jsx";
import MaintenanceHistoryTable from "./MaintenanceHistoryTable.jsx";
import { fetchAssetMaintenanceHistory } from "../../utils/maintenanceHelper.js";

export default function AssetDetailsModal({ asset, open, onClose, role = "inspector", onStartScan }) {
  const navigate = useNavigate();
  const [maintenanceRecords, setMaintenanceRecords] = useState([]);
  const [loadingMaintenance, setLoadingMaintenance] = useState(false);
  const [activeTab, setActiveTab] = useState("info"); // "info" | "maintenance"

  useEffect(() => {
    if (open && asset?.id) {
      setLoadingMaintenance(true);
      fetchAssetMaintenanceHistory(asset.id)
        .then((records) => setMaintenanceRecords(records))
        .catch(() => setMaintenanceRecords([]))
        .finally(() => setLoadingMaintenance(false));
    }
  }, [open, asset?.id]);

  if (!open || !asset) return null;

  const handleStartInspection = () => {
    onClose();
    if (onStartScan) {
      onStartScan(asset);
    } else {
      navigate(`/dashboard/${role}/inspections/new`, { state: { asset } });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div
        className="absolute inset-0 bg-brand-bg/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-2xl rounded-2xl border border-brand-border bg-brand-card shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-brand-border p-5 pb-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-[1.25rem] font-semibold text-brand-text">Asset {asset.id}</h2>
              <StatusPill status={asset.status} />
            </div>
            <div className="mt-1 flex items-center gap-2 text-[0.82rem] text-brand-sub">
              <span>{asset.type}</span>
              <span>·</span>
              <span className="flex items-center gap-1">
                <MapPin size={13} /> {asset.location}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-brand-sub transition-colors hover:bg-brand-off hover:text-brand-text"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-brand-border px-5 bg-brand-off/30">
          <button
            type="button"
            onClick={() => setActiveTab("info")}
            className={`border-b-2 py-3 px-4 text-[0.85rem] font-medium transition-colors ${
              activeTab === "info"
                ? "border-brand-mint text-brand-text"
                : "border-transparent text-brand-sub hover:text-brand-text"
            }`}
          >
            Asset Information
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("maintenance")}
            className={`flex items-center gap-2 border-b-2 py-3 px-4 text-[0.85rem] font-medium transition-colors ${
              activeTab === "maintenance"
                ? "border-brand-mint text-brand-text"
                : "border-transparent text-brand-sub hover:text-brand-text"
            }`}
          >
            Maintenance History
            {maintenanceRecords.length > 0 && (
              <span className="rounded-full bg-brand-mint/20 px-2 py-0.5 text-[0.72rem] font-semibold text-brand-mintDark">
                {maintenanceRecords.length}
              </span>
            )}
          </button>
        </div>

        {/* Content body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {activeTab === "info" && (
            <div className="space-y-5">
              {/* Health overview card */}
              <div className="flex items-center justify-between rounded-xl border border-brand-border bg-brand-card p-4">
                <div>
                  <span className="text-[0.75rem] font-medium uppercase tracking-wider text-brand-sub">
                    Fitting Health
                  </span>
                  <div className={`mt-1 text-[1.8rem] font-semibold leading-none ${healthColor(asset.health)}`}>
                    {asset.health}%
                  </div>
                </div>
                <div className="w-1/2">
                  <AssetHealthBar value={asset.health} />
                </div>
              </div>

              {/* Asset Information Grid */}
              <div className="rounded-xl border border-brand-border bg-brand-card p-4">
                <h4 className="text-[0.88rem] font-semibold text-brand-text mb-3">Asset Information</h4>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[0.82rem] sm:grid-cols-3">
                  <div>
                    <dt className="text-[0.72rem] text-brand-sub">Fitting Type</dt>
                    <dd className="mt-0.5 font-medium text-brand-text">{asset.type}</dd>
                  </div>
                  <div>
                    <dt className="text-[0.72rem] text-brand-sub">Track Number</dt>
                    <dd className="mt-0.5 font-medium text-brand-text">{asset.trackNumber || "Track 1 - Main"}</dd>
                  </div>
                  <div>
                    <dt className="text-[0.72rem] text-brand-sub">Location</dt>
                    <dd className="mt-0.5 font-medium text-brand-text">{asset.location}</dd>
                  </div>
                  <div>
                    <dt className="text-[0.72rem] text-brand-sub">QR Code</dt>
                    <dd className="mt-0.5 font-medium text-brand-text font-mono text-[0.78rem]">
                      {asset.qrCode || `QR-${asset.id}`}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[0.72rem] text-brand-sub">Installation Date</dt>
                    <dd className="mt-0.5 font-medium text-brand-text">{asset.installedOn || "Standard Installation"}</dd>
                  </div>
                  <div>
                    <dt className="text-[0.72rem] text-brand-sub">Current Status</dt>
                    <dd className="mt-0.5">
                      <StatusPill status={asset.status} />
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Quick Maintenance Preview */}
              <div className="rounded-xl border border-brand-border bg-brand-card p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-[0.88rem] font-semibold text-brand-text">Maintenance Summary</h4>
                  <button
                    type="button"
                    onClick={() => setActiveTab("maintenance")}
                    className="text-[0.78rem] text-brand-info hover:underline"
                  >
                    View Full History
                  </button>
                </div>
                {maintenanceRecords.length > 0 ? (
                  <p className="text-[0.82rem] text-brand-sub">
                    Latest action: <strong className="text-brand-text">{maintenanceRecords[0].recommendation || "Inspection completed"}</strong> (Priority: {maintenanceRecords[0].priority || "Medium"})
                  </p>
                ) : (
                  <p className="text-[0.82rem] text-brand-sub">
                    No active maintenance alerts for this fitting. All systems operating normally.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === "maintenance" && (
            <div>
              <div className="mb-3">
                <h4 className="text-[0.95rem] font-semibold text-brand-text">Maintenance History</h4>
                <p className="text-[0.8rem] text-brand-sub">
                  Historical maintenance recommendations, service logs, and defect resolutions for fitting {asset.id}.
                </p>
              </div>
              <MaintenanceHistoryTable records={maintenanceRecords} loading={loadingMaintenance} />
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brand-border bg-brand-off/20 p-4">
          <Link
            to={`/dashboard/${role}/assets/${asset.id}`}
            className="flex items-center gap-1.5 text-[0.82rem] font-medium text-brand-sub transition-colors hover:text-brand-text"
          >
            <ExternalLink size={14} />
            Open Full Detail Page
          </Link>

          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="btn-outline text-[0.85rem] py-2 px-3.5">
              Close
            </button>
            <button
              type="button"
              onClick={handleStartInspection}
              className="btn-primary text-[0.85rem] py-2 px-4"
            >
              <ScanLine size={15} />
              Start Scan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
