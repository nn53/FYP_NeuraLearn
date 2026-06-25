// src/services/materialsApi.ts
import api from "../lib/axios";   // your existing axios instance with JWT interceptor
import type {
  PDFMaterial,
  PDFUploadPayload,
  PDFQueryPayload,
  PDFQueryResponse,
} from "../types/materials";

// ── List ──────────────────────────────────────────────────────────────────────
export const listPDFs = (): Promise<PDFMaterial[]> =>
  api.get<PDFMaterial[]>("/materials/").then((r) => r.data);

// ── Upload ────────────────────────────────────────────────────────────────────
export const uploadPDF = (payload: PDFUploadPayload): Promise<PDFMaterial> => {
  const form = new FormData();
  form.append("file", payload.file);
  form.append("title", payload.title);
  if (payload.description) form.append("description", payload.description);

  return api
    .post<PDFMaterial>("/materials/upload/", form, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((r) => r.data);
};

// ── Delete ────────────────────────────────────────────────────────────────────
export const deletePDF = (pdfId: number): Promise<void> =>
  api.delete(`/materials/${pdfId}/`).then(() => undefined);

// ── AI Query ──────────────────────────────────────────────────────────────────
export const queryPDF = (payload: PDFQueryPayload): Promise<PDFQueryResponse> =>
  api.post<PDFQueryResponse>("/materials/query/", payload).then((r) => r.data);

// ── Re-check indexing status (polling) ───────────────────────────────────────
export const getPDF = (pdfId: number): Promise<PDFMaterial> =>
  api.get<PDFMaterial[]>("/materials/").then((r) => {
    const found = r.data.find((p) => p.pdf_id === pdfId);
    if (!found) throw new Error("PDF not found");
    return found;
  });