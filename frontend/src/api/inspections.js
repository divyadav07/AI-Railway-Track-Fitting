// Real inspection API client talking to backend /api routes
import { apiGet, apiPost, apiPut, apiUpload, apiDelete } from "./client.js";

export const getInspections = (params) => apiGet("/inspections", params);

export const getInspectionById = (id) => apiGet(`/inspections/${id}`);

export const updateInspection = (id, payload) => apiPut(`/inspections/${id}`, payload);

export const deleteInspection = (id) => apiDelete(`/inspections/${id}`);

export const createInspection = (payload) => apiPost("/createInspection", payload);

export const uploadInspectionImage = (inspectionId, formData) =>
  apiUpload(`/uploadImage/${inspectionId}`, formData);

export const analyzeInspectionImage = (formData) =>
  apiUpload("/analyze-image", formData);
