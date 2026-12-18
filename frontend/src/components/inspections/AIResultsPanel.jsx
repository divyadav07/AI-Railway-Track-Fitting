import { useState } from "react";
import { CheckCircle2, AlertOctagon, Layers, Tag, AlertTriangle, Eye } from "lucide-react";

const rows = [
  { key: "fitting", label: "Detected Track Fitting", always: true },
  { key: "crack", label: "Track Joint / Structural Defect" },
  { key: "missingBolt", label: "Fastener / Dogscrew Displaced" },
];

function isDefectClass(name = "") {
  const lower = String(name).toLowerCase();
  return lower.includes("defective") || lower.includes("missing") || lower.includes("crack") || lower.includes("broken");
}

export default function AIResultsPanel({ result, imageUrl = null }) {
  const [imgSize, setImgSize] = useState(null);

  if (!result) return null;

  const rawPredictions = Array.isArray(result.predictions) ? result.predictions : [];
  const noDetections = rawPredictions.length === 0;

  return (
    <div className="rounded-2xl border border-brand-border bg-brand-card p-5 space-y-5">
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-[0.95rem] font-semibold text-brand-text">AI Defect Detection Summary</h3>
          {result.healthStatus && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-[0.72rem] font-semibold ${
                result.healthStatus === "Critical"
                  ? "bg-red-100 text-red-700"
                  : result.healthStatus === "Warning" || result.healthStatus === "Needs Inspection"
                  ? "bg-amber-100 text-amber-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              Status: {result.healthStatus}
            </span>
          )}
        </div>
        <p className="mt-1 text-[0.78rem] text-brand-sub">
          Analyzed using trained YOLOv8 railway track defect model (5 classes: Good/Defective Joint, Good/Missing Fastener, Missing Dogscrew).
        </p>
      </div>

      {/* Annotated Image with YOLO Bounding Boxes */}
      {imageUrl && (
        <div className="rounded-xl border border-brand-border bg-brand-off/30 p-3">
          <div className="flex items-center justify-between text-[0.78rem] font-semibold text-brand-text mb-2">
            <span className="flex items-center gap-1.5">
              <Eye size={14} className="text-brand-mintDark" />
              AI Visual Bounding Boxes
            </span>
            <span className="text-[0.7rem] font-normal text-brand-sub">
              {rawPredictions.length} detection{rawPredictions.length === 1 ? "" : "s"}
            </span>
          </div>
          <div className="relative mx-auto max-w-md overflow-hidden rounded-lg border border-brand-border bg-black/5">
            <img
              src={imageUrl}
              alt="Scanned railway fitting"
              className="block w-full h-auto"
              onLoad={(e) => {
                if (e.target.naturalWidth && e.target.naturalHeight) {
                  setImgSize({ w: e.target.naturalWidth, h: e.target.naturalHeight });
                }
              }}
            />
            {imgSize && rawPredictions.length > 0 && (
              <svg
                viewBox={`0 0 ${imgSize.w} ${imgSize.h}`}
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                {rawPredictions.map((det, idx) => {
                  if (!Array.isArray(det.box) || det.box.length < 4) return null;
                  const [x1, y1, x2, y2] = det.box;
                  const w = Math.max(2, x2 - x1);
                  const h = Math.max(2, y2 - y1);
                  const isDefect = isDefectClass(det.class_name);
                  const color = isDefect ? "#EF4444" : "#10B981";
                  const confPct = Math.round(
                    Number(det.confidence) > 1 ? Number(det.confidence) : Number(det.confidence) * 100
                  );
                  const labelText = `${det.class_name} ${confPct}%`;
                  const labelY = y1 > 24 ? y1 - 22 : y1 + 2;
                  const strokeWidth = Math.max(2, Math.round(imgSize.w / 220));
                  const fontSize = Math.max(12, Math.round(imgSize.w / 42));

                  return (
                    <g key={idx}>
                      <rect
                        x={x1}
                        y={y1}
                        width={w}
                        height={h}
                        fill="none"
                        stroke={color}
                        strokeWidth={strokeWidth}
                        rx="3"
                      />
                      <rect
                        x={x1}
                        y={labelY}
                        width={Math.min(imgSize.w - x1, labelText.length * (fontSize * 0.58) + 12)}
                        height={fontSize + 8}
                        fill={color}
                        rx="3"
                      />
                      <text
                        x={x1 + 5}
                        y={labelY + fontSize + 1}
                        fill="#FFFFFF"
                        fontSize={fontSize}
                        fontWeight="700"
                        fontFamily="sans-serif"
                      >
                        {labelText}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>
        </div>
      )}

      {/* Empty detection warning */}
      {noDetections && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-amber-800">
          <AlertTriangle size={17} className="mt-0.5 shrink-0 text-amber-600" />
          <div className="text-[0.8rem]">
            <strong>Uncertain detection:</strong> No clear railway fastener or rail joint was detected in this image. Please capture a clearer, closer photo centered on the rail clip or fishplate joint.
          </div>
        </div>
      )}

      {/* Model Detection Tags */}
      {rawPredictions.length > 0 && (
        <div className="rounded-xl border border-brand-border bg-brand-off/30 p-3.5">
          <div className="flex items-center gap-1.5 text-[0.78rem] font-semibold text-brand-text mb-2.5">
            <Tag size={13} className="text-brand-mintDark" />
            <span>YOLOv8 Detected Elements ({rawPredictions.length}):</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {rawPredictions.map((d, idx) => {
              const isDefect = isDefectClass(d.class_name);
              const confPct = Math.round(Number(d.confidence) > 1 ? Number(d.confidence) : Number(d.confidence) * 100);

              return (
                <span
                  key={idx}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[0.75rem] font-medium border ${
                    isDefect
                      ? "border-red-200 bg-red-50 text-red-700"
                      : "border-emerald-200 bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {isDefect ? <AlertOctagon size={12} /> : <CheckCircle2 size={12} />}
                  <span>{d.class_name}</span>
                  <span className="opacity-75 font-mono text-[0.7rem]">{confPct}%</span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Primary Category Rows */}
      <div className="space-y-3">
        {rows.map(({ key, label, always }) => {
          const r = result[key];
          if (!r) return null;
          const isDefect = !always && r.detected;
          const pct = Math.max(0, Math.min(100, Number(r.confidence) || 0));

          return (
            <div
              key={key}
              className={`flex items-center justify-between gap-4 rounded-xl border p-3.5 transition-colors ${
                isDefect ? "border-brand-crit/40 bg-brand-critBg" : "border-brand-border/70 bg-white"
              }`}
            >
              <div className="flex items-center gap-3">
                {always ? (
                  <Layers size={17} className="text-brand-info" strokeWidth={1.9} />
                ) : isDefect ? (
                  <AlertOctagon size={17} className="text-brand-crit" strokeWidth={1.9} />
                ) : (
                  <CheckCircle2 size={17} className="text-brand-ok" strokeWidth={1.9} />
                )}
                <div>
                  <div className="text-[0.87rem] font-medium text-brand-text">{label}</div>
                  <div className="text-[0.75rem] text-brand-sub">
                    {always ? r.label : isDefect ? "Defect Identified" : "Normal / No Defect"}
                  </div>
                </div>
              </div>

              <div className="w-28 shrink-0 text-right">
                <div className="text-[0.8rem] font-medium text-brand-text">{pct}%</div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-brand-off">
                  <div
                    className={`h-full rounded-full ${
                      isDefect ? "bg-brand-crit" : always ? "bg-brand-info" : "bg-brand-ok"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
