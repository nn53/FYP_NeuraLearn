import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  ChevronRight, 
  ChevronLeft, 
  Users, 
  FileText, 
  Brain,
  Award,
  Settings,
  CheckCircle2
} from 'lucide-react';

interface AdminOnboardingProps {
  onComplete: () => void;
}

export default function AdminOnboarding({ onComplete }: AdminOnboardingProps) {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      icon: Users,
      title: 'Welcome, Admin!',
      description: 'As an administrator, you have full control over the NeuraLearn platform. Let\'s take a quick tour of your powerful admin tools.',
      highlight: 'Your dashboard shows real-time stats including total users, active students, PDFs uploaded, and quiz attempts.',
      color: 'cyan',
    },
    {
      icon: Users,
      title: 'User Management',
      description: 'Manage all users from one place. View, edit, delete, and change user roles instantly.',
      highlight: 'You can activate or suspend users, assign departments, and promote students to admins.',
      color: 'purple',
    },
    {
      icon: FileText,
      title: 'Content Management',
      description: 'Upload and organize all learning materials including PDFs, videos, and flashcards.',
      highlight: 'Use AI to automatically generate summaries and flashcards from uploaded content.',
      color: 'pink',
    },
    {
      icon: Award,
      title: 'Quiz Management',
      description: 'Create, edit, and assign quizzes to specific departments. Track student performance and view detailed analytics.',
      highlight: 'Monitor average scores, completion rates, and identify areas where students need more support.',
      color: 'cyan',
    },
    {
      icon: Brain,
      title: 'AI Control Panel',
      description: 'Toggle AI features on/off, set usage limits, and monitor AI-generated content across the platform.',
      highlight: 'Control chatbot availability, auto-summaries, smart flashcards, and quiz generation.',
      color: 'purple',
    },
    {
      icon: Settings,
      title: 'Platform Settings',
      description: 'Manage departments, configure security settings, customize branding, and more.',
      highlight: 'Keep your platform secure with 2FA, email verification, and other security features.',
      color: 'pink',
    },
  ];

  const currentStepData = steps[currentStep];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    onComplete();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        className="bg-slate-900/90 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-8 max-w-2xl w-full shadow-2xl"
      >
        {/* Close Button */}
        <button
          onClick={handleSkip}
          className="absolute top-4 right-4 p-2 hover:bg-slate-800/50 rounded-lg transition-colors"
        >
          <X className="w-5 h-5 text-slate-400" />
        </button>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-slate-400 text-sm">Admin Tutorial</span>
            <span className="text-slate-400 text-sm">
              {currentStep + 1} of {steps.length}
            </span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
              className="h-full bg-gradient-to-r from-cyan-500 to-purple-500"
            />
          </div>
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {/* Icon */}
            <div className="mb-6">
              <div
                className={`w-20 h-20 rounded-2xl flex items-center justify-center mx-auto bg-gradient-to-br ${
                  currentStepData.color === 'cyan'
                    ? 'from-cyan-500/20 to-cyan-600/20'
                    : currentStepData.color === 'purple'
                    ? 'from-purple-500/20 to-purple-600/20'
                    : 'from-pink-500/20 to-pink-600/20'
                }`}
              >
                <currentStepData.icon
                  className={`w-10 h-10 ${
                    currentStepData.color === 'cyan'
                      ? 'text-cyan-400'
                      : currentStepData.color === 'purple'
                      ? 'text-purple-400'
                      : 'text-pink-400'
                  }`}
                />
              </div>
            </div>

            {/* Title */}
            <h2 className="text-3xl text-slate-100 text-center mb-4">
              {currentStepData.title}
            </h2>

            {/* Description */}
            <p className="text-slate-400 text-center mb-6 leading-relaxed">
              {currentStepData.description}
            </p>

            {/* Highlight Box */}
            <div
              className={`p-4 rounded-xl border mb-8 ${
                currentStepData.color === 'cyan'
                  ? 'bg-cyan-500/10 border-cyan-500/30'
                  : currentStepData.color === 'purple'
                  ? 'bg-purple-500/10 border-purple-500/30'
                  : 'bg-pink-500/10 border-pink-500/30'
              }`}
            >
              <div className="flex gap-3">
                <CheckCircle2
                  className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                    currentStepData.color === 'cyan'
                      ? 'text-cyan-400'
                      : currentStepData.color === 'purple'
                      ? 'text-purple-400'
                      : 'text-pink-400'
                  }`}
                />
                <p
                  className={`text-sm ${
                    currentStepData.color === 'cyan'
                      ? 'text-cyan-300'
                      : currentStepData.color === 'purple'
                      ? 'text-purple-300'
                      : 'text-pink-300'
                  }`}
                >
                  {currentStepData.highlight}
                </p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex justify-between items-center">
          <button
            onClick={handlePrev}
            disabled={currentStep === 0}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
              currentStep === 0
                ? 'text-slate-600 cursor-not-allowed'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800/50'
            }`}
          >
            <ChevronLeft className="w-5 h-5" />
            Previous
          </button>

          <div className="flex gap-2">
            {steps.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentStep(index)}
                className={`w-2 h-2 rounded-full transition-all ${
                  index === currentStep
                    ? 'bg-gradient-to-r from-cyan-500 to-purple-500 w-8'
                    : 'bg-slate-700 hover:bg-slate-600'
                }`}
              />
            ))}
          </div>

          {currentStep === steps.length - 1 ? (
            <motion.button
              onClick={handleNext}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-lg shadow-lg shadow-cyan-500/25"
            >
              Get Started
              <CheckCircle2 className="w-5 h-5" />
            </motion.button>
          ) : (
            <button
              onClick={handleNext}
              className="flex items-center gap-2 px-4 py-2 text-slate-300 hover:text-slate-100 hover:bg-slate-800/50 rounded-lg transition-all"
            >
              Next
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Skip Button */}
        <div className="text-center mt-4">
          <button
            onClick={handleSkip}
            className="text-slate-500 hover:text-slate-400 text-sm transition-colors"
          >
            Skip tutorial
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
