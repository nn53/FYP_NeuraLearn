// src/services/flashcardService.ts
import api from '../lib/axios'; // ✅ same folder as other services — matches your axios file location
import type { AxiosResponse } from 'axios';
import type {
  Flashcard,
  FlashcardDeck,
  FlashcardDeckListItem,
  GenerateFromTopicPayload,
  GenerateFromPDFPayload,
  IndexedPDF,
} from '../types/flashcards';

// Re-export so the store only needs one import
export type {
  Flashcard,
  FlashcardDeck,
  FlashcardDeckListItem,
  GenerateFromTopicPayload,
  GenerateFromPDFPayload,
  IndexedPDF,
};

export const flashcardService = {

  // ── Generation ────────────────────────────────────────────────────────────

  generateFromTopic: (payload: GenerateFromTopicPayload) =>
    api.post<FlashcardDeck>('/flashcards/generate/topic/', {
      topic:     payload.topic,
      num_cards: payload.card_count,
      ...(payload.title ? { title: payload.title } : {}),
    }),

  generateFromPDF: (payload: GenerateFromPDFPayload) =>
    api.post<FlashcardDeck>('/flashcards/generate/pdf/', {
      material_id: payload.pdf_id,
      num_cards:   payload.card_count,
      ...(payload.topic ? { topic: payload.topic } : {}),
      ...(payload.title ? { title: payload.title } : {}),
    }),

  // ── Decks ─────────────────────────────────────────────────────────────────

  listDecks: () =>
    api.get<FlashcardDeckListItem[]>('/flashcards/decks/'),

  getDeck: (deckId: number) =>
    api.get<FlashcardDeck>(`/flashcards/decks/${deckId}/`),

  renameDeck: (deckId: number, title: string) =>
    api.patch<FlashcardDeck>(`/flashcards/decks/${deckId}/`, { title }),

  deleteDeck: (deckId: number) =>
    api.delete(`/flashcards/decks/${deckId}/`),

  regenerateDeck: (deckId: number, card_count: number, extra_instructions?: string) =>
    api.post<FlashcardDeck>(`/flashcards/decks/${deckId}/regenerate/`, {
      num_cards: card_count,
      ...(extra_instructions ? { extra_instructions } : {}),
    }),

  // ── Cards ─────────────────────────────────────────────────────────────────

  updateCard: (
    cardId: number,
    data: Partial<Pick<Flashcard, 'question' | 'answer' | 'is_learned'>>,
  ) => api.patch<Flashcard>(`/flashcards/cards/${cardId}/`, data),

  deleteCard: (cardId: number) =>
    api.delete(`/flashcards/cards/${cardId}/`),

  // ── Indexed PDFs ──────────────────────────────────────────────────────────

  // Returns ALL materials — backend generates from topic if PDF not indexed
  getIndexedPDFs: () =>
    api.get<IndexedPDF[]>('/materials/'),
};