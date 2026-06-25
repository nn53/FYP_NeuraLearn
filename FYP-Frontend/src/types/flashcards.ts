// src/types/flashcards.ts

export type FlashcardSource = 'topic' | 'pdf' | 'hybrid';

export interface Flashcard {
  id:         number;
  question:   string;
  answer:     string;
  order:      number;
  is_learned: boolean;
  created_at: string;
  updated_at: string;
}

export interface FlashcardDeckListItem {
  id:                number;
  title:             string;
  topic:             string;
  source:            FlashcardSource;
  card_count:        number;
  card_count_actual: number;
  created_at:        string;
}

export interface FlashcardDeck extends FlashcardDeckListItem {
  pdf_material: number | null;
  cards:        Flashcard[];
  updated_at:   string;
}

export interface GenerateFromTopicPayload {
  topic:      string;
  card_count: number;
  title?:     string;
}

export interface GenerateFromPDFPayload {
  pdf_id:     number;   // maps to Material.id
  topic?:     string;
  card_count: number;
  title?:     string;
}

export interface IndexedPDF {
  id:         number;   // Material model PK — Django default 'id'
  title:      string;
  is_indexed: boolean;
}