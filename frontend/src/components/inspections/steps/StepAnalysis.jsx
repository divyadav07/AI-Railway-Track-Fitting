import { Sparkles, Loader2, AlertTriangle, RefreshCw } from "lucide-react";
import AIResultsPanel from "../AIResultsPanel.jsx";
import { healthColor } from "../../dashboard/StatusPill.jsx";

export default function StepAnalysis({ result, loading, error, photoUrl, onRun }) {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-brand-border bg-brand-card p-5">
        <div className="flex flex-col items-center gap-4 py-6 text-center sm:flex-row sm:justify-between sm:py-2 sm:text-left">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-info/10">
              <Sparkles size={19} className="text-brand-info" strokeWidth={1.9} />
            </span>
            <div>
              <h3 className="text-[0.95rem] font-semibold text-brand-text">AI defect analysis</h3>
              <p className="text-[0.82rem] text-brand-sub">
                Runs the uploaded track photo through the trained YOLOv8 fastener and rail joint defect detection model.
              </p>
            </div>
          </div>

          <button onClick={onRun} disabled={loading} className="btn-primary shrink-0 disabled:opacity-60">
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Analyzing…
              </>
            ) : result ? (
              <>
                <RefreshCw size={15} /> Re-run analysis
              </>
            ) : (
              "Run AI Analysis"
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
          <div className="flex items-start gap-2.5">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-red-600" />
            <div>
              <div className="text-[0.88rem] font-semibold">AI Analysis Failed</div>
              <div className="text-[0.8rem] text-red-600">{error}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onRun}
            disabled={loading}
            className="shrink-0 rounded-lg border border-red-300 bg-white px-3.5 py-1.5 text-[0.8rem] font-medium text-red-700 hover:bg-red-100"
          >
            Retry Analysis
          </button>
        </div>
      )}

      {result && (
        <>
          <div className="rounded-2xl border border-brand-border bg-brand-card p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-[0.95rem] font-semibold text-brand-text">Predicted fitting health</h3>
              <div className={`mt-2 text-[2rem] font-semibold leading-none ${healthColor(result.healthScore)}`}>
                {result.healthScore}%
              </div>
            </div>
            {result.maintenance?.recommendation && (
              <div className="max-w-xl rounded-xl border border-brand-border/70 bg-brand-off/40 px-4 py-3 text-[0.8rem] text-brand-text/85">
                <span className="font-semibold text-brand-text">Recommended Action: </span>
                {result.maintenance.recommendation}
              </div>
            )}
          </div>
          <AIResultsPanel result={result} imageUrl={photoUrl || result.imageUrl} />
        </>
      )}
    </div>
  );
}
