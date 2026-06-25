// src/app/App.tsx
import { useState, useEffect, type ComponentType } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Toaster } from "sonner";
import { ThemeProvider } from "./context/ThemeContext";
import { useAuthStore } from "../store/authStore";
import { useSavedContentStore } from "../store/savedContentStore"; // ← added

// Public Pages
import Header from "./components/Header";
import Home from "./components/Home";
import About from "./components/About";
import Contact from "./components/Contact";
import Login from "./components/Login";
import SignUp from "./components/SignUp";
import Footer from "./components/Footer";
import ForgotPassword from "./components/ForgotPassword";
import ResetPassword from "./components/ResetPassword";

type NavigationProps = { onNavigate: (page: string) => void };
const HomePage = Home as ComponentType<NavigationProps>;
const ContactPage = Contact as ComponentType<NavigationProps>;

// Student Pages
import Dashboard from "./components/Dashboard";
import Profile from "./components/Profile";
import PDFUpload from "./components/PDFUpload";
import Chatbot from "./components/Chatbot";
import VideoRecommendations from "./components/VideoRecommendations";
import Summaries from "./components/Summaries";
import Flashcards from "./components/Flashcards";
import Quizzes from "./components/Quizzes";
import PastPapers from "./components/PastPapers";
import Analytics from "./components/Analytics";
import Onboarding from "./components/Onboarding";
import Sidebar from "./components/Sidebar";
import SavedContent from "./components/SavedContent";
import Notifications from "./components/Notifications";
import Chat from "./components/Chat";
import Reviews from "./components/Reviews";

// Admin Pages
import AdminPanel from "./components/AdminPanel";
import AdminOnboarding from "./components/AdminOnboarding";
import AdminSidebar from "./components/AdminSidebar";
import AdminProfile from "./components/AdminProfile";
import AdminAnalytics from "./components/AdminAnalytics";
import AdminAIAssistant from "./components/AdminAIAssistant";


export default function App() {
  // ── Auth state from Zustand ─────────────────────────────────────────────────
  const { user, isAuthenticated, logout } = useAuthStore();

  // ── Saved content store — preload count for sidebar badge ───────────────────
  const fetchSavedContent = useSavedContentStore((s) => s.fetchSavedContent);
  const resetSavedContent = useSavedContentStore((s) => s.reset);

  // ── Local UI state ──────────────────────────────────────────────────────────
  const [currentPage, setCurrentPage] = useState("home");
  const [showOnboarding, setShowOnboarding] = useState(() => {
    return localStorage.getItem('admin_onboarding_complete') !== 'true';
  });

  // ── Restore correct page on session resume (runs once on mount) ─────────────
  useEffect(() => {
    if (isAuthenticated && user) {
      setCurrentPage(user.role === "admin" ? "admin" : "dashboard");
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Preload saved content when student authenticates ────────────────────────
  useEffect(() => {
    if (isAuthenticated && user?.role === "student") {
      fetchSavedContent("all"); // populates totalCount for sidebar badge
    }
  }, [isAuthenticated, user?.role, fetchSavedContent]);

  // ── Watch for new logins to trigger onboarding + redirect ───────────────────
  useEffect(() => {
    if (isAuthenticated && user) {
      setCurrentPage(user.role === "admin" ? "admin" : "dashboard");
      if (localStorage.getItem('admin_onboarding_complete') !== 'true') {
        setShowOnboarding(true);
      }
    }
  }, [isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  // useEffect to handle email link on page load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("page") === "reset-password") {
      setCurrentPage("reset-password");
    }
  }, []);

  // ── Logout ──────────────────────────────────────────────────────────────────
  const handleLogout = () => {
    logout(); // clears auth store + localStorage tokens
    resetSavedContent(); // clear saved items from memory on logout
    setCurrentPage("home");
    setShowOnboarding(false);
  };

  // ── Navigation helpers ──────────────────────────────────────────────────────
  const navigateTo = (page: string) => setCurrentPage(page);
  const handleOnboardingComplete = () => {
    localStorage.setItem('admin_onboarding_complete', 'true');
    setShowOnboarding(false);
  };

  // ── Page group membership ───────────────────────────────────────────────────
  const publicPages = [
    "home",
    "about",
    "contact",
    "login",
    "signup",
    "forgot-password",
    "reset-password",
  ];

  const isPublicPage = publicPages.includes(currentPage);

  // ── Public page renderer ────────────────────────────────────────────────────
  const renderPublicPage = () => {
    switch (currentPage) {
      case "home":
        return <HomePage onNavigate={navigateTo} />;
      case "about":
        return <About />;
      case "contact":
        return <ContactPage onNavigate={navigateTo} />;
      case "login":
        return <Login onNavigate={navigateTo} />;
      case "signup":
        return <SignUp onNavigate={navigateTo} />;
      case "forgot-password":
        return <ForgotPassword onNavigate={navigateTo} />;
      case "reset-password":
        return <ResetPassword onNavigate={navigateTo} />;
      default:
        return <HomePage onNavigate={navigateTo} />;
    }
  };

  // ── Student page renderer ───────────────────────────────────────────────────
  const renderStudentPage = () => {
    switch (currentPage) {
      case "dashboard":
        return <Dashboard user={user} />;
      case "profile":
        return <Profile />;
      case "upload":
        return <PDFUpload />;
      case "chatbot":
        return <Chatbot />;
      case "videos":
        return <VideoRecommendations />;
      case "summaries":
        return <Summaries />;
      case "flashcards":
        return <Flashcards />;
      case "quizzes":
        return <Quizzes />;
      case "papers":
        return <PastPapers />;
      case "analytics":
        return <Analytics />;
      case "saved":
        return <SavedContent />;
      case "notifications":
        return <Notifications user={user} />;
      case "chat":
        return <Chat user={user} />;
      case "reviews":
        return <Reviews user={user} />;
      default:
        return <Dashboard user={user} />;
    }
  };

  // ── Admin page renderer ─────────────────────────────────────────────────────
  const renderAdminPage = () => {
    if (currentPage === "admin-profile") {
      return <AdminProfile />;
    }

    return (
      <AdminPanel currentTab={currentPage} setCurrentPage={setCurrentPage} />
    );
  };

  // ── Main render ─────────────────────────────────────────────────────────────
  return (
    <ThemeProvider>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100/30 to-slate-50 dark:bg-gradient-to-br dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <Toaster position="top-right" richColors />

        {/* ── Public Pages ── */}
        {!isAuthenticated && isPublicPage && (
          <>
            {currentPage !== "login" && currentPage !== "signup" && (
              <Header onNavigate={navigateTo} currentPage={currentPage} />
            )}
            <main>{renderPublicPage()}</main>
            {currentPage !== "login" && currentPage !== "signup" && (
              <Footer onNavigate={navigateTo} />
            )}
          </>
        )}

        {/* ── Student Dashboard ── */}
        {isAuthenticated && user?.role === "student" && (
          <div className="flex h-screen overflow-hidden bg-gradient-to-br from-slate-50 via-slate-100/30 to-slate-50 dark:bg-gradient-to-br dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
            <Sidebar
              currentPage={currentPage}
              setCurrentPage={setCurrentPage}
              onLogout={handleLogout}
              user={user}
            />
            <main className="flex-1 overflow-y-auto bg-transparent dark:bg-transparent">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentPage}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  {renderStudentPage()}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        )}

        {/* ── Admin Dashboard ── */}
        {isAuthenticated && user?.role === "admin" && (
          <div className="flex h-screen overflow-hidden bg-gradient-to-br from-slate-50 via-slate-100/30 to-slate-50 dark:bg-gradient-to-br dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
            <AdminSidebar
              currentPage={currentPage}
              setCurrentPage={setCurrentPage}
              onLogout={handleLogout}
              user={user}
            />
            <main className="flex-1 overflow-y-auto bg-transparent dark:bg-transparent">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentPage}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  {currentPage === "admin-analytics" ? (
                    <AdminAnalytics />
                  ) : currentPage === "admin-ai" ? (
                    <AdminAIAssistant />
                  ) : (
                    renderAdminPage()
                  )}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        )}

        {/* ── Onboarding overlay ── */}
        <AnimatePresence>
          {showOnboarding &&
            (user?.role === "admin" ? (
              <AdminOnboarding onComplete={handleOnboardingComplete} />
            ) : (
              <Onboarding onComplete={handleOnboardingComplete} />
            ))}
        </AnimatePresence>
      </div>
    </ThemeProvider>
  );
}
