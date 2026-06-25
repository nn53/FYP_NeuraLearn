// src/store/flashcardStore.ts
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import {
  flashcardService,
  type Flashcard,
  type FlashcardDeck,
  type FlashcardDeckListItem,
  type GenerateFromTopicPayload,
  type GenerateFromPDFPayload,
} from '../services/flashcardService';

// ─── State ────────────────────────────────────────────────────────────────────

interface FlashcardState {
  decks:          FlashcardDeckListItem[];
  decksLoading:   boolean;
  decksError:     string | null;

  activeDeck:     FlashcardDeck | null;
  deckLoading:    boolean;

  isGenerating:   boolean;
  generateError:  string | null;

  editingCardId:  number | null;
  deletingCardId: number | null;
  isRegenerating: boolean;
}

interface FlashcardActions {
  fetchDecks:        () => Promise<void>;
  openDeck:          (deckId: number) => Promise<void>;
  closeActiveDeck:   () => void;

  generateFromTopic: (payload: GenerateFromTopicPayload) => Promise<FlashcardDeck>;
  generateFromPDF:   (payload: GenerateFromPDFPayload)   => Promise<FlashcardDeck>;

  renameDeck:        (deckId: number, title: string) => Promise<void>;
  deleteDeck:        (deckId: number) => Promise<void>;
  regenerateDeck:    (deckId: number, cardCount: number, extra?: string) => Promise<void>;

  updateCard:        (cardId: number, data: Partial<Pick<Flashcard, 'question' | 'answer' | 'is_learned'>>) => Promise<void>;
  deleteCard:        (cardId: number) => Promise<void>;

  setEditingCard:    (cardId: number | null) => void;
  setDeletingCard:   (cardId: number | null) => void;
  resetErrors:       () => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useFlashcardStore = create<FlashcardState & FlashcardActions>()(
  devtools(
    (set) => ({
      // ── Initial state ──────────────────────────────────────────────────────
      decks:          [],
      decksLoading:   false,
      decksError:     null,
      activeDeck:     null,
      deckLoading:    false,
      isGenerating:   false,
      generateError:  null,
      editingCardId:  null,
      deletingCardId: null,
      isRegenerating: false,

      // ── fetchDecks ─────────────────────────────────────────────────────────
      fetchDecks: async () => {
        set({ decksLoading: true, decksError: null });
        try {
          const { data } = await flashcardService.listDecks();
          set({ decks: data });
        } catch {
          set({ decksError: 'Failed to load flashcard decks.' });
        } finally {
          set({ decksLoading: false });
        }
      },

      // ── openDeck ───────────────────────────────────────────────────────────
      openDeck: async (deckId) => {
        set({ deckLoading: true, activeDeck: null });
        try {
          const { data } = await flashcardService.getDeck(deckId);
          set({ activeDeck: data });
        } finally {
          set({ deckLoading: false });
        }
      },

      closeActiveDeck: () => set({ activeDeck: null }),

      // ── generateFromTopic ──────────────────────────────────────────────────
      generateFromTopic: async (payload) => {
        set({ isGenerating: true, generateError: null });
        try {
          const { data } = await flashcardService.generateFromTopic(payload);
          // Prepend to deck list + set as active
          set((s) => ({
            decks: [
              {
                id:                data.id,
                title:             data.title,
                topic:             data.topic,
                source:            data.source,
                card_count:        data.card_count,
                card_count_actual: data.cards.length,
                created_at:        data.created_at,
              } satisfies FlashcardDeckListItem,
              ...s.decks,
            ],
            activeDeck: data,
          }));
          return data;
        } catch (err: any) {
          const msg = err?.response?.data?.detail ?? 'Generation failed. Try again.';
          set({ generateError: msg });
          throw err;
        } finally {
          set({ isGenerating: false });
        }
      },

      // ── generateFromPDF ────────────────────────────────────────────────────
      generateFromPDF: async (payload) => {
        set({ isGenerating: true, generateError: null });
        try {
          const { data } = await flashcardService.generateFromPDF(payload);
          set((s) => ({
            decks: [
              {
                id:                data.id,
                title:             data.title,
                topic:             data.topic,
                source:            data.source,
                card_count:        data.card_count,
                card_count_actual: data.cards.length,
                created_at:        data.created_at,
              } satisfies FlashcardDeckListItem,
              ...s.decks,
            ],
            activeDeck: data,
          }));
          return data;
        } catch (err: any) {
          const msg = err?.response?.data?.detail ?? 'Generation failed. Try again.';
          set({ generateError: msg });
          throw err;
        } finally {
          set({ isGenerating: false });
        }
      },

      // ── renameDeck ─────────────────────────────────────────────────────────
      renameDeck: async (deckId, title) => {
        await flashcardService.renameDeck(deckId, title);
        set((s) => ({
          decks: s.decks.map((d) => (d.id === deckId ? { ...d, title } : d)),
          activeDeck:
            s.activeDeck?.id === deckId ? { ...s.activeDeck, title } : s.activeDeck,
        }));
      },

      // ── deleteDeck ─────────────────────────────────────────────────────────
      deleteDeck: async (deckId) => {
        await flashcardService.deleteDeck(deckId);
        set((s) => ({
          decks:      s.decks.filter((d) => d.id !== deckId),
          activeDeck: s.activeDeck?.id === deckId ? null : s.activeDeck,
        }));
      },

      // ── regenerateDeck ─────────────────────────────────────────────────────
      regenerateDeck: async (deckId, cardCount, extra) => {
        set({ isRegenerating: true });
        try {
          const { data } = await flashcardService.regenerateDeck(deckId, cardCount, extra);
          set((s) => ({
            activeDeck: data,
            decks: s.decks.map((d) =>
              d.id === deckId
                ? { ...d, card_count: data.card_count, card_count_actual: data.cards.length }
                : d,
            ),
          }));
        } finally {
          set({ isRegenerating: false });
        }
      },

      // ── updateCard ─────────────────────────────────────────────────────────
      updateCard: async (cardId, data) => {
        const { data: updated } = await flashcardService.updateCard(cardId, data);
        set((s) => ({
          activeDeck: s.activeDeck
            ? {
                ...s.activeDeck,
                cards: s.activeDeck.cards.map((c) => (c.id === cardId ? updated : c)),
              }
            : null,
          editingCardId: null,
        }));
      },

      // ── deleteCard ─────────────────────────────────────────────────────────
      deleteCard: async (cardId) => {
        await flashcardService.deleteCard(cardId);
        set((s) => ({
          activeDeck: s.activeDeck
            ? {
                ...s.activeDeck,
                cards:      s.activeDeck.cards.filter((c) => c.id !== cardId),
                card_count: s.activeDeck.card_count - 1,
              }
            : null,
          deletingCardId: null,
        }));
      },

      setEditingCard:  (id) => set({ editingCardId: id }),
      setDeletingCard: (id) => set({ deletingCardId: id }),
      resetErrors:     ()  => set({ generateError: null, decksError: null }),
    }),
    { name: 'FlashcardStore' },
  ),
);