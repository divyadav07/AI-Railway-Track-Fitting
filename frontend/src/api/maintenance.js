// Matches backend/routes/maintenance.route.js (requires auth)
import { apiGet, apiPost } from "./client.js";

export const getMaintenance = () => apiGet("/maintenance");
export const createMaintenanceRecommendation = (inspectionId) =>
  apiPost(`/maintenance/${inspectionId}`);

export const updateMaintenanceStatus = async (id, status) => {
  const token = localStorage.getItem("tracksentry_token");
  const res = await fetch(`/api/maintenance/${id}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ status }),
  });
  return res.json();
};
