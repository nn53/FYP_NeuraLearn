// src/services/summaryService.ts
import api from "../lib/axios";
import type {
  SummaryListItem,
  SummaryDetail,
  MaterialFile,
  GenerateFromTopicPayload,
  GenerateFromFilePayload,
  RegeneratePayload,
  RenameSummaryPayload,
  QueryVectorsPayload,
  QueryVectorsResponse,
} from "../types/summary";

export const summaryService = {

  list: async (): Promise<SummaryListItem[]> => {
    const { data } = await api.get<SummaryListItem[]>("/summaries/");
    return data;
  },

  get: async (id: number): Promise<SummaryDetail> => {
    const { data } = await api.get<SummaryDetail>(`/summaries/${id}/`);
    return data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/summaries/${id}/`);
  },

  rename: async (id: number, payload: RenameSummaryPayload): Promise<SummaryDetail> => {
    const { data } = await api.patch<SummaryDetail>(`/summaries/${id}/rename/`, payload);
    return data;
  },

  generateFromTopic: async (payload: GenerateFromTopicPayload): Promise<SummaryDetail> => {
    const { data } = await api.post<SummaryDetail>("/summaries/generate/topic/", payload);
    return data;
  },

  generateFromMaterial: async (materialId: number, extra?: string): Promise<SummaryDetail> => {
    const payload: GenerateFromFilePayload = {
      material_id: materialId,
      extra_instructions: extra,
    };
    const { data } = await api.post<SummaryDetail>("/summaries/generate/file/", payload);
    return data;
  },

  generateFromUpload: async (payload: GenerateFromFilePayload): Promise<SummaryDetail> => {
    const form = new FormData();
    if (payload.upload_file)        form.append("upload_file", payload.upload_file);
    if (payload.title)              form.append("title", payload.title);
    if (payload.extra_instructions) form.append("extra_instructions", payload.extra_instructions);
    const { data } = await api.post<SummaryDetail>(
      "/summaries/generate/file/",
      form,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return data;
  },

  regenerate: async (id: number, payload: RegeneratePayload): Promise<SummaryDetail> => {
    const { data } = await api.post<SummaryDetail>(`/summaries/${id}/regenerate/`, payload);
    return data;
  },

  queryVectors: async (payload: QueryVectorsPayload): Promise<QueryVectorsResponse> => {
    const { data } = await api.post<QueryVectorsResponse>("/summaries/query/", payload);
    return data;
  },

  fetchMaterials: async (): Promise<MaterialFile[]> => {
    const { data } = await api.get<MaterialFile[]>("/materials/");
    return data;
  },
};