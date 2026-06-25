// src/store/chatStore.ts
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { Chat, Message, StartChatPayload } from './../types/chat';
import * as chatService from '../services/chatService';

// ─── State ────────────────────────────────────────────────────────────────────

interface ChatState {
  // List
  chats: Chat[];
  chatsLoading: boolean;
  chatsError: string | null;

  // Active conversation
  activeChatId: number | null;
  activeChat: Chat | null;
  messages: Message[];
  messagesLoading: boolean;
  messagesError: string | null;

  // Sending
  isSending: boolean;
  sendError: string | null;

  // Unread badge
  totalUnread: number;

  // Admin departments (for AdminDepartmentManager)
  departments: { id: number; department: string }[];
  deptLoading: boolean;
}

// ─── Actions ──────────────────────────────────────────────────────────────────

interface ChatActions {
  fetchChats: (params?: { semester?: number; department?: string }) => Promise<void>;
  selectChat: (chatId: number) => Promise<void>;
  clearActiveChat: () => void;

  startChat: (payload: StartChatPayload) => Promise<Chat>;
  toggleChatClosed: (chatId: number, isClosed: boolean) => Promise<void>;

  fetchMessages: (chatId: number) => Promise<void>;
  sendMessage: (chatId: number, content: string, attachment?: File) => Promise<void>;
  editMessage: (messageId: number, content: string) => Promise<void>;
  deleteMessage: (messageId: number) => Promise<void>;

  markRead: (chatId: number) => Promise<void>;
  fetchUnreadCount: () => Promise<void>;

  fetchDepartments: () => Promise<void>;
  addDepartment: (department: string) => Promise<void>;
  removeDepartment: (pk: number) => Promise<void>;

  resetSendError: () => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useChatStore = create<ChatState & ChatActions>()(
  devtools(
    (set, get) => ({
      // ── Initial state ───────────────────────────────────────────────────────
      chats: [],
      chatsLoading: false,
      chatsError: null,

      activeChatId: null,
      activeChat: null,
      messages: [],
      messagesLoading: false,
      messagesError: null,

      isSending: false,
      sendError: null,

      totalUnread: 0,

      departments: [],
      deptLoading: false,

      // ── fetchChats ──────────────────────────────────────────────────────────
      fetchChats: async (params) => {
        set({ chatsLoading: true, chatsError: null });
        try {
          const { data } = await chatService.fetchChats(params);
          set({ chats: data });
        } catch {
          set({ chatsError: 'Failed to load chats.' });
        } finally {
          set({ chatsLoading: false });
        }
      },

      // ── selectChat ──────────────────────────────────────────────────────────
      selectChat: async (chatId) => {
        set({ activeChatId: chatId, messages: [], activeChat: null });
        // Fetch messages and full chat detail in parallel
        await Promise.all([
          get().fetchMessages(chatId),
          chatService.fetchChatById(chatId).then(({ data }) =>
            set({ activeChat: data }),
          ),
        ]);
        // Mark their messages as read
        get().markRead(chatId);
      },

      clearActiveChat: () =>
        set({ activeChatId: null, activeChat: null, messages: [] }),

      // ── startChat ───────────────────────────────────────────────────────────
      startChat: async (payload) => {
        const { data } = await chatService.startChat(payload);
        set((state) => {
          const exists = state.chats.find((c) => c.id === data.chat.id);
          return {
            chats: exists
              ? state.chats.map((c) => (c.id === data.chat.id ? data.chat : c))
              : [data.chat, ...state.chats],
          };
        });
        return data.chat;
      },

      // ── toggleChatClosed ────────────────────────────────────────────────────
      toggleChatClosed: async (chatId, isClosed) => {
        const { data } = await chatService.updateChat(chatId, { is_closed: isClosed });
        set((state) => ({
          chats: state.chats.map((c) => (c.id === chatId ? data : c)),
          activeChat: state.activeChatId === chatId ? data : state.activeChat,
        }));
      },

      // ── fetchMessages ───────────────────────────────────────────────────────
      fetchMessages: async (chatId) => {
        set({ messagesLoading: true, messagesError: null });
        try {
          const { data } = await chatService.fetchMessages(chatId);
          set({ messages: data });
        } catch {
          set({ messagesError: 'Failed to load messages.' });
        } finally {
          set({ messagesLoading: false });
        }
      },

      // ── sendMessage ─────────────────────────────────────────────────────────
      sendMessage: async (chatId, content, attachment) => {
        set({ isSending: true, sendError: null });
        try {
          const { data: msg } = await chatService.sendMessage(chatId, {
            content,
            attachment,
          });
          set((state) => ({
            messages: [...state.messages, msg],
            // Update last_message in sidebar list
            chats: state.chats.map((c) =>
              c.id === chatId
                ? {
                    ...c,
                    last_message: {
                      id: msg.id,
                      content: msg.content.slice(0, 100),
                      has_attachment: !!msg.attachment,
                      sender_username: msg.sender_username,
                      sender_role: msg.sender_role,
                      timestamp: msg.timestamp,
                    },
                    updated_at: msg.created_at,
                  }
                : c,
            ),
          }));
        } catch {
          set({ sendError: 'Failed to send message. Please try again.' });
          throw new Error('send_failed');
        } finally {
          set({ isSending: false });
        }
      },

      // ── editMessage ─────────────────────────────────────────────────────────
      editMessage: async (messageId, content) => {
        const { data } = await chatService.editMessage(messageId, content);
        set((state) => ({
          messages: state.messages.map((m) => (m.id === messageId ? data : m)),
        }));
      },

      // ── deleteMessage ───────────────────────────────────────────────────────
      deleteMessage: async (messageId) => {
        await chatService.deleteMessage(messageId);
        set((state) => ({
          messages: state.messages.filter((m) => m.id !== messageId),
        }));
      },

      // ── markRead ────────────────────────────────────────────────────────────
      markRead: async (chatId) => {
        try {
          await chatService.markChatRead(chatId);
          set((state) => ({
            chats: state.chats.map((c) =>
              c.id === chatId ? { ...c, unread_count: 0 } : c,
            ),
          }));
          get().fetchUnreadCount();
        } catch { /* non-fatal */ }
      },

      // ── fetchUnreadCount ────────────────────────────────────────────────────
      fetchUnreadCount: async () => {
        try {
          const { data } = await chatService.fetchUnreadCount();
          set({ totalUnread: data.total_unread });
        } catch { /* non-fatal */ }
      },

      // ── fetchDepartments ────────────────────────────────────────────────────
      fetchDepartments: async () => {
        set({ deptLoading: true });
        try {
          const { data } = await chatService.fetchAdminDepartments();
          set({ departments: data });
        } finally {
          set({ deptLoading: false });
        }
      },

      addDepartment: async (department) => {
        const { data } = await chatService.addAdminDepartment(department);
        set((s) => ({ departments: [...s.departments, data] }));
      },

      removeDepartment: async (pk) => {
        await chatService.removeAdminDepartment(pk);
        set((s) => ({
          departments: s.departments.filter((d) => d.id !== pk),
        }));
      },

      resetSendError: () => set({ sendError: null }),
    }),
    { name: 'ChatStore' },
  ),
);