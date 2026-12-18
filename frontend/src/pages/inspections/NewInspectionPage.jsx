import { useState, useEffect, useRef } from "react";
import { useLocation, Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout.jsx";
import StepIndicator from "../../components/inspections/StepIndicator.jsx";
import StepAsset from "../../components/inspections/steps/StepAsset.jsx";
import StepImages from "../../components/inspections/steps/StepImages.jsx";
import StepAnalysis from "../../components/inspections/steps/StepAnalysis.jsx";
import StepReview from "../../components/inspections/steps/StepReview.jsx";
import StepSuccess from "../../components/inspections/steps/StepSuccess.jsx";
import { addInspection } from "../../data/inspectionsData.js";
import { createInspection, uploadInspectionImage, analyzeInspectionImage } from "../../api/inspections.js";
import { useAuth } from "../../context/AuthContext.jsx";

const STEPS = ["Asset", "Photo", "AI Analysis", "Review", "Submit"];

async function resolveUploadFile(photoObj) {
  if (!photoObj) return null;
  if (photoObj.file) return photoObj.file;
  if (photoObj.previewUrl) {
    const blobRes = await fetch(photoObj.previewUrl);
    return await blobRes.blob();
  }
  return null;
}

export default function NewInspectionPage({ role: propRole }) {
  const location = useLocation();
  const { user } = useAuth();
  const currentRole = propRole || (user?.Role || "inspector").toLowerCase();

  const preselectedAsset = location.state?.asset ?? null;
  const initialImages = location.state?.initialImages ?? {};
  const hasPassedPhoto = Boolean(Object.values(initialImages).find(Boolean));

  // If a photo was supplied via Start Scan, start directly on AI Analysis; if an asset was selected, start directly on Photo upload
  const [stepIndex, setStepIndex] = useState(hasPassedPhoto ? 2 : (preselectedAsset ? 1 : 0));
  const [asset, setAsset] = useState(preselectedAsset);
  const [images, setImages] = useState(initialImages);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [submitted, setSubmitted] = useState(null);

  const activeScanRef = useRef(0);

  // Exactly ONE photo required for scanning
  const singlePhoto = images["Fitting Photo"] || Object.values(images).find(Boolean) || null;
  const allImagesUploaded = Boolean(singlePhoto);

  const canProceed = [
    Boolean(asset), // step 0: Asset
    allImagesUploaded, // step 1: Photo (Single Image)
    Boolean(result) && !analysisLoading, // step 2: AI Analysis
    true, // step 3: Review
  ][stepIndex];

  const handleImageChange = (label, value) => {
    setImages({ "Fitting Photo": value });
    setResult(null); // Reset prior analysis on image change
    setAnalysisError("");
  };

  const runAnalysisFor = async (targetImages, targetAsset) => {
    const scanId = ++activeScanRef.current;
    const photoObj = targetImages["Fitting Photo"] || Object.values(targetImages).find(Boolean) || null;

    setAnalysisLoading(true);
    setAnalysisError("");

    try {
      const fileToUpload = await resolveUploadFile(photoObj);
      if (!fileToUpload) {
        throw new Error("No inspection image selected. Please go back and upload 1 photo.");
      }

      const formData = new FormData();
      formData.append("image", fileToUpload, photoObj?.name || "scan.jpg");
      if (targetAsset?.id) formData.append("asset_id", String(targetAsset.id));
      if (targetAsset?.type) formData.append("fitting_type", targetAsset.type);

      const res = await analyzeInspectionImage(formData);
      if (scanId !== activeScanRef.current) return;

      if (res?.data?.aiResult) {
        const aiRes = {
          ...res.data.aiResult,
          predictions: res.data.predictions || res.data.aiResult.predictions || [],
          healthStatus: res.data.health_status || res.data.aiResult.healthStatus || "Healthy",
          healthScore: res.data.health_score ?? res.data.aiResult.healthScore ?? 92,
          imageUrl: res.data.image_url || photoObj?.previewUrl || null,
          maintenance: res.data.maintenance || null,
        };
        setResult(aiRes);
        setAnalysisError("");
      } else {
        throw new Error("AI analysis endpoint returned an empty response.");
      }
    } catch (err) {
      if (scanId !== activeScanRef.current) return;
      console.error("AI analysis failed:", err);
      setResult(null);
      setAnalysisError(err.message || "Failed to analyze photo. Ensure backend server is running and try again.");
    } finally {
      if (scanId === activeScanRef.current) {
        setAnalysisLoading(false);
      }
    }
  };

  const handleRunAnalysis = () => {
    runAnalysisFor(images, asset);
  };

  // Sync state when navigating via Start Scan (including re-scans from the same route)
  useEffect(() => {
    const nextAsset = location.state?.asset ?? null;
    const nextImages = location.state?.initialImages ?? {};
    const hasNextPhoto = Boolean(Object.values(nextImages).find(Boolean));

    setAsset(nextAsset);
    setImages(nextImages);
    setResult(null);
    setAnalysisError("");
    setSubmitError("");
    setRemarks("");
    setSubmitted(null);
    setStepIndex(hasNextPhoto ? 2 : (nextAsset ? 1 : 0));

    if (location.state?.autoAdvance && hasNextPhoto) {
      runAnalysisFor(nextImages, nextAsset);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmitError("");
    let record = addInspection({ asset, aiResult: result, remarks, inspector: user?.Name });

    try {
      const cleanAssetId = String(asset?.id || "").replace(/\D/g, "") || "1";
      const createRes = await createInspection({
        asset_id: Number(cleanAssetId),
        remarks: remarks || "Track fitting inspection submitted from scan interface",
      });

      const createdId = createRes?.data?.inspection_id;
      if (createdId) {
        record = { ...record, id: `#${createdId}` };

        const fileToUpload = await resolveUploadFile(singlePhoto);
        if (fileToUpload) {
          const formData = new FormData();
          formData.append("image", fileToUpload, singlePhoto?.name || "scan.jpg");
          formData.append("image_type", "before");
          const uploadRes = await uploadInspectionImage(createdId, formData);
          if (uploadRes?.data?.health_score != null) {
            record = {
              ...record,
              healthScore: uploadRes.data.health_score,
              status: uploadRes.data.health_status || record.status,
            };
          }
        }
      }

      setSubmitted(record);
      setStepIndex(4);
    } catch (apiErr) {
      console.error("Backend inspection submit error:", apiErr);
      setSubmitError(apiErr.message || "Failed to save inspection to server.");
    } finally {
      setSubmitting(false);
    }
  };

  const goNext = () => setStepIndex((i) => Math.min(i + 1, 3));
  const goBack = () => setStepIndex((i) => Math.max(i - 1, 0));

  const listPath = `/dashboard/${currentRole}/inspections`;

  return (
    <DashboardLayout role={currentRole}>
      <Link
        to={listPath}
        className="inline-flex items-center gap-1.5 text-[0.85rem] text-brand-sub transition-colors hover:text-brand-text"
      >
        <ArrowLeft size={15} /> Back to Inspections
      </Link>

      <h1 className="mt-3 text-[1.4rem] font-semibold leading-tight text-brand-text">
        Track Fitting Scan & Inspection
      </h1>
      <p className="mt-1 text-[0.85rem] text-brand-sub">
        Upload 1 photo of the fitting or track joint to detect defects and generate health scores.
      </p>

      <div className="mt-6 rounded-2xl border border-brand-border bg-brand-card p-4 sm:p-5">
        <StepIndicator steps={STEPS} currentIndex={stepIndex} />
      </div>

      <div className="mt-5">
        {stepIndex === 0 && <StepAsset selected={asset} onSelect={setAsset} />}
        {stepIndex === 1 && <StepImages images={images} onChange={handleImageChange} />}
        {stepIndex === 2 && (
          <StepAnalysis
            result={result}
            loading={analysisLoading}
            error={analysisError}
            photoUrl={singlePhoto?.previewUrl || result?.imageUrl}
            onRun={handleRunAnalysis}
          />
        )}
        {stepIndex === 3 && (
          <StepReview asset={asset} images={images} result={result} remarks={remarks} onRemarksChange={setRemarks} />
        )}
        {stepIndex === 4 && submitted && (
          <StepSuccess inspectionId={submitted.id} asset={asset} healthScore={submitted.healthScore} role={currentRole} />
        )}
      </div>

      {submitError && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[0.84rem] text-red-700">
          {submitError}
        </div>
      )}

      {stepIndex < 4 && (
        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={goBack}
            disabled={stepIndex === 0 || submitting}
            className="btn-outline disabled:pointer-events-none disabled:opacity-40"
          >
            <ArrowLeft size={15} /> Back
          </button>

          {stepIndex === 3 ? (
            <button onClick={handleSubmit} disabled={submitting} className="btn-primary disabled:opacity-60">
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Submitting…
                </>
              ) : (
                "Submit Inspection"
              )}
            </button>
          ) : (
            <button
              onClick={goNext}
              disabled={!canProceed}
              className="btn-primary disabled:pointer-events-none disabled:opacity-40"
            >
              Next <ArrowRight size={15} />
            </button>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
