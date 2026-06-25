import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import api from '../lib/axios';
import type {
  VideoRecommendation,
  AIRecommendationRequest,
  AIRecommendationResponse,
  SuggestQueriesResponse,
} from '../types/videoRecommendation';

interface VideoRecommendationState {
  adminVideos:       VideoRecommendation[];
  aiVideos:          VideoRecommendation[];
  aiResults:         VideoRecommendation[];
  suggestedQueries:  string[];
  isLoadingAdmin:    boolean;
  isLoadingAI:       boolean;
  isRecommending:    boolean;
  isSuggesting:      boolean;
  error:             string | null;
  fetchStudentVideos:   () => Promise<void>;
  fetchMyAIHistory:     () => Promise<void>;
  getAIRecommendations: (payload: AIRecommendationRequest) => Promise<void>;
  getSuggestedQueries:  (query?: string) => Promise<void>;
  clearAIResults:       () => void;
  clearError:           () => void;
}

export const useVideoRecommendationStore = create<VideoRecommendationState>()(
  devtools(
    (set, get) => ({
      adminVideos:      [],
      aiVideos:         [],
      aiResults:        [],
      suggestedQueries: [],
      isLoadingAdmin:   false,
      isLoadingAI:      false,
      isRecommending:   false,
      isSuggesting:     false,
      error:            null,

      fetchStudentVideos: async () => {
        set({ isLoadingAdmin: true, error: null });
        try {
          const { data } = await api.get<VideoRecommendation[]>(
            '/video_recommendations/student/'
          );
          set({ adminVideos: data, isLoadingAdmin: false });
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'Failed to load videos';
          set({ error: message, isLoadingAdmin: false });
        }
      },

      fetchMyAIHistory: async () => {
        set({ isLoadingAI: true, error: null });
        try {
          const { data } = await api.get<VideoRecommendation[]>(
            '/video_recommendations/my-ai-recommendations/'
          );
          set({ aiVideos: data, isLoadingAI: false });
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'Failed to load AI history';
          set({ error: message, isLoadingAI: false });
        }
      },

      getAIRecommendations: async (payload: AIRecommendationRequest) => {
        set({ isRecommending: true, error: null, aiResults: [] });
        try {
          const { data } = await api.post<AIRecommendationResponse>(
            '/video_recommendations/recommend/', payload
          );
          set({ aiResults: data.recommendations, isRecommending: false });
          get().fetchMyAIHistory();
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'AI recommendation failed';
          set({ error: message, isRecommending: false });
          throw err;
        }
      },

      getSuggestedQueries: async (query = '') => {
        set({ isSuggesting: true });
        try {
          const { data } = await api.post<SuggestQueriesResponse>(
            '/video_recommendations/suggest-queries/', { query }
          );
          set({ suggestedQueries: data.queries, isSuggesting: false });
        } catch {
          set({ isSuggesting: false });
        }
      },

      clearAIResults: () => set({ aiResults: [], suggestedQueries: [] }),
      clearError:     () => set({ error: null }),
    }),
    { name: 'VideoRecommendationStore' },
  ),
);