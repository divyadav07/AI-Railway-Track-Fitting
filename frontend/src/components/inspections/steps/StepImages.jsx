import ImageUploadGrid from "../ImageUploadGrid.jsx";
import { imageSlotLabels } from "../../../data/inspectionsData.js";

export default function StepImages({ images, onChange }) {
  const uploadedCount = Object.values(images).filter(Boolean).length;

  return (
    <div className="rounded-2xl border border-brand-border bg-brand-card p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-[0.95rem] font-semibold text-brand-text">Upload inspection image</h3>
        <span className="text-[0.78rem] text-brand-mintDark font-medium">
          {uploadedCount ? "✓ 1 / 1 photo uploaded" : "0 / 1 photo uploaded"}
        </span>
      </div>
      <p className="mt-1 text-[0.82rem] text-brand-sub">
        Only 1 photo of the track fitting or joint is required for AI defect scanning.
      </p>

      <div className="mt-5">
        <ImageUploadGrid slots={imageSlotLabels} images={images} onChange={onChange} />
      </div>
    </div>
  );
}
