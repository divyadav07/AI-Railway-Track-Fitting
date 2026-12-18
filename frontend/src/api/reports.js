// Matches backend/routes/report.route.js (requires auth)
import { apiGet, getStoredToken } from "./client.js";

export const getReports = (params) => apiGet("/reports", params);
export const getAssetReports = (assetId) => apiGet("/reports", { asset_id: assetId });

export async function downloadInspectionReportPdf(inspectionId) {
  const token = getStoredToken();
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const cleanId = String(inspectionId || "").replace(/\D/g, "");
  const response = await fetch(`/api/reports/${cleanId}/pdf`, {
    headers,
  });

  if (!response.ok) {
    throw new Error(`Failed to download report PDF (Status: ${response.status})`);
  }

  const blob = await response.blob();
  const downloadUrl = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = downloadUrl;
  anchor.download = `RailSentry-Inspection-${cleanId}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(downloadUrl);
}
