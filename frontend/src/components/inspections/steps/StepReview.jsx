import { MapPin } from "lucide-react";
import AIResultsPanel from "../AIResultsPanel.jsx";
import { healthColor } from "../../dashboard/StatusPill.jsx";
import { imageSlotLabels } from "../../../data/inspectionsData.js";

export default function StepReview({ asset, images, result, remarks, onRemarksChange }) {
  const photo = images["Fitting Photo"] || Object.values(images).find(Boolean);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-brand-border bg-brand-card p-5">
        <h3 className="text-[0.95rem] font-semibold text-brand-text">Summary</h3>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[0.95rem] font-medium text-brand-text">
              {asset?.type || "Track Fitting"} · {asset?.id ? `#${asset.id}` : "Asset"}
            </div>
            <div className="mt-0.5 flex items-center gap-1 text-[0.8rem] text-brand-sub">
              <MapPin size={12} /> {asset?.location || "Railway Track"}
            </div>
          </div>
          <div className={`rounded-xl border border-current/20 bg-current/5 px-4 py-2 text-center ${healthColor(result?.healthScore || 90)}`}>
            <div className="text-[1.2rem] font-semibold leading-none">{result?.healthScore ?? 92}%</div>
            <div className="mt-0.5 text-[0.65rem] opacity-80">Health score</div>
          </div>
        </div>

        {/* Single Inspection Photo Preview */}
        <div className="mt-5 flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-brand-border bg-brand-off/30 p-3.5">
          <div className="h-32 w-32 shrink-0 overflow-hidden rounded-lg border border-brand-border bg-brand-off">
            {photo?.previewUrl ? (
              <img src={photo.previewUrl} alt="Fitting" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[0.75rem] text-brand-sub">
                No image
              </div>
            )}
          </div>
          <div>
            <div className="text-[0.85rem] font-semibold text-brand-text">Scanned Photo Evidence</div>
            <p className="mt-0.5 text-[0.78rem] text-brand-sub">
              1 photo scanned through YOLOv8 track defect detection.
            </p>
            <div className="mt-2 inline-flex items-center gap-1 text-[0.72rem] text-brand-mintDark font-medium">
              ✓ Single Photo Captured
            </div>
          </div>
        </div>
      </div>

      <AIResultsPanel result={result} imageUrl={photo?.previewUrl || result?.imageUrl} />

      <div className="rounded-2xl border border-brand-border bg-brand-card p-5">
        <label htmlFor="remarks" className="field-label">Inspector remarks</label>
        <textarea
          id="remarks"
          rows={4}
          value={remarks}
          onChange={(e) => onRemarksChange(e.target.value)}
          placeholder="Add any observations or notes from the track inspection…"
          className="field-input resize-none"
        />
      </div>
    </div>
  );
}
