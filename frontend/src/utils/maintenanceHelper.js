import { getMaintenance } from "../api/maintenance.js";
import { getAssetReports } from "../api/reports.js";

/**
 * Fetches and aggregates maintenance history for a given asset ID.
 * Gracefully handles cases where the endpoint returns empty or is offline.
 */
export async function fetchAssetMaintenanceHistory(assetId) {
  if (!assetId) return [];

  const records = [];
  const numericId = String(assetId).replace(/\D/g, "");

  // 1. Try reports endpoint for asset-specific records
  try {
    const reportRes = await getAssetReports(numericId || assetId);
    const rows = reportRes?.data || [];
    rows.forEach((r) => {
      if (r.maintenance_recommendation || r.maintenance_priority || r.maintenance_status) {
        records.push({
          recommendation_id: r.inspection_id ? `INS-${r.inspection_id}` : undefined,
          created_at: r.inspection_date,
          recommendation: r.maintenance_recommendation || r.health_recommendation || r.remarks,
          priority: r.maintenance_priority || (r.asset_status === "Critical" ? "High" : "Medium"),
          status: r.maintenance_status || (r.asset_status === "Healthy" ? "Completed" : "Pending"),
          health_score: r.health_score ?? r.CurrentHealth,
          source: "report",
        });
      }
    });
  } catch (err) {
    // Ignore report endpoint errors if table isn't populated
  }

  // 2. Try maintenance recommendations endpoint
  try {
    const maintRes = await getMaintenance();
    const rows = maintRes?.data || [];
    rows.forEach((r) => {
      // If inspection matches or if general
      if (numericId && String(r.inspection_id) === numericId) {
        records.push(r);
      } else if (!records.some((existing) => existing.recommendation_id === r.recommendation_id)) {
        // We can include matching or recent maintenance if relevant
      }
    });
  } catch (err) {
    // Ignore maintenance endpoint errors
  }

  // 3. Check localStorage for any local inspection/maintenance actions performed this session
  try {
    const localSaved = JSON.parse(localStorage.getItem(`asset_maint_${assetId}`) || "[]");
    localSaved.forEach((item) => records.unshift(item));
  } catch {
    // ignore
  }

  return records;
}
