import { motion } from 'motion/react';
import {
  LayoutDashboard,
  Upload,
  MessageSquare,
  Video,
  FileText,
  CreditCard,
  ClipboardList,
  FileStack,
  BarChart3,
  User,
  LogOut,
  Brain,
  Moon,
  Sun,
  Bookmark,
  Bell,
  MessageCircle,
  Star,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface SidebarProps {
  currentPage: string;
  setCurrentPage: (page: string) => void;
  onLogout: () => void;
  user: any;
}

const menuItems = [
  { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { id: 'upload', icon: Upload, label: 'Upload PDF' },
  { id: 'chatbot', icon: MessageSquare, label: 'AI Chatbot' },
  { id: 'videos', icon: Video, label: 'Videos' },
  { id: 'summaries', icon: FileText, label: 'Summaries' },
  { id: 'flashcards', icon: CreditCard, label: 'Flashcards' },
  { id: 'quizzes', icon: ClipboardList, label: 'Quizzes' },
  { id: 'papers', icon: FileStack, label: 'Past Papers' },
  { id: 'saved', icon: Bookmark, label: 'Saved Content' },
  { id: 'notifications', icon: Bell, label: 'Notifications' },
  { id: 'chat', icon: MessageCircle, label: 'Chat Support' },
  { id: 'reviews', icon: Star, label: 'Reviews' },
  { id: 'analytics', icon: BarChart3, label: 'Analytics' },
];

export default function Sidebar({ currentPage, setCurrentPage, onLogout, user }: SidebarProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <aside className="w-64 bg-white dark:bg-slate-900/50 backdrop-blur-xl border-r border-slate-200 dark:border-slate-800/50 flex flex-col shadow-[0_0_15px_rgba(0,0,0,0.03)] dark:shadow-none">
      {/* Header */}
      <div className="p-6 border-b border-slate-200 dark:border-slate-800/50 bg-gradient-to-br from-slate-50 to-white dark:from-transparent dark:to-transparent">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-xl blur-md opacity-40"></div>
            <div className="relative bg-gradient-to-br from-cyan-500 to-purple-500 rounded-xl p-2">
              <Brain className="w-6 h-6 text-white" />
            </div>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">NeuraLearn</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">AI Learning Platform</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {menuItems.map((item) => (
          <motion.button
            key={item.id}
            whileHover={{ x: 4 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setCurrentPage(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
              currentPage === item.id
                ? 'bg-gradient-to-r from-cyan-50 to-purple-50 dark:from-cyan-500/20 dark:to-purple-500/20 text-cyan-700 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-500/30 shadow-[0_2px_8px_rgba(6,182,212,0.15)] dark:shadow-none font-medium'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:shadow-sm dark:hover:shadow-none'
            }`}
          >
            <item.icon className="w-5 h-5 flex-shrink-0" />
            <span className="text-sm">{item.label}</span>
          </motion.button>
        ))}
      </nav>

      {/* Bottom Section */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800/50 space-y-2 bg-gradient-to-t from-slate-50 to-white dark:from-transparent dark:to-transparent">
        {/* Theme Toggle */}
        <motion.button
          whileHover={{ x: 4 }}
          whileTap={{ scale: 0.97 }}
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:shadow-sm dark:hover:shadow-none transition-all duration-200"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-5 h-5" />
              <span className="text-sm">Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="w-5 h-5" />
              <span className="text-sm">Dark Mode</span>
            </>
          )}
        </motion.button>

        {/* Profile Button — avatar + name merged into one clickable item */}
        <motion.button
          whileHover={{ x: 4 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => setCurrentPage('profile')}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
            currentPage === 'profile'
              ? 'bg-gradient-to-r from-cyan-50 to-purple-50 dark:from-cyan-500/20 dark:to-purple-500/20 text-cyan-700 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-500/30 shadow-[0_2px_8px_rgba(6,182,212,0.15)] dark:shadow-none font-medium'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:shadow-sm dark:hover:shadow-none'
          }`}
        >
          <img
            src={user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`}
            alt="profile"
            className="w-8 h-8 rounded-full ring-1 ring-slate-200 dark:ring-slate-600 flex-shrink-0"
          />
          <div className="flex-1 min-w-0 text-left">
            <div className="text-sm font-medium truncate">Profile</div>
            <div className="text-xs truncate opacity-70">
              {user?.username || user?.name || 'My Account'}
            </div>
          </div>
        </motion.button>

        {/* Logout */}
        <motion.button
          whileHover={{ x: 4, scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 hover:shadow-sm dark:hover:shadow-none transition-all duration-200"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-sm">Logout</span>
        </motion.button>
      </div>
    </aside>
  );
}