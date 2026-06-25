import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  LayoutDashboard,
  Users,
  FileText,
  Award,
  Brain,
  Settings,
  LogOut,
  Shield,
  Moon,
  Sun,
  FileStack,
  BarChart3,
  MessageSquare,
  UserCircle,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface AdminSidebarProps {
  currentPage: string;
  setCurrentPage: (page: string) => void;
  onLogout: () => void;
  user: any;
}

const adminMenuItems = [
  { id: 'admin',            icon: LayoutDashboard, label: 'Dashboard' },
  { id: 'admin-users',      icon: Users,           label: 'User Management' },
  { id: 'admin-content',    icon: FileText,        label: 'Content' },
  { id: 'admin-quizzes',    icon: Award,           label: 'Quizzes' },
  { id: 'admin-papers',     icon: FileStack,       label: 'Past Papers' },
  { id: 'admin-chat',       icon: MessageSquare,   label: 'Student Chat' },
  { id: 'admin-ai',         icon: Brain,           label: 'AI Control' },
  { id: 'admin-analytics',  icon: BarChart3,       label: 'Analytics' },
  { id: 'admin-settings',   icon: Settings,        label: 'Settings' },
];

export default function AdminSidebar({ currentPage, setCurrentPage, onLogout, user }: AdminSidebarProps) {
  const { theme, toggleTheme } = useTheme();
  const [chatUnread, setChatUnread] = useState(0);

  // Poll unread count every 4 s
  useEffect(() => {
    const update = () => {
      const raw = localStorage.getItem('adminStudentChats');
      if (!raw) return;
      try {
        const chats = JSON.parse(raw);
        const total = chats.reduce((s: number, c: any) => s + (c.unreadCount || 0), 0);
        setChatUnread(total);
      } catch {}
    };
    update();
    const interval = setInterval(update, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <aside className="w-64 bg-white dark:bg-slate-900/50 backdrop-blur-xl border-r border-slate-200 dark:border-slate-800/50 flex flex-col shadow-[0_0_15px_rgba(0,0,0,0.03)] dark:shadow-none">
      <div className="p-6 border-b border-slate-200 dark:border-slate-800/50 bg-gradient-to-br from-slate-50 to-white dark:from-transparent dark:to-transparent">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg blur-md opacity-50"></div>
            <Shield className="w-8 h-8 text-purple-600 dark:text-purple-400 relative" />
          </div>
          <div>
            <h2 className="text-slate-900 dark:text-slate-100 font-semibold">Admin Panel</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Management Console</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {adminMenuItems.map((item) => (
          <motion.button
            key={item.id}
            whileHover={{ x: 4 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setCurrentPage(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              currentPage === item.id
                ? 'bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-500/20 dark:to-pink-500/20 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-500/30 shadow-[0_2px_8px_rgba(147,51,234,0.15)] dark:shadow-none font-medium'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:shadow-sm dark:hover:shadow-none'
            }`}
          >
            <item.icon className="w-5 h-5 flex-shrink-0" />
            <span className="flex-1 text-left">{item.label}</span>
            {item.id === 'admin-chat' && chatUnread > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="min-w-[1.25rem] h-5 px-1.5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center"
              >
                {chatUnread}
              </motion.span>
            )}
          </motion.button>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800/50 space-y-2 bg-gradient-to-t from-slate-50 to-white dark:from-transparent dark:to-transparent">
        {/* Theme Toggle */}
        <motion.button
          whileHover={{ x: 4 }}
          whileTap={{ scale: 0.98 }}
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:shadow-sm dark:hover:shadow-none transition-all"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-5 h-5" />
              <span>Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="w-5 h-5" />
              <span>Dark Mode</span>
            </>
          )}
        </motion.button>

        {/* User Profile — clickable to go to admin-profile */}
        <motion.button
          whileHover={{ x: 2 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setCurrentPage('admin-profile')}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-left ${
            currentPage === 'admin-profile'
              ? 'bg-purple-50 dark:bg-purple-500/20 border border-purple-200 dark:border-purple-500/30'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800/50'
          }`}
        >
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-semibold flex-shrink-0 overflow-hidden">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              user?.name?.[0] || 'A'
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className={`text-sm truncate ${currentPage === 'admin-profile' ? 'text-purple-700 dark:text-purple-300 font-medium' : 'text-slate-900 dark:text-slate-100'}`}>{user?.name || 'Admin'}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
              <Shield className="w-3 h-3" /> Administrator
            </div>
          </div>
          <UserCircle className={`w-4 h-4 flex-shrink-0 ${currentPage === 'admin-profile' ? 'text-purple-500' : 'text-slate-400'}`} />
        </motion.button>

        {/* Logout */}
        <motion.button
          whileHover={{ x: 4 }}
          whileTap={{ scale: 0.98 }}
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all"
        >
          <LogOut className="w-5 h-5" />
          <span>Logout</span>
        </motion.button>
      </div>
    </aside>
  );
}