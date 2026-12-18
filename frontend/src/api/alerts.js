import { apiGet, apiPost, apiPatch } from "./client.js";

export const getAlerts = () => apiGet("/alerts");

export const createAlert = (inspectionId, payload) =>
  apiPost(`/alerts/${inspectionId}`, payload);

export const updateAlertStatus = (alertId, status) =>
  apiPatch(`/alerts/${alertId}`, { status });
