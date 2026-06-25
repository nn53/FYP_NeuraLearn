export interface VideoRecommendation {
  id:            number;
  title:         string;
  link:          string;
  related_topic: string;
  description:   string;
  thumbnail_url: string;
  channel_name:  string;
  source:        'admin' | 'ai' | 'youtube';
  reason:        string;
  created_at:    string;
}

export interface AIRecommendationRequest {
  query:        string;
  max_results?: number;
}

export interface AIRecommendationResponse {
  query:           string;
  total:           number;
  recommendations: VideoRecommendation[];
}

export interface SuggestQueriesResponse {
  queries: string[];
}