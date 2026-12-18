import { useRef, useState } from "react";
import { Camera, X, Check, Upload, Sparkles } from "lucide-react";

export default function ImageUploadGrid({ slots, images, onChange }) {
  if (slots.length === 1) {
    const label = slots[0];
    const file = images[label];
    return (
      <SinglePhotoUploader
        label={label}
        file={file}
        onSelect={(f) => onChange(label, f)}
        onClear={() => onChange(label, null)}
      />
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {slots.map((label) => (
        <UploadTile
          key={label}
          label={label}
          file={images[label]}
          onSelect={(f) => onChange(label, f)}
          onClear={() => onChange(label, null)}
        />
      ))}
    </div>
  );
}

function SinglePhotoUploader({ label, file, onSelect, onClear }) {
  const inputRef = useRef(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) {
      onSelect({ file: f, previewUrl: URL.createObjectURL(f) });
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-all ${
          isDragOver
            ? "border-brand-mint bg-brand-mint/10 scale-[1.01]"
            : file
            ? "border-brand-mint bg-brand-mint/[0.04]"
            : "border-brand-border bg-brand-off/40 hover:border-brand-mint/60 hover:bg-brand-off"
        }`}
      >
        {file ? (
          <div className="flex flex-col items-center gap-3">
            <div className="relative h-56 w-56 overflow-hidden rounded-xl border border-brand-border shadow-md">
              <img src={file.previewUrl} alt={label} className="h-full w-full object-cover" />
              <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-brand-mint text-brand-bg shadow">
                <Check size={14} strokeWidth={3} />
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClear();
                }}
                className="absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white transition-opacity hover:bg-black/80"
                aria-label="Remove image"
              >
                <X size={14} />
              </button>
            </div>
            <div className="text-center">
              <p className="text-[0.85rem] font-semibold text-brand-text">Single photo ready</p>
              <p className="text-[0.72rem] text-brand-sub mt-0.5">Click or drag a new image to replace</p>
            </div>
          </div>
        ) : (
          <>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-mint/10 text-brand-mint mb-3">
              <Camera size={26} strokeWidth={1.8} />
            </div>
            <h4 className="text-[0.95rem] font-semibold text-brand-text">
              Select or take 1 photo for scanning
            </h4>
            <p className="mt-1 max-w-sm text-[0.78rem] text-brand-sub">
              Upload a single clear photo of the rail joint or fastener. Only one image is required.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-brand-border bg-white px-4 py-2 text-[0.8rem] font-medium text-brand-text shadow-sm hover:border-brand-mint">
              <Upload size={14} /> Choose Image
            </span>
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onSelect({ file: f, previewUrl: URL.createObjectURL(f) });
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}

function UploadTile({ label, file, onSelect, onClear }) {
  const inputRef = useRef(null);

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={`relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition-colors ${
          file ? "border-brand-mint bg-brand-mint/5" : "border-brand-border bg-brand-off hover:border-brand-mint/50"
        }`}
      >
        {file ? (
          <>
            <img src={file.previewUrl} alt={label} className="h-full w-full object-cover" />
            <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-mint text-brand-bg">
              <Check size={12} strokeWidth={3} />
            </span>
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onClear();
              }}
              className="absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-bg/70 text-white"
              aria-label={`Remove ${label} image`}
            >
              <X size={12} />
            </span>
          </>
        ) : (
          <Camera size={22} className="text-brand-sub" strokeWidth={1.6} />
        )}
      </button>

      <span className="text-[0.78rem] font-medium text-brand-text">{label}</span>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onSelect({ file: f, previewUrl: URL.createObjectURL(f) });
          e.target.value = "";
        }}
      />
    </div>
  );
}
