import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Send,
  Shield,
  User,
  MessageSquare,
  Search,
  Circle,
  Paperclip,
  Smile,
  ChevronLeft,
  LockOpen,     // 🔄 ADDED
  Lock,         // 🔄 ADDED
} from 'lucide-react';
import { toast } from 'sonner';
// 🔄 ADDED: real store + types (localStorage completely removed)
import { useChatStore } from '../../store/chatStore';
import type { Message as ApiMessage, Chat as ApiChat } from '../../types/chat';

// ─── Local UI types (kept for component shape compatibility) ──────────────────

interface Message {
  id: string;
  sender: 'student' | 'admin';
  senderName: string;
  text: string;
  timestamp: string;
  read: boolean;
  attachment_url?: string | null;    // 🔄 ADDED
  original_filename?: string;        // 🔄 ADDED
}

interface ChatConversation {
  chatId: number;           // 🔄 ADDED: real backend chat ID
  studentEmail: string;     // kept as unique key — stores String(chatId)
  studentName: string;      // student_username from API
  department: string;       // 🔄 ADDED
  semester: number;         // 🔄 ADDED
  messages: Message[];
  unreadCount: number;
  lastMessage?: Message;
  is_closed: boolean;       // 🔄 ADDED
}

// 🔄 ADDED: map backend API Message → local UI Message
function mapApiMessage(msg: ApiMessage, currentUserId: number): Message {
  return {
    id: String(msg.id),
    sender: msg.sender === currentUserId ? 'admin' : 'student',
    senderName: msg.sender_username,
    text: msg.content,
    timestamp: msg.timestamp,
    read: msg.is_read,
    attachment_url: msg.attachment_url,
    original_filename: msg.original_filename,
  };
}

// 🔄 ADDED: map backend API Chat → local UI ChatConversation
function mapApiChat(chat: ApiChat): ChatConversation {
  return {
    chatId: chat.id,
    studentEmail: String(chat.id),
    studentName: chat.student_username,
    department: chat.department,
    semester: chat.semester,
    messages: [],
    unreadCount: chat.unread_count,
    is_closed: chat.is_closed,
    lastMessage: chat.last_message
      ? {
          id: String(chat.last_message.id),
          sender: chat.last_message.sender_role,
          senderName: chat.last_message.sender_username,
          text: chat.last_message.content,
          timestamp: chat.last_message.timestamp,
          read: true,
        }
      : undefined,
  };
}

// ─── TypingIndicator ── kept exactly as original ──────────────────────────────

function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, x: -10 }}
      animate={{ opacity: 1, y: 0, x: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      className="flex items-start gap-3"
    >
      <div className="w-8 h-8 rounded-lg bg-cyan-100 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
        <User className="w-4 h-4" />
      </div>
      <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-slate-100 dark:bg-slate-700/80">
        <div className="flex gap-1.5">
          {[0, 0.18, 0.36].map((delay, i) => (
            <motion.div
              key={i}
              animate={{ y: [0, -5, 0] }}
              transition={{ repeat: Infinity, duration: 0.6, delay, ease: 'easeInOut', type: 'tween' }}
              className="w-2 h-2 bg-slate-400 dark:bg-slate-500 rounded-full"
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ─── MessageBubble ── kept exactly as original ────────────────────────────────

interface MessageBubbleProps {
  msg: Message;
  isOwn: boolean;
}
function MessageBubble({ msg, isOwn }: MessageBubbleProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, x: isOwn ? 12 : -12 }}
      animate={{ opacity: 1, y: 0, x: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
    >
      <div className={`flex items-start gap-3 max-w-[70%] ${isOwn ? 'flex-row-reverse' : ''}`}>
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.08, type: 'spring', stiffness: 400, damping: 15 }}
          className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
            isOwn
              ? 'bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400'
              : 'bg-cyan-100 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400'
          }`}
        >
          {isOwn ? <Shield className="w-4 h-4" /> : <User className="w-4 h-4" />}
        </motion.div>
        <div>
          <motion.div
            initial={{ scale: 0.92 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            className={`px-4 py-3 rounded-2xl ${
              isOwn
                ? 'bg-gradient-to-br from-cyan-500 to-purple-500 text-white rounded-br-sm'
                : 'bg-slate-100 dark:bg-slate-700/80 text-slate-900 dark:text-slate-100 rounded-bl-sm'
            }`}
          >
            <p className="text-sm leading-relaxed">{msg.text}</p>
            {/* 🔄 ADDED: render file attachment link */}
            {msg.attachment_url && (
              <a href={msg.attachment_url} target="_blank" rel="noopener noreferrer"
                className="text-xs underline opacity-80 flex items-center gap-1 mt-1.5">
                📎 {msg.original_filename || 'Attachment'}
              </a>
            )}
          </motion.div>
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.18 }}
            className="text-xs text-slate-400 dark:text-slate-500 mt-1 px-1 block"
          >
            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </motion.span>
        </div>
      </div>
    </motion.div>
  );
}

// ─── ChatInput ── kept exactly as original ────────────────────────────────────

interface ChatInputProps {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  disabled?: boolean;
}
function ChatInput({ value, onChange, onSend, disabled }: ChatInputProps) {
  return (
    <div className="p-4 border-t border-slate-200 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-900/30">
      <div className="flex items-end gap-3">
        <div className="flex gap-2">
          <button className="w-9 h-9 rounded-lg bg-white dark:bg-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-600/80 flex items-center justify-center transition-colors border border-slate-200 dark:border-slate-600/50">
            <Paperclip className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          </button>
          <button className="w-9 h-9 rounded-lg bg-white dark:bg-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-600/80 flex items-center justify-center transition-colors border border-slate-200 dark:border-slate-600/50">
            <Smile className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          </button>
        </div>
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {        // 🔄 CHANGED: onKeyPress → onKeyDown (deprecated fix)
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              onSend();
            }
          }}
          placeholder="Type your reply…"
          rows={1}
          disabled={disabled}
          className="flex-1 bg-white dark:bg-slate-700/80 border border-slate-200 dark:border-slate-600/50 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 resize-none transition-all disabled:opacity-50"
        />
        <motion.button
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          onClick={onSend}
          disabled={!value.trim() || disabled}
          className="w-11 h-11 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-500 text-white flex items-center justify-center disabled:opacity-40 shadow-md hover:shadow-lg transition-all"
        >
          <Send className="w-5 h-5" />
        </motion.button>
      </div>
    </div>
  );
}

// ─── ChatList ── kept exactly as original ─────────────────────────────────────

interface ChatListProps {
  conversations: ChatConversation[];
  selectedEmail: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelect: (email: string) => void;
}
function ChatList({ conversations, selectedEmail, searchQuery, onSearchChange, onSelect }: ChatListProps) {
  const filtered = conversations.filter((c) =>
    c.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.department.toLowerCase().includes(searchQuery.toLowerCase())  // 🔄 CHANGED: added dept search
  );

  return (
    <div className="w-72 flex-shrink-0 bg-white dark:bg-slate-800/60 border-r border-slate-200 dark:border-slate-700/50 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-700/50">
        <h3 className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2 mb-3">
          <MessageSquare className="w-5 h-5 text-cyan-500" />
          Student Messages
        </h3>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search students…"
            className="w-full bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-600/50 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
          />
        </div>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="p-8 text-center">
            <MessageSquare className="w-12 h-12 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
            <p className="text-slate-500 dark:text-slate-400 text-sm">No conversations yet</p>
          </div>
        ) : (
          <AnimatePresence>
            {filtered.map((conv) => (
              <motion.div
                key={conv.studentEmail}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                onClick={() => onSelect(conv.studentEmail)}
                className={`p-4 border-b border-slate-100 dark:border-slate-700/30 cursor-pointer transition-all ${
                  selectedEmail === conv.studentEmail
                    ? 'bg-cyan-50 dark:bg-cyan-500/10 border-l-[3px] border-l-cyan-500'
                    : 'border-l-[3px] border-l-transparent hover:bg-cyan-50/50 dark:hover:bg-cyan-500/5'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white font-semibold flex-shrink-0">
                      {conv.studentName.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      {/* 🔄 CHANGED: shows student username (was: studentName) */}
                      <p className="font-medium text-slate-900 dark:text-slate-100 text-sm truncate">
                        {conv.studentName}
                      </p>
                      {/* 🔄 CHANGED: shows department + semester (was: studentEmail) */}
                      <p className="text-xs text-slate-400 truncate">
                        {conv.department} · Sem {conv.semester}
                        {conv.is_closed && ' · 🔒'}
                      </p>
                    </div>
                  </div>
                  {conv.unreadCount > 0 && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="flex-shrink-0 min-w-[1.25rem] h-5 px-1.5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center"
                    >
                      {conv.unreadCount}
                    </motion.span>
                  )}
                </div>
                {conv.lastMessage && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-2 ml-12">
                    {conv.lastMessage.sender === 'admin' ? '↩ You: ' : ''}
                    {conv.lastMessage.text}
                  </p>
                )}
                {conv.lastMessage && (
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 ml-12">
                    {new Date(conv.lastMessage.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

// ─── ChatWindow ── kept exactly as original + close/reopen button added ───────

interface ChatWindowProps {
  conversation: ChatConversation | undefined;
  messages: Message[];
  newMessage: string;
  onMessageChange: (v: string) => void;
  onSend: () => void;
  showTyping: boolean;
  onBack?: () => void;
  // 🔄 ADDED: toggle close/reopen
  onToggleClose?: () => void;
  isClosing?: boolean;
}
function ChatWindow({
  conversation,
  messages,
  newMessage,
  onMessageChange,
  onSend,
  showTyping,
  onBack,
  onToggleClose,   // 🔄 ADDED
  isClosing,       // 🔄 ADDED
}: ChatWindowProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, showTyping]);

  if (!conversation) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-50/50 dark:bg-slate-900/20">
        <div className="text-center">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center mx-auto mb-4">
            <MessageSquare className="w-10 h-10 text-cyan-400" />
          </div>
          <h3 className="text-slate-700 dark:text-slate-300 mb-2">Select a conversation</h3>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            Choose a student from the left to start chatting
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-w-0">
      {/* Chat header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-800/60 flex items-center gap-3">
        {onBack && (
          <button onClick={onBack}
            className="md:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
            <ChevronLeft className="w-5 h-5 text-slate-600 dark:text-slate-400" />
          </button>
        )}
        <div className="relative">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white font-semibold">
            {conversation.studentName.charAt(0).toUpperCase()}
          </div>
          <motion.div
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ repeat: Infinity, duration: 2, type: 'tween' }}
            className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-white dark:border-slate-800 rounded-full"
          />
        </div>
        <div className="flex-1 min-w-0">
          {/* 🔄 CHANGED: header shows student username + dept/semester (was: studentName + email) */}
          <h2 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
            {conversation.studentName}
          </h2>
          <div className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
            <Circle className="w-2 h-2 fill-green-500 text-green-500" />
            <span>{conversation.department}</span>
            <span className="text-slate-300 dark:text-slate-600">·</span>
            <span>Sem {conversation.semester}</span>
            {conversation.is_closed && (
              <>
                <span className="text-slate-300 dark:text-slate-600">·</span>
                <span className="text-red-400">🔒 Closed</span>
              </>
            )}
          </div>
        </div>

        {/* 🔄 ADDED: Close / Re-open chat button */}
        {onToggleClose && (
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={onToggleClose}
            disabled={isClosing}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-all disabled:opacity-60 ${
              conversation.is_closed
                ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/40'
                : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40'
            }`}
          >
            {isClosing ? (
              <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : conversation.is_closed ? (
              <LockOpen className="w-3.5 h-3.5" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
            {isClosing ? '…' : conversation.is_closed ? 'Re-open' : 'Close'}
          </motion.button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/30 dark:bg-slate-900/10">
        {messages.length === 0 && (
          <div className="text-center py-12">
            <p className="text-slate-400 dark:text-slate-500 text-sm">
              No messages yet. Start the conversation!
            </p>
          </div>
        )}
        <AnimatePresence>
          {messages.map((msg) => (
            <MessageBubble key={msg.id} msg={msg} isOwn={msg.sender === 'admin'} />
          ))}
          {showTyping && <TypingIndicator key="typing" />}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Input — shows closed notice when chat is closed */}
      {/* 🔄 ADDED: closed state replaces input */}
      {conversation.is_closed ? (
        <div className="p-4 border-t border-slate-200 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-900/30 text-center">
          <p className="text-sm text-slate-400 dark:text-slate-500">
            🔒 Chat closed. Click "Re-open" to reply.
          </p>
        </div>
      ) : (
        <ChatInput
          value={newMessage}
          onChange={onMessageChange}
          onSend={onSend}
          disabled={false}
        />
      )}
    </div>
  );
}

// ─── Main AdminChat ── data layer fully replaced, UI kept ─────────────────────

export default function AdminChat() {
  // 🔄 CHANGED: all data now from chatStore (was: useState + localStorage)
  const {
    chats: apiChats,
    chatsLoading,
    messages: apiMessages,
    messagesLoading,
    activeChatId,
    isSending,
    sendMessage,
    fetchChats,
    selectChat,
    fetchMessages,
    toggleChatClosed,
  } = useChatStore();

  // UI-only state — kept exactly as original
  const [newMessage, setNewMessage]         = useState('');
  const [searchQuery, setSearchQuery]       = useState('');
  const [showTyping, setShowTyping]         = useState(false);
  const [mobileShowChat, setMobileShowChat] = useState(false);
  // 🔄 ADDED: loading state for close/reopen button
  const [isClosing, setIsClosing]           = useState(false);

  // 🔄 CHANGED: map backend data → local UI shapes (was: direct localStorage parsing)
  const conversations: ChatConversation[] = apiChats.map(mapApiChat);
  const messages: Message[]               = apiMessages.map((m) => {
    // Admin's own messages: sender === 'admin'
    const isAdmin = m.sender_role === 'admin';
    return {
      id: String(m.id),
      sender: isAdmin ? 'admin' : 'student',
      senderName: m.sender_username,
      text: m.content,
      timestamp: m.timestamp,
      read: m.is_read,
      attachment_url: m.attachment_url,
      original_filename: m.original_filename,
    };
  });
  const selectedEmail  = activeChatId ? String(activeChatId) : '';
  const selectedConv   = conversations.find((c) => c.studentEmail === selectedEmail);

  // 🔄 CHANGED: initial load from API (was: localStorage.getItem + DEMO_CHATS fallback)
  const loadConversations = useCallback(() => {
    fetchChats();
  }, [fetchChats]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // 🔄 CHANGED: poll API for new chats every 20 s (was: localStorage poll every 3 s)
  useEffect(() => {
    const interval = setInterval(() => fetchChats(), 20_000);
    return () => clearInterval(interval);
  }, [fetchChats]);

  // 🔄 CHANGED: poll active chat messages every 10 s (was: localStorage poll)
  useEffect(() => {
    if (!activeChatId) return;
    const interval = setInterval(() => fetchMessages(activeChatId), 10_000);
    return () => clearInterval(interval);
  }, [activeChatId, fetchMessages]);

  // 🔄 CHANGED: was localStorage read + markAsRead → now store.selectChat (handles both)
  const selectStudent = async (chatIdStr: string) => {
    setMobileShowChat(true);
    await selectChat(Number(chatIdStr));
  };

  // 🔄 CHANGED: was localStorage.setItem for both admin + student → now store.sendMessage
  const handleSend = async () => {
    if (!newMessage.trim() || !activeChatId) return;
    try {
      await sendMessage(activeChatId, newMessage.trim());
      setNewMessage('');
      toast.success('Reply sent');
      // Kept: show typing indicator after sending (UX touch — cosmetic only)
      setTimeout(() => setShowTyping(true), 800);
      setTimeout(() => setShowTyping(false), 3500);
    } catch {
      toast.error('Failed to send. Please try again.');
    }
  };

  // 🔄 ADDED: close / reopen chat handler
  const handleToggleClose = async () => {
    if (!activeChatId || !selectedConv) return;
    setIsClosing(true);
    try {
      await toggleChatClosed(activeChatId, !selectedConv.is_closed);
      toast.success(selectedConv.is_closed ? 'Chat re-opened' : 'Chat closed');
    } catch {
      toast.error('Failed to update chat status.');
    } finally {
      setIsClosing(false);
    }
  };

  // 🔄 CHANGED: uses store's totalUnread (was: conversations.reduce sum)
  // const totalUnread = useChatStore((s) => s.totalUnread); // available if needed in header

  return (
    // Layout kept exactly as original
    <div className="h-[calc(100vh-180px)] flex rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700/50 shadow-xl bg-white dark:bg-slate-800/50">

      {/* Left: Student list — hide on mobile when chat is open */}
      <div className={`${mobileShowChat ? 'hidden md:flex' : 'flex'} flex-col`}>
        {/* 🔄 ADDED: loading spinner while chats load from API */}
        {chatsLoading && conversations.length === 0 ? (
          <div className="w-72 flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <ChatList
            conversations={conversations}
            selectedEmail={selectedEmail}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSelect={selectStudent}
          />
        )}
      </div>

      {/* Right: Chat window */}
      <div className={`${!mobileShowChat ? 'hidden md:flex' : 'flex'} flex-1 flex-col min-w-0`}>
        {/* 🔄 CHANGED: messagesLoading spinner added; onToggleClose + isClosing wired up */}
        {messagesLoading && activeChatId && messages.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-7 h-7 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <ChatWindow
            conversation={selectedConv}
            messages={messages}
            newMessage={newMessage}
            onMessageChange={setNewMessage}
            onSend={handleSend}
            showTyping={showTyping}
            onBack={() => setMobileShowChat(false)}
            onToggleClose={selectedConv ? handleToggleClose : undefined} // 🔄 ADDED
            isClosing={isClosing}                                        // 🔄 ADDED
          />
        )}
      </div>
    </div>
  );
}

// 🔄 CHANGED: getAdminChatUnread now reads from store instead of localStorage
export function getAdminChatUnread(): number {
  return useChatStore.getState().totalUnread;
}
