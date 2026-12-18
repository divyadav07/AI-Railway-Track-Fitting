import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  X,
  Camera,
  Upload,
  ScanLine,
  Check,
  ArrowRight,
  RefreshCw,
  Sparkles,
  MapPin,
  CheckCircle2,
} from "lucide-react";
import { getAssets } from "../../api/assets.js";
import { mapAssetFromApi } from "../../utils/assetMapper.js";
import { fetchAssetMaintenanceHistory } from "../../utils/maintenanceHelper.js";
import { useAuth } from "../../context/AuthContext.jsx";

export default function ScannerModal({ open, onClose, defaultAsset = null }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const userRole = (user?.Role || "inspector").toLowerCase();
  const inspectionRoute = `/dashboard/${userRole === "admin" ? "admin" : "inspector"}/inspections/new`;
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);

  const [mode, setMode] = useState("upload"); // "upload" | "camera"
  const [assets, setAssets] = useState([]);
  const [selectedAsset, setSelectedAsset] = useState(defaultAsset);
  const [photo, setPhoto] = useState(null); // { file, previewUrl, name }
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [scanning, setScanning] = useState(false);
  const [assetSearch, setAssetSearch] = useState("");
  const [maintenanceRecords, setMaintenanceRecords] = useState([]);

  // Reset modal state each time it opens and load assets if needed
  useEffect(() => {
    if (open) {
      setScanning(false);
      setPhoto(null);
      setMode("upload");
      setCameraError("");
      setAssetSearch("");
      if (defaultAsset) setSelectedAsset(defaultAsset);

      getAssets()
        .then((res) => {
          const list = (res?.data || []).map(mapAssetFromApi);
          setAssets(list);
          if (!defaultAsset && !selectedAsset) {
            setSelectedAsset(
              list.length > 0
                ? list[0]
                : {
                    id: "1",
                    type: "Rail Clip",
                    location: "Track 1 - Section A",
                    health: 92,
                    status: "Healthy",
                  }
            );
          }
        })
        .catch(() => {
          if (!defaultAsset && !selectedAsset) {
            setSelectedAsset({
              id: "1",
              type: "Rail Clip",
              location: "Track 1 - Section A",
              health: 92,
              status: "Healthy",
            });
          }
        });
    }
  }, [open, defaultAsset]);

  // Load maintenance info when asset changes
  useEffect(() => {
    if (selectedAsset?.id) {
      fetchAssetMaintenanceHistory(selectedAsset.id)
        .then((m) => setMaintenanceRecords(m))
        .catch(() => setMaintenanceRecords([]));
    }
  }, [selectedAsset?.id]);

  // Camera stream handling
  useEffect(() => {
    let stream = null;
    if (open && mode === "camera") {
      setCameraError("");
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices
          .getUserMedia({ video: { facingMode: "environment" } })
          .then((s) => {
            stream = s;
            if (videoRef.current) {
              videoRef.current.srcObject = s;
              videoRef.current.play();
              setCameraActive(true);
            }
          })
          .catch(() => {
            setCameraError("Camera stream not available. You can use image upload instead.");
            setCameraActive(false);
          });
      } else {
        setCameraError("Camera API not supported in this browser. Use photo upload.");
      }
    } else {
      setCameraActive(false);
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [open, mode]);

  if (!open) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhoto({
        file,
        previewUrl: URL.createObjectURL(file),
        name: file.name,
      });
    }
    e.target.value = "";
  };

  const handleCaptureCamera = () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], `scan_${Date.now()}.jpg`, { type: "image/jpeg" });
          setPhoto({
            file,
            previewUrl: URL.createObjectURL(file),
            name: file.name,
          });
          setMode("upload");
        }
      }, "image/jpeg");
    }
  };

  const handleStartScan = () => {
    if (!photo) return;
    setScanning(true);

    const assetToUse =
      selectedAsset ||
      assets[0] || {
        id: "1",
        type: "Rail Clip",
        location: "Track 1 - Section A",
        health: 92,
        status: "Healthy",
        trackNumber: "TR-001",
        installedOn: "Standard Installation",
      };

    navigate(inspectionRoute, {
      state: {
        asset: assetToUse,
        initialImages: { "Fitting Photo": photo },
        autoAdvance: true,
      },
    });
    onClose();
  };

  const filteredAssets = assets.filter((a) => {
    const q = assetSearch.toLowerCase();
    return !q || a.id.toLowerCase().includes(q) || a.location.toLowerCase().includes(q) || a.type.toLowerCase().includes(q);
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div
        className="absolute inset-0 bg-brand-bg/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-2xl rounded-2xl border border-brand-border bg-brand-card shadow-2xl flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-brand-border px-6 py-4 bg-brand-card">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-mint/15 text-brand-mint">
              <ScanLine size={20} strokeWidth={2} />
            </span>
            <div>
              <h3 className="text-[1.1rem] font-semibold text-brand-text">Track Fitting Scanner</h3>
              <p className="text-[0.78rem] text-brand-sub">
                Upload 1 photo to start real-time AI defect detection
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-brand-sub transition-colors hover:bg-brand-off hover:text-brand-text"
          >
            <X size={18} />
          </button>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex border-b border-brand-border bg-brand-off/30 px-6">
          <button
            type="button"
            onClick={() => setMode("upload")}
            className={`flex items-center gap-2 border-b-2 py-3 px-4 text-[0.85rem] font-medium transition-colors ${
              mode === "upload"
                ? "border-brand-mint text-brand-text"
                : "border-transparent text-brand-sub hover:text-brand-text"
            }`}
          >
            <Upload size={15} />
            Photo Upload (Single Image)
          </button>
          <button
            type="button"
            onClick={() => setMode("camera")}
            className={`flex items-center gap-2 border-b-2 py-3 px-4 text-[0.85rem] font-medium transition-colors ${
              mode === "camera"
                ? "border-brand-mint text-brand-text"
                : "border-transparent text-brand-sub hover:text-brand-text"
            }`}
          >
            <Camera size={15} />
            Live Scanner Viewfinder
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Target Asset Selection */}
          <div className="rounded-xl border border-brand-border bg-brand-card p-4">
            <div className="flex items-center justify-between mb-2">
              <label className="text-[0.82rem] font-semibold text-brand-text">Target Asset / Fitting</label>
              {selectedAsset && (
                <span className="text-[0.75rem] text-brand-sub">
                  Status: <strong className="text-brand-text">{selectedAsset.status}</strong> · Health: {selectedAsset.health}%
                </span>
              )}
            </div>

            {selectedAsset ? (
              <div className="flex items-center justify-between rounded-lg border border-brand-mint/40 bg-brand-mint/[0.04] p-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-mint text-brand-bg font-bold text-[0.75rem]">
                    <Check size={14} strokeWidth={3} />
                  </span>
                  <div>
                    <div className="text-[0.85rem] font-semibold text-brand-text">
                      {selectedAsset.type} · Asset #{selectedAsset.id}
                    </div>
                    <div className="flex items-center gap-1 text-[0.72rem] text-brand-sub">
                      <MapPin size={11} /> {selectedAsset.location} · {selectedAsset.trackNumber || "Track 1"}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedAsset(null)}
                  className="text-[0.78rem] text-brand-info font-medium hover:underline"
                >
                  Change
                </button>
              </div>
            ) : (
              <div>
                <input
                  type="text"
                  value={assetSearch}
                  onChange={(e) => setAssetSearch(e.target.value)}
                  placeholder="Search and select fitting ID or location…"
                  className="w-full rounded-lg border border-brand-border px-3.5 py-2 text-[0.82rem] outline-none focus:border-brand-mint"
                />
                <div className="mt-2 max-h-36 overflow-y-auto space-y-1.5 pr-1">
                  {filteredAssets.slice(0, 5).map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setSelectedAsset(a)}
                      className="flex w-full items-center justify-between rounded-lg border border-brand-border/70 p-2 text-left text-[0.8rem] hover:border-brand-mint hover:bg-brand-off"
                    >
                      <span>{a.type} · #{a.id}</span>
                      <span className="text-[0.72rem] text-brand-sub">{a.location}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Scanner / Upload Area */}
          {mode === "upload" ? (
            <div className="space-y-3">
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-all ${
                  photo
                    ? "border-brand-mint bg-brand-mint/[0.04]"
                    : "border-brand-border bg-brand-off/40 hover:border-brand-mint/60 hover:bg-brand-off"
                }`}
              >
                {photo ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="relative h-44 w-44 overflow-hidden rounded-xl border border-brand-border shadow-md">
                      <img src={photo.previewUrl} alt="Inspection" className="h-full w-full object-cover" />
                      <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-brand-mint text-brand-bg shadow">
                        <Check size={14} strokeWidth={3} />
                      </span>
                    </div>
                    <div>
                      <p className="text-[0.85rem] font-semibold text-brand-text">{photo.name}</p>
                      <p className="text-[0.75rem] text-brand-mintDark font-medium mt-0.5">
                        ✓ 1 photo ready — Ready to start AI scan!
                      </p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          fileInputRef.current?.click();
                        }}
                        className="mt-2 inline-flex items-center gap-1 text-[0.75rem] text-brand-sub hover:text-brand-text underline"
                      >
                        <RefreshCw size={11} /> Replace photo
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-mint/10 text-brand-mint transition-transform group-hover:scale-105">
                      <Camera size={26} strokeWidth={1.8} />
                    </div>
                    <h4 className="mt-3 text-[0.95rem] font-semibold text-brand-text">
                      Upload 1 photo to start scan
                    </h4>
                    <p className="mt-1 max-w-sm text-[0.78rem] text-brand-sub">
                      Drag & drop your fitting image here, or browse files. Only 1 clear photo is needed to run defect analysis.
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-brand-border bg-white px-3.5 py-1.5 text-[0.78rem] font-medium text-brand-text shadow-sm transition-colors group-hover:border-brand-mint">
                      <Upload size={13} /> Select Photo
                    </span>
                  </>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>

              <div className="flex items-center gap-2 rounded-lg bg-brand-mint/10 px-3.5 py-2 text-[0.78rem] text-brand-mintDark font-medium">
                <CheckCircle2 size={14} />
                <span>Single Image Mode enabled: Exactly 1 photo is sufficient to trigger full AI inspection.</span>
              </div>
            </div>
          ) : (
            /* Live Camera Viewfinder */
            <div className="space-y-3">
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border-2 border-brand-border bg-black flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`h-full w-full object-cover ${cameraActive ? "block" : "hidden"}`}
                />

                {/* Animated scan overlay */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="relative h-44 w-44 rounded-xl border-2 border-brand-mint/70">
                    <div className="absolute -top-1 -left-1 h-4 w-4 border-t-2 border-l-2 border-brand-mint" />
                    <div className="absolute -top-1 -right-1 h-4 w-4 border-t-2 border-r-2 border-brand-mint" />
                    <div className="absolute -bottom-1 -left-1 h-4 w-4 border-b-2 border-l-2 border-brand-mint" />
                    <div className="absolute -bottom-1 -right-1 h-4 w-4 border-b-2 border-r-2 border-brand-mint" />
                    <div className="h-0.5 w-full bg-brand-mint/80 shadow-[0_0_8px_#2ee6a6] animate-pulse" />
                  </div>
                </div>

                {!cameraActive && (
                  <div className="p-4 text-center text-white/80">
                    <Camera size={32} className="mx-auto mb-2 opacity-60" />
                    <p className="text-[0.82rem]">{cameraError || "Initializing camera stream…"}</p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-3 rounded-lg bg-brand-mint px-3.5 py-1.5 text-[0.78rem] font-medium text-brand-bg"
                    >
                      Use Photo Upload Instead
                    </button>
                  </div>
                )}
              </div>

              {cameraActive && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={handleCaptureCamera}
                    className="flex items-center gap-2 rounded-full bg-brand-mint px-6 py-2.5 text-[0.88rem] font-semibold text-brand-bg shadow-lg transition-transform hover:scale-105 active:scale-95"
                  >
                    <Camera size={16} /> Capture Single Photo
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-brand-border bg-brand-off/20 px-6 py-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              navigate(inspectionRoute, {
                state: { asset: selectedAsset },
              });
            }}
            className="text-[0.82rem] font-medium text-brand-sub transition-colors hover:text-brand-text underline"
          >
            Open Full Wizard
          </button>

          <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2.5">
            {!photo && (
              <span className="text-[0.75rem] text-amber-500 font-medium">
                Upload 1 photo to enable Start Scan
              </span>
            )}
            {photo && (
              <span className="text-[0.75rem] text-brand-mintDark font-semibold flex items-center gap-1">
                <CheckCircle2 size={13} /> 1 Photo ready
              </span>
            )}

            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="btn-outline text-[0.85rem] py-2 px-4">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStartScan}
                disabled={!photo || scanning}
                className="btn-primary text-[0.85rem] py-2 px-5 disabled:opacity-40 disabled:pointer-events-none shadow-md"
              >
                <Sparkles size={15} />
                {scanning ? "Scanning…" : "Start Scan (1 Photo)"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
