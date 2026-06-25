// src/components/chat/Chat.tsx
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Send, Shield, User, Circle, Paperclip, Smile,
  MessageSquare, Search, X, Plus, AlertCircle, Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useChatStore } from '../../store/chatStore';
import { useAuthStore } from '../../store/authStore';
import { fetchStudentChatProfile } from '../../services/chatService';
import type { Message as ApiMessage, Chat as ApiChat, StudentChatProfile } from '../../types/chat';

// ─── Local UI types ────────────────────────────────────────────────────────────

interface Message {
  id: string;
  sender: 'student' | 'admin';
  senderName: string;
  text: string;
  timestamp: string;
  read: boolean;
  attachment_url?: string | null;
  original_filename?: string;
}

interface ChatConversation {
  chatId: number;
  // BUG FIX: use student's real name/username, not department
  studentName: string;
  studentEmail: string;
  department: string;
  semester: number;
  messages: Message[];
  unreadCount: number;
  lastMessage?: Message;
  is_closed: boolean;
}

// ─── Mapping helpers ───────────────────────────────────────────────────────────

function mapApiMessage(msg: ApiMessage): Message {
  return {
    id:               String(msg.id),
    sender:           msg.sender_role,   // 'student' | 'admin' — from API
    senderName:       msg.sender_username,
    text:             msg.content,
    timestamp:        msg.timestamp,
    read:             msg.is_read,
    attachment_url:   msg.attachment_url,
    original_filename: msg.original_filename,
  };
}

function mapApiChat(chat: ApiChat): ChatConversation {
  // BUG FIX: studentName was set to chat.department. Now we use
  // student_full_name (new serializer field) → student_username fallback.
  const studentName =
    chat.student_full_name?.trim() ||
    chat.student_username ||
    `Student #${chat.student}`;

  return {
    chatId:      chat.id,
    studentName,
    studentEmail: chat.student_email || String(chat.id),
    department:  chat.department,
    semester:    chat.semester,
    messages:    [],
    unreadCount: chat.unread_count,
    is_closed:   chat.is_closed,
    lastMessage: chat.last_message
      ? {
          id:         String(chat.last_message.id),
          sender:     chat.last_message.sender_role,
          senderName: chat.last_message.sender_username,
          text:       chat.last_message.content,
          timestamp:  chat.last_message.timestamp,
          read:       true,
        }
      : undefined,
  };
}

// ─── StartChatForm ────────────────────────────────────────────────────────────

/**
 * BUG FIX: No longer lets the student pick their department from a dropdown.
 * Instead it calls GET /api/chat/my-profile/ to read the admin-assigned
 * department and semester, then shows them as read-only fields.
 * The student can only type a message / attach a file.
 */
function StartChatForm({
  onStarted,
  onCancel,
}: {
  onStarted: (chatId: number) => void;
  onCancel?: () => void;
}) {
  const { startChat } = useChatStore();

  const [profile,  setProfile]  = useState<StudentChatProfile | null>(null);
  const [profLoad, setProfLoad] = useState(true);
  const [profErr,  setProfErr]  = useState('');

  const [message,  setMessage]  = useState('');
  const [file,     setFile]     = useState<File | null>(null);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  // Fetch the student's admin-assigned profile on mount
  useEffect(() => {
    (async () => {
      try {
        const { data } = await fetchStudentChatProfile();
        setProfile(data);
        if (!data.has_profile) {
          setProfErr(
            data.detail ??
            'Your profile has no department assigned. Contact your admin.',
          );
        }
      } catch {
        setProfErr('Could not load your profile. Please try again later.');
      } finally {
        setProfLoad(false);
      }
    })();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.has_profile) return;
    if (!message.trim() && !file) { setError('Add a message or attach a file.'); return; }
    setError('');
    setLoading(true);
    try {
      // dept + semester come from profile; backend also resolves them server-side
      const chat = await startChat({
        message,
        attachment: file ?? undefined,
      });
      toast.success('Chat started!');
      onStarted(chat.id);
    } catch {
      setError('Could not start chat. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex-1 flex items-start justify-center pt-12 px-6"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200/60 dark:border-slate-700/50 shadow-xl p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                Start a conversation
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Connect with your department's admin
              </p>
            </div>
          </div>
          {onCancel && (
            <button
              onClick={onCancel}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <X className="w-4 h-4 text-slate-400" />
            </button>
          )}
        </div>

        {/* Loading profile */}
        {profLoad && (
          <div className="flex items-center justify-center py-8 gap-3 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin text-cyan-500" />
            <span className="text-sm">Loading your profile…</span>
          </div>
        )}

        {/* Profile error (no dept assigned) */}
        {!profLoad && profErr && (
          <div className="flex items-start gap-3 px-4 py-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl">
            <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-amber-700 dark:text-amber-400">{profErr}</p>
          </div>
        )}

        {/* Form — only shown when profile is loaded and valid */}
        {!profLoad && profile?.has_profile && (
          <>
            {error && (
              <div className="mb-4 px-4 py-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-600 dark:text-red-400">
                {error}
              </div>
            )}

            {/* Read-only profile info */}
            <div className="mb-5 grid grid-cols-2 gap-3">
              <div className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-600/50">
                <p className="text-xs text-slate-400 mb-0.5">Department</p>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {profile.department}
                </p>
              </div>
              <div className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-600/50">
                <p className="text-xs text-slate-400 mb-0.5">Semester</p>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Semester {profile.semester}
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Opening message
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={3}
                  disabled={loading}
                  placeholder="Describe your question or issue…"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600/50 bg-slate-100 dark:bg-slate-900/50 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 resize-none disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Attachment{' '}
                  <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <input
                  type="file"
                  disabled={loading}
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="w-full text-sm text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-cyan-50 file:text-cyan-700 hover:file:bg-cyan-100 dark:file:bg-cyan-900/30 dark:file:text-cyan-400 disabled:opacity-60"
                />
                {file && (
                  <p className="text-xs text-slate-400 mt-1">📎 {file.name}</p>
                )}
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-semibold rounded-xl disabled:opacity-60 shadow-md hover:shadow-lg transition-all"
              >
                {loading ? 'Starting…' : 'Start Chat →'}
              </motion.button>
            </form>
          </>
        )}
      </div>
    </motion.div>
  );
}

// ─── Main Chat component ───────────────────────────────────────────────────────

export default function Chat({ user }: { user?: any }) {
  const { user: authUser } = useAuthStore();
  const currentUser = user ?? authUser;

  const {
    chats: apiChats,
    chatsLoading,
    messages: apiMessages,
    messagesLoading,
    activeChatId,
    activeChat,
    isSending,
    sendMessage,
    fetchChats,
    selectChat,
    fetchMessages,
  } = useChatStore();

  const [newMessage, setNewMessage]       = useState('');
  const [isTyping]                        = useState(false);
  const [searchQuery, setSearchQuery]     = useState('');
  const [showStartForm, setShowStartForm] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const students: ChatConversation[] = apiChats.map(mapApiChat);
  const messages: Message[]          = apiMessages.map(mapApiMessage);

  // BUG FIX: selectedStudent key is now chatId (number as string), consistent
  // with how selectStudent(c.chatId) is called below.
  const selectedStudent = activeChatId ? String(activeChatId) : '';

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  useEffect(() => {
    if (!activeChatId) return;
    const interval = setInterval(() => fetchMessages(activeChatId), 15_000);
    return () => clearInterval(interval);
  }, [activeChatId, fetchMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // BUG FIX: use chatId (numeric) as the unique key, not studentEmail
  const selectStudent = async (chatId: string) => {
    await selectChat(Number(chatId));
    setShowStartForm(false);
  };

  const handleSend = async () => {
    if (!newMessage.trim() || !activeChatId) return;
    try {
      await sendMessage(activeChatId, newMessage.trim());
      setNewMessage('');
      toast.success(
        currentUser?.role === 'admin'
          ? 'Message sent to student'
          : 'Message sent to admin',
      );
    } catch {
      toast.error('Failed to send. Please try again.');
    }
  };

  const handleStarted = async (chatId: number) => {
    await fetchChats();
    await selectChat(chatId);
    setShowStartForm(false);
  };

  // BUG FIX: search now works on studentName (real name), not department
  const filteredStudents = students.filter(
    (s) =>
      s.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.department.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // Student with no chats → show start form directly
  const noChats =
    currentUser?.role === 'student' && !chatsLoading && students.length === 0;

  if (noChats || (showStartForm && currentUser?.role === 'student')) {
    return (
      <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950">
        <div className="p-6 md:p-8 lg:p-10 max-w-[1400px] mx-auto h-[calc(100vh-100px)] flex">
          <StartChatForm
            onStarted={handleStarted}
            onCancel={students.length > 0 ? () => setShowStartForm(false) : undefined}
          />
        </div>
      </div>
    );
  }

  /**
   * BUG FIX: isMyMessage uses sender_role from the API (msg.sender),
   * which is already 'student' | 'admin'.  Compare against currentUser.role
   * so "my" messages always align right regardless of who's viewing.
   */
  const isMyMessage = (msg: Message) => msg.sender === currentUser?.role;

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950">
      <div className="p-6 md:p-8 lg:p-10 max-w-[1400px] mx-auto h-[calc(100vh-100px)]">
        <div className="flex gap-6 h-full">

          {/* ── Admin sidebar ───────────────────────────────────────────────── */}
          {currentUser?.role === 'admin' && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="w-80 bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200/60 dark:border-slate-700/50 shadow-xl flex flex-col"
            >
              <div className="p-4 border-b border-slate-200 dark:border-slate-700">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-cyan-500" />
                  Student Messages
                </h3>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search students or departments…"
                    className="w-full bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-600/50 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto">
                {chatsLoading && (
                  <div className="flex justify-center pt-8">
                    <div className="w-5 h-5 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
                {!chatsLoading && filteredStudents.length === 0 ? (
                  <div className="p-6 text-center">
                    <MessageSquare className="w-12 h-12 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                      No messages yet
                    </p>
                  </div>
                ) : (
                  filteredStudents.map((student) => (
                    <motion.div
                      key={student.chatId}
                      // BUG FIX: use chatId string as key, not studentEmail
                      onClick={() => selectStudent(String(student.chatId))}
                      className={`p-4 border-b border-slate-200 dark:border-slate-700/50 cursor-pointer transition-all ${
                        selectedStudent === String(student.chatId)
                          ? 'bg-cyan-50 dark:bg-cyan-500/10 border-l-4 border-l-cyan-500'
                          : 'hover:bg-cyan-50/50 dark:hover:bg-cyan-500/5'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white font-semibold text-sm">
                            {/* BUG FIX: avatar initial from real student name */}
                            {student.studentName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <h4 className="font-medium text-slate-900 dark:text-slate-100 text-sm">
                              {/* BUG FIX: show real student name */}
                              {student.studentName}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {student.department} · Sem {student.semester}
                              {student.is_closed && ' · 🔒'}
                            </p>
                          </div>
                        </div>
                        {student.unreadCount > 0 && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="w-6 h-6 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center"
                          >
                            {student.unreadCount}
                          </motion.div>
                        )}
                      </div>
                      {student.lastMessage && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 truncate ml-12">
                          {student.lastMessage.text}
                        </p>
                      )}
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          )}

          {/* ── Student sidebar ──────────────────────────────────────────────── */}
          {currentUser?.role === 'student' && students.length > 0 && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="w-72 bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200/60 dark:border-slate-700/50 shadow-xl flex flex-col"
            >
              <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-cyan-500" />
                  My Chats
                </h3>
                <button
                  onClick={() => setShowStartForm(true)}
                  className="flex items-center gap-1 text-xs font-semibold text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-900/30 hover:bg-cyan-100 dark:hover:bg-cyan-900/50 px-2.5 py-1.5 rounded-lg transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> New
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {students.map((c) => (
                  <motion.div
                    key={c.chatId}
                    onClick={() => selectStudent(String(c.chatId))}
                    className={`p-4 border-b border-slate-200 dark:border-slate-700/50 cursor-pointer transition-all ${
                      selectedStudent === String(c.chatId)
                        ? 'bg-cyan-50 dark:bg-cyan-500/10 border-l-4 border-l-cyan-500'
                        : 'hover:bg-cyan-50/50 dark:hover:bg-cyan-500/5'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {c.department}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Semester {c.semester} {c.is_closed ? '· 🔒' : ''}
                        </p>
                        {c.lastMessage && (
                          <p className="text-xs text-slate-500 truncate mt-0.5 max-w-[160px]">
                            {c.lastMessage.text}
                          </p>
                        )}
                      </div>
                      {c.unreadCount > 0 && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="w-5 h-5 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center"
                        >
                          {c.unreadCount}
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ── Chat window ──────────────────────────────────────────────────── */}
          <div className="flex-1 bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200/60 dark:border-slate-700/50 shadow-xl flex flex-col">

            {/* Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                    {currentUser?.role === 'admin'
                      ? <User className="w-6 h-6 text-white" />
                      : <Shield className="w-6 h-6 text-white" />}
                  </div>
                  <motion.div
                    animate={{ scale: [1, 1.2] }}
                    transition={{ repeat: Infinity, duration: 1, repeatType: 'reverse', type: 'tween' }}
                    className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 border-2 border-white dark:border-slate-800 rounded-full"
                  />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                    {currentUser?.role === 'admin'
                      ? activeChat
                        // BUG FIX: show student_username + department in header
                        ? `${activeChat.student_username} — ${activeChat.department}`
                        : 'Select a student'
                      : 'Admin Support'
                    }
                  </h2>
                  <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <Circle className="w-2 h-2 fill-green-500 text-green-500" />
                    {activeChat
                      ? `Semester ${activeChat.semester} · ${activeChat.is_closed ? '🔒 Closed' : 'Online'}`
                      : 'Online'
                    }
                  </div>
                </div>
              </div>
            </div>

            {/* Empty state when admin hasn't selected a chat */}
            {!activeChatId && currentUser?.role === 'admin' && (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <MessageSquare className="w-16 h-16 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                  <p className="text-slate-500 dark:text-slate-400 text-sm">
                    Select a student from the sidebar to view the conversation
                  </p>
                </div>
              </div>
            )}

            {/* Messages */}
            {activeChatId && (
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messagesLoading && (
                  <div className="flex justify-center pt-8">
                    <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
                <AnimatePresence>
                  {messages.map((msg) => (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 20, x: isMyMessage(msg) ? 20 : -20 }}
                      animate={{ opacity: 1, y: 0, x: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                      className={`flex ${isMyMessage(msg) ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`flex items-start gap-3 max-w-[70%] ${isMyMessage(msg) ? 'flex-row-reverse' : ''}`}>
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: 0.1, type: 'spring', stiffness: 400, damping: 15 }}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            msg.sender === 'admin'
                              ? 'bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400'
                              : 'bg-cyan-100 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400'
                          }`}
                        >
                          {msg.sender === 'admin'
                            ? <Shield className="w-4 h-4" />
                            : <User className="w-4 h-4" />}
                        </motion.div>
                        <div>
                          <motion.div
                            initial={{ scale: 0.9 }}
                            animate={{ scale: 1 }}
                            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                            className={`px-4 py-3 rounded-2xl ${
                              isMyMessage(msg)
                                ? 'bg-gradient-to-br from-cyan-500 to-purple-500 text-white rounded-br-sm'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-bl-sm'
                            }`}
                          >
                            <p className="text-sm">{msg.text}</p>
                            {msg.attachment_url && (
                              <a
                                href={msg.attachment_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs underline opacity-80 flex items-center gap-1 mt-1.5"
                              >
                                📎 {msg.original_filename || 'Attachment'}
                              </a>
                            )}
                          </motion.div>
                          <motion.span
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.2 }}
                            className="text-xs text-slate-500 mt-1 px-1 block"
                          >
                            {new Date(msg.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </motion.span>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  {isTyping && (
                    <motion.div
                      initial={{ opacity: 0, y: 20, x: -20 }}
                      animate={{ opacity: 1, y: 0, x: 0 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                      className="flex items-start gap-3"
                    >
                      <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                        <Shield className="w-4 h-4" />
                      </div>
                      <div className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-700 rounded-bl-sm">
                        <div className="flex gap-1">
                          {[0, 0.2, 0.4].map((delay, i) => (
                            <motion.div
                              key={i}
                              animate={{ y: [0, -6] }}
                              transition={{
                                repeat: Infinity, duration: 0.5, delay,
                                ease: 'easeInOut', repeatType: 'reverse', type: 'tween',
                              }}
                              className="w-2 h-2 bg-slate-400 dark:bg-slate-500 rounded-full"
                            />
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                <div ref={messagesEndRef} />
              </div>
            )}

            {/* Input bar */}
            {activeChatId && (
              <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50">
                {activeChat?.is_closed ? (
                  <p className="text-center text-sm text-slate-400 dark:text-slate-500 py-2">
                    🔒 This chat is closed.
                  </p>
                ) : (
                  <div className="flex items-end gap-3">
                    <div className="flex gap-2">
                      <button className="w-10 h-10 rounded-lg bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 flex items-center justify-center transition-colors">
                        <Paperclip className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                      </button>
                      <button className="w-10 h-10 rounded-lg bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 flex items-center justify-center transition-colors">
                        <Smile className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                      </button>
                    </div>
                    <textarea
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSend();
                        }
                      }}
                      placeholder="Type your message…"
                      rows={1}
                      className="flex-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600/50 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 resize-none"
                    />
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleSend}
                      disabled={!newMessage.trim() || isSending}
                      className="w-12 h-12 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-500 text-white flex items-center justify-center disabled:opacity-50 shadow-md hover:shadow-lg transition-all"
                    >
                      <Send className="w-5 h-5" />
                    </motion.button>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}