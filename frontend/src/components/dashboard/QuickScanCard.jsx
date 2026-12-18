import { useState } from "react";
import { ScanLine, ArrowRight, Camera } from "lucide-react";
import ScannerModal from "../scanner/ScannerModal.jsx";

export default function QuickScanCard() {
  const [scannerOpen, setScannerOpen] = useState(false);

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl bg-brand-bg p-6 sm:p-7">
        <div className="relative flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-mint/15">
              <ScanLine size={22} className="text-brand-mint" strokeWidth={1.8} />
            </span>
            <div>
              <h3 className="text-[1.05rem] font-semibold text-white">Scan a fitting</h3>
              <p className="mt-0.5 text-[0.85rem] text-white/50">
                Upload 1 photo to start real-time AI scanning and defect detection.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="flex shrink-0 items-center gap-2 rounded-lg bg-brand-mint px-5 py-2.5 text-[0.88rem] font-medium text-brand-bg transition-all hover:bg-brand-mint/90 hover:shadow-lg active:scale-95"
          >
            <Camera size={16} />
            Start Scan
            <ArrowRight size={15} />
          </button>
        </div>
      </div>

      <ScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} />
    </>
  );
}
