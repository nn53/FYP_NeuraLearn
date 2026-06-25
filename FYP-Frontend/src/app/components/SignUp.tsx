import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Brain,
  Mail,
  Lock,
  User,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Shield,
  ArrowLeft,
  Eye,
  EyeOff,
  X,
  Plus,
  AlertCircle,
  Award,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";

interface SignUpProps {
  onNavigate: (page: string) => void;
}

export default function SignUp({ onNavigate }: SignUpProps) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    department: "",
    role: "student" as "student" | "admin",
    specialization: "",
    semester: "",
  });
  const [courses, setCourses]               = useState<string[]>([]);
  const [courseInput, setCourseInput]       = useState("");
  const [currentStep, setCurrentStep]       = useState(1);
  const [errors, setErrors]                 = useState<any>({});
  const [showPassword, setShowPassword]     = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const { register, isLoading, clearError } = useAuthStore();

  const isAdmin   = formData.role === "admin";

  const departments = [
    "Computer Science",
    "Software Engineering",
  ];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: "" });
  };

  const setField = (key: string, value: string) => {
    setFormData((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e: any) => ({ ...e, [key]: "" }));
  };

  // ── Validation ──────────────────────────────────────────────────────────────
  const validateStep1 = () => {
    const errs: any = {};

    // Allow spaces in name — only reject if empty after trimming
    if (!formData.name.trim()) errs.name = "Name is required";

    if (!formData.email.trim()) {
      errs.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errs.email = "Please enter a valid email address";
    }

    // Semester only required for students
    if (!isAdmin && !formData.semester.trim())
      errs.semester = "Semester is required";

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = () => {
    const errs: any = {};
    if (!formData.password) {
      errs.password = "Password is required";
    } else if (formData.password.length < 8) {
      errs.password = "Password must be at least 8 characters";
    }
    if (formData.password !== formData.confirmPassword) {
      errs.confirmPassword = "Passwords do not match";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (currentStep === 1 && validateStep1()) setCurrentStep(2);
  };

  // ── Submit ──────────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep2()) return;

    clearError();

    try {
      await register(
        formData.name.trim(),
        formData.email.trim(),
        formData.password,
        formData.role
      );
      onNavigate("login");
    } catch (err: any) {
      const data = err.response?.data;
      if (data) {
        const mapped: any = {};
        if (data.username)
          mapped.name = Array.isArray(data.username) ? data.username[0] : data.username;
        if (data.email)
          mapped.email = Array.isArray(data.email) ? data.email[0] : data.email;
        if (data.password)
          mapped.password = Array.isArray(data.password) ? data.password[0] : data.password;
        if (data.detail) mapped.general = data.detail;
        setErrors(mapped);
        if (mapped.name || mapped.email) setCurrentStep(1);
      }
    }
  };

  // ── Course helpers ──────────────────────────────────────────────────────────
  const addCourse = () => {
    const val = courseInput.trim();
    if (val && !courses.includes(val)) setCourses((prev) => [...prev, val]);
    setCourseInput("");
  };

  const removeCourse = (c: string) =>
    setCourses((prev) => prev.filter((x) => x !== c));

  // ── Password requirements ───────────────────────────────────────────────────
  const passwordRequirements = [
    { label: "At least 8 characters",    met: formData.password.length >= 8 },
    { label: "Contains uppercase letter", met: /[A-Z]/.test(formData.password) },
    { label: "Contains lowercase letter", met: /[a-z]/.test(formData.password) },
    { label: "Contains number",           met: /[0-9]/.test(formData.password) },
  ];

  const inputCls = (field: string) =>
    `w-full bg-slate-900/50 border ${
      errors[field] ? "border-red-500" : "border-slate-600/50"
    } rounded-lg pl-12 pr-4 py-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all`;

  const ErrorMsg = ({ field }: { field: string }) =>
    errors[field] ? (
      <motion.p
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-red-400 text-sm mt-1 flex items-center gap-1"
      >
        <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" /> {errors[field]}
      </motion.p>
    ) : null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-slate-100/50 to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4 relative">

      {/* Back Button */}
      <motion.button
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
        whileHover={{ x: -3 }}
        onClick={() => onNavigate("home")}
        className="absolute top-6 left-6 flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors group z-20"
      >
        <motion.span
          className="inline-flex items-center gap-2"
          whileHover={{ gap: "10px" }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
        >
          <ArrowLeft className="w-5 h-5 transition-transform group-hover:-translate-x-1" />
          <span className="font-medium relative after:absolute after:bottom-0 after:left-0 after:w-0 after:h-[1.5px] after:bg-cyan-500 after:transition-all after:duration-300 group-hover:after:w-full">
            Back to Home
          </span>
        </motion.span>
      </motion.button>

      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          animate={{ scale: [1, 1.2], rotate: [0, 90] }}
          transition={{ duration: 10, repeat: Infinity, ease: "linear", repeatType: "reverse" }}
          className="absolute top-1/4 -right-40 w-96 h-96 bg-cyan-500/20 dark:bg-cyan-500/10 rounded-full blur-3xl"
        />
        <motion.div
          animate={{ scale: [1, 1.3], rotate: [0, -90] }}
          transition={{ duration: 12.5, repeat: Infinity, ease: "linear", repeatType: "reverse" }}
          className="absolute bottom-1/4 -left-40 w-96 h-96 bg-purple-500/20 dark:bg-purple-500/10 rounded-full blur-3xl"
        />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.button
            onClick={() => onNavigate("home")}
            initial={{ rotate: -180, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="inline-block mb-4"
          >
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-full blur-xl opacity-50" />
              <Brain className="w-16 h-16 text-cyan-400 relative" />
            </div>
          </motion.button>
          <motion.h1
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-3xl font-semibold text-slate-900 dark:text-slate-100 mb-2"
          >
            Create Your Account
          </motion.h1>
          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-slate-600 dark:text-slate-400"
          >
            Start your smarter learning journey today
          </motion.p>
        </div>

        {/* Progress Indicator */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mb-8"
        >
          <div className="flex items-center justify-center gap-2">
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm ${currentStep >= 1 ? "bg-gradient-to-r from-cyan-500 to-purple-500" : "bg-slate-700"}`}>
                {currentStep > 1 ? <CheckCircle2 className="w-5 h-5 text-white" /> : "1"}
              </div>
              <span className="text-slate-400 text-sm">Personal Info</span>
            </div>
            <div className={`w-12 h-0.5 ${currentStep >= 2 ? "bg-gradient-to-r from-cyan-500 to-purple-500" : "bg-slate-700"}`} />
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm ${currentStep >= 2 ? "bg-gradient-to-r from-cyan-500 to-purple-500" : "bg-slate-700"}`}>
                2
              </div>
              <span className="text-slate-400 text-sm">Security</span>
            </div>
          </div>
        </motion.div>

        {/* Form Card */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-8 shadow-[0_8px_30px_rgba(0,0,0,0.06)] dark:shadow-2xl"
        >
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <AnimatePresence mode="wait">

              {/* ── STEP 1 ── */}
              {currentStep === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-5"
                >
                  {/* Role selector */}
                  <div>
                    <label className="block text-slate-300 mb-2">I am a…</label>
                    <div className="grid grid-cols-2 gap-2">
                      {([
                        { id: "student", Icon: GraduationCap, label: "Student", border: "border-cyan-500",   bg: "bg-cyan-500/10",   text: "text-cyan-400"   },
                        { id: "admin",   Icon: Shield,        label: "Admin",   border: "border-purple-500", bg: "bg-purple-500/10", text: "text-purple-400" },
                      ] as const).map((r) => (
                        <motion.button
                          key={r.id}
                          type="button"
                          onClick={() => setField("role", r.id)}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className={`relative p-3 rounded-xl border-2 transition-all ${
                            formData.role === r.id
                              ? `${r.border} ${r.bg} shadow-sm`
                              : "border-slate-600/50 bg-slate-900/30"
                          }`}
                        >
                          <r.Icon className={`w-5 h-5 mx-auto mb-1.5 ${formData.role === r.id ? r.text : "text-slate-500"}`} />
                          <div className={`text-xs font-medium ${formData.role === r.id ? r.text : "text-slate-400"}`}>
                            {r.label}
                          </div>
                          {formData.role === r.id && (
                            <motion.div
                              layoutId="signupRoleIndicator"
                              className={`absolute inset-0 rounded-xl border-2 ${r.border}`}
                            />
                          )}
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  {/* Full Name — spaces allowed, only empty-after-trim is invalid */}
                  <div>
                    <label className="block text-slate-300 mb-2">
                      Full Name <span className="text-red-400 text-xs">*</span>
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        className={inputCls("name")}
                        placeholder="Enter your full name"
                        autoComplete="name"
                      />
                    </div>
                    <ErrorMsg field="name" />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-slate-300 mb-2">
                      Email Address <span className="text-red-400 text-xs">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        className={inputCls("email")}
                        placeholder="your@email.com"
                        autoComplete="email"
                      />
                    </div>
                    <ErrorMsg field="email" />
                  </div>

                  {/* ── Student-only fields ── */}
                  <AnimatePresence>
                    {!isAdmin && (
                      <motion.div
                        key="student-fields"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25 }}
                        className="space-y-5 overflow-hidden"
                      >
                        {/* Department */}
                        <div>
                          <label className="block text-slate-300 mb-2">
                            Department{" "}
                            <span className="text-slate-500 text-xs">(optional)</span>
                          </label>
                          <div className="relative">
                            <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                            <select
                              name="department"
                              value={formData.department}
                              onChange={(e) => setField("department", e.target.value)}
                              className="w-full bg-slate-900/50 border border-slate-600/50 rounded-lg pl-12 pr-4 py-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all"
                            >
                              <option value="">Select your department</option>
                              {departments.map((d) => (
                                <option key={d} value={d}>{d}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Semester */}
                        <div>
                          <label className="block text-slate-300 mb-2">
                            Semester <span className="text-red-400 text-xs">*</span>
                          </label>
                          <div className="relative">
                            <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                            <select
                              name="semester"
                              value={formData.semester}
                              onChange={(e) => setField("semester", e.target.value)}
                              className={`w-full bg-slate-900/50 border ${
                                errors.semester ? "border-red-500" : "border-slate-600/50"
                              } rounded-lg pl-12 pr-4 py-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all`}
                            >
                              <option value="">Select your semester</option>
                              {["Semester 1","Semester 2","Semester 3","Semester 4",
                                "Semester 5","Semester 6","Semester 7","Semester 8"].map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                          </div>
                          <ErrorMsg field="semester" />
                        </div>

                        {/* Courses */}
                        <div>
                          <label className="block text-slate-300 mb-2">
                            Courses{" "}
                            <span className="text-slate-500 text-xs">(optional)</span>
                          </label>
                          <div className="w-full bg-slate-900/50 border border-slate-600/50 rounded-lg p-3 focus-within:ring-2 focus-within:ring-cyan-500/50 focus-within:border-cyan-500/50 transition-all">
                            {courses.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mb-2">
                                <AnimatePresence>
                                  {courses.map((c) => (
                                    <motion.span
                                      key={c}
                                      initial={{ opacity: 0, scale: 0.8 }}
                                      animate={{ opacity: 1, scale: 1 }}
                                      exit={{ opacity: 0, scale: 0.8 }}
                                      className="flex items-center gap-1 px-2.5 py-1 bg-cyan-500/20 text-cyan-400 rounded-full text-xs"
                                    >
                                      {c}
                                      <button
                                        type="button"
                                        onClick={() => removeCourse(c)}
                                        className="hover:text-red-400 transition-colors ml-0.5"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                    </motion.span>
                                  ))}
                                </AnimatePresence>
                              </div>
                            )}
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={courseInput}
                                onChange={(e) => setCourseInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === ",") {
                                    e.preventDefault();
                                    addCourse();
                                  }
                                }}
                                placeholder="Type course name and press Enter…"
                                className="flex-1 bg-transparent text-slate-100 placeholder-slate-500 text-sm focus:outline-none"
                              />
                              {courseInput.trim() && (
                                <motion.button
                                  type="button"
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={addCourse}
                                  className="w-6 h-6 rounded-full bg-cyan-500/30 text-cyan-400 flex items-center justify-center hover:bg-cyan-500/50 transition-colors flex-shrink-0"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </motion.button>
                              )}
                            </div>
                          </div>
                          <p className="text-slate-500 text-xs mt-1">
                            Press Enter or comma to add each course
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <motion.button
                    type="button"
                    onClick={handleNext}
                    whileHover={{ scale: 1.02, boxShadow: "0 8px 24px rgba(6,182,212,0.3)" }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full bg-gradient-to-r from-cyan-500 to-purple-500 text-white py-3 rounded-lg transition-all shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 flex items-center justify-center gap-2"
                  >
                    Continue <ArrowRight className="w-5 h-5" />
                  </motion.button>
                </motion.div>
              )}

              {/* ── STEP 2 ── */}
              {currentStep === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-5"
                >
                  {/* Password */}
                  <div>
                    <label className="block text-slate-300 mb-2">
                      Password <span className="text-red-400 text-xs">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        className={`w-full bg-slate-900/50 border ${
                          errors.password ? "border-red-500" : "border-slate-600/50"
                        } rounded-lg pl-12 pr-12 py-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all duration-200`}
                        placeholder="Create a strong password"
                        autoComplete="new-password"
                      />
                      <motion.button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        whileHover={{ scale: 1.15 }}
                        whileTap={{ scale: 0.9 }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-cyan-400 transition-colors duration-200 focus:outline-none"
                      >
                        <motion.span
                          key={showPassword ? "eye-off-pw" : "eye-pw"}
                          initial={{ opacity: 0, scale: 0.7, rotate: -10 }}
                          animate={{ opacity: 1, scale: 1, rotate: 0 }}
                          exit={{ opacity: 0, scale: 0.7, rotate: 10 }}
                          transition={{ duration: 0.18 }}
                          className="inline-flex"
                        >
                          {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </motion.span>
                      </motion.button>
                    </div>
                    <ErrorMsg field="password" />
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className="block text-slate-300 mb-2">
                      Confirm Password <span className="text-red-400 text-xs">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        className={`w-full bg-slate-900/50 border ${
                          errors.confirmPassword ? "border-red-500" : "border-slate-600/50"
                        } rounded-lg pl-12 pr-12 py-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all duration-200`}
                        placeholder="Confirm your password"
                        autoComplete="new-password"
                      />
                      <motion.button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        whileHover={{ scale: 1.15 }}
                        whileTap={{ scale: 0.9 }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-cyan-400 transition-colors duration-200 focus:outline-none"
                      >
                        <motion.span
                          key={showConfirmPassword ? "eye-off-cpw" : "eye-cpw"}
                          initial={{ opacity: 0, scale: 0.7, rotate: -10 }}
                          animate={{ opacity: 1, scale: 1, rotate: 0 }}
                          exit={{ opacity: 0, scale: 0.7, rotate: 10 }}
                          transition={{ duration: 0.18 }}
                          className="inline-flex"
                        >
                          {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </motion.span>
                      </motion.button>
                    </div>
                    <ErrorMsg field="confirmPassword" />
                  </div>

                  {/* Password requirements */}
                  {formData.password && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="bg-slate-900/50 border border-slate-700/50 rounded-lg p-4"
                    >
                      <p className="text-slate-300 text-sm mb-2">Password must contain:</p>
                      <div className="space-y-1">
                        {passwordRequirements.map((req, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <CheckCircle2 className={`w-4 h-4 ${req.met ? "text-green-400" : "text-slate-600"}`} />
                            <span className={`text-sm ${req.met ? "text-green-400" : "text-slate-500"}`}>
                              {req.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {/* General error */}
                  <AnimatePresence>
                    {errors.general && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-2 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm"
                      >
                        <AlertCircle className="w-4 h-4 flex-shrink-0" /> {errors.general}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="flex gap-4">
                    <motion.button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="flex-1 bg-slate-700 text-slate-300 py-3 rounded-lg transition-all hover:bg-slate-600"
                    >
                      Back
                    </motion.button>
                    <motion.button
                      type="submit"
                      disabled={isLoading}
                      whileHover={!isLoading ? { scale: 1.02, boxShadow: "0 8px 24px rgba(6,182,212,0.3)" } : {}}
                      whileTap={!isLoading ? { scale: 0.98 } : {}}
                      className="flex-1 bg-gradient-to-r from-cyan-500 to-purple-500 text-white py-3 rounded-lg transition-all shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {isLoading ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                          </svg>
                          Creating account...
                        </span>
                      ) : (
                        "Create Account"
                      )}
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>

          {/* Sign in link */}
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => onNavigate("login")}
              className="text-slate-400 hover:text-cyan-400 transition-colors text-sm"
            >
              Already have an account?{" "}
              <span className="text-cyan-400 font-medium">Sign in</span>
            </button>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}