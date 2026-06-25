import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Brain,
  FileText,
  MessageSquare,
  BarChart3,
  Zap,
  Upload,
  Sparkles,
  ArrowRight,
  BookOpen,
  Target,
  TrendingUp,
  CheckCircle2,
  Star,
  Video,
  Award,
  Quote
} from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';

interface HomeProps {
  onNavigate: (page: string) => void;
}

interface Review {
  id: string;
  studentName: string;
  studentEmail: string;
  rating: number;
  feedback: string;
  timestamp: string;
  approved: boolean;
}

export default function Home({ onNavigate }: HomeProps) {
  const [approvedReviews, setApprovedReviews] = useState<Review[]>([]);

  useEffect(() => {
    const allReviews = localStorage.getItem('allReviews');
    if (allReviews) {
      const reviews: Review[] = JSON.parse(allReviews);
      const approved = reviews.filter(r => r.approved === true);
      setApprovedReviews(approved);
    }
  }, []);
  const features = [
    {
      icon: Brain,
      title: 'AI-Powered Learning',
      description: 'Smart chatbot answers questions and provides personalized learning paths',
    },
    {
      icon: FileText,
      title: 'Auto Summaries',
      description: 'Instantly generate concise summaries from uploaded PDFs and documents',
    },
    {
      icon: Zap,
      title: 'Smart Flashcards',
      description: 'AI creates custom flashcards to reinforce your understanding',
    },
    {
      icon: Video,
      title: 'Video Recommendations',
      description: 'Curated learning videos matched to your curriculum',
    },
    {
      icon: Award,
      title: 'Interactive Quizzes',
      description: 'Test your knowledge with adaptive quizzes and instant feedback',
    },
    {
      icon: BarChart3,
      title: 'Progress Analytics',
      description: 'Track your learning journey with detailed insights and metrics',
    },
  ];

  const steps = [
    {
      number: '01',
      title: 'Upload Your Materials',
      description: 'Import PDFs, notes, or any study content.',
      icon: Upload,
    },
    {
      number: '02',
      title: 'AI Processes & Learns',
      description: 'Our AI analyzes and structures your content.',
      icon: Brain,
    },
    {
      number: '03',
      title: 'Study Smarter',
      description: 'Access summaries, quizzes, and personalized learning.',
      icon: TrendingUp,
    },
  ];

  const stats = [
    { value: '50K+', label: 'Active Students' },
    { value: '95%', label: 'Success Rate' },
    { value: '1M+', label: 'PDFs Processed' },
    { value: '4.9/5', label: 'User Rating' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-32 pb-20 px-4">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <motion.div
            animate={{
              scale: [1, 1.2],
              rotate: [0, 90],
            }}
            transition={{
              duration: 10,
              repeat: Infinity,
              ease: 'linear',
              repeatType: 'reverse',
            }}
            className="absolute -top-40 -right-40 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl"
          />
          <motion.div
            animate={{
              scale: [1, 1.3],
              rotate: [0, -90],
            }}
            transition={{
              duration: 12.5,
              repeat: Infinity,
              ease: 'linear',
              repeatType: 'reverse',
            }}
            className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"
          />
        </div>

        <div className="container mx-auto max-w-6xl relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
            >
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500/10 border border-cyan-500/20 rounded-full mb-6"
              >
                <Zap className="w-4 h-4 text-cyan-400" />
                <span className="text-cyan-400 text-sm">Powered by Advanced AI</span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-5xl lg:text-6xl text-slate-100 mb-6 leading-tight"
              >
                Smarter Exam Prep{' '}
                <span className="bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
                  with AI
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-slate-400 text-lg mb-8 leading-relaxed"
              >
                Transform your study materials into interactive learning experiences. 
                AI-powered summaries, flashcards, quizzes, and personalized assistance 
                designed for modern students.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="flex flex-wrap gap-4"
              >
                <motion.button
                  onClick={() => onNavigate('signup')}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="group px-8 py-4 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-xl shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 transition-all flex items-center gap-2"
                >
                  Get Started Free
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </motion.button>

                <motion.button
                  onClick={() => onNavigate('login')}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-8 py-4 bg-slate-800/50 border border-slate-700 text-slate-300 rounded-xl hover:bg-slate-800 transition-all"
                >
                  Login
                </motion.button>
              </motion.div>

              {/* Stats */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="grid grid-cols-4 gap-4 mt-12"
              >
                {stats.map((stat, index) => (
                  <div key={index} className="text-center">
                    <div className="text-2xl text-cyan-400">{stat.value}</div>
                    <div className="text-slate-500 text-sm">{stat.label}</div>
                  </div>
                ))}
              </motion.div>
            </motion.div>

            {/* Right Content - Image */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative"
            >
              <div className="relative rounded-2xl overflow-hidden shadow-2xl shadow-cyan-500/20">
                <ImageWithFallback
                  src="https://images.unsplash.com/photo-1587147411646-ca28e1ee0b90?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=800"
                  alt="Student using NeuraLearn"
                  className="w-full h-auto"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/20 to-purple-500/20"></div>
              </div>
              
              {/* Floating Cards */}
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="absolute -top-4 -right-4 bg-slate-900/90 backdrop-blur-xl border border-slate-700 rounded-xl p-4 shadow-xl"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-cyan-500/20 p-2 rounded-lg">
                    <Brain className="w-5 h-5 text-cyan-400" />
                  </div>
                  <div>
                    <div className="text-slate-300 text-sm">AI Processing</div>
                    <div className="text-cyan-400">98% Accurate</div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                animate={{ y: [0, 10, 0] }}
                transition={{ duration: 4, repeat: Infinity }}
                className="absolute -bottom-4 -left-4 bg-slate-900/90 backdrop-blur-xl border border-slate-700 rounded-xl p-4 shadow-xl"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-purple-500/20 p-2 rounded-lg">
                    <TrendingUp className="w-5 h-5 text-purple-400" />
                  </div>
                  <div>
                    <div className="text-slate-300 text-sm">Study Time</div>
                    <div className="text-purple-400">-50% Reduced</div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 relative">
        <div className="container mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl text-slate-100 mb-4">
              Everything You Need to{' '}
              <span className="bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
                Excel
              </span>
            </h2>
            <p className="text-slate-400 text-lg max-w-2xl mx-auto">
              Powerful AI tools designed to transform how you study and learn
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5 }}
                className="group bg-slate-800/30 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 hover:border-cyan-500/50 transition-all cursor-pointer"
              >
                <div className="bg-gradient-to-br from-cyan-500/20 to-purple-500/20 w-12 h-12 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <feature.icon className="w-6 h-6 text-cyan-400" />
                </div>
                <h3 className="text-slate-100 text-xl mb-2">{feature.title}</h3>
                <p className="text-slate-400">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-4 bg-slate-900/50">
        <div className="container mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl text-slate-100 mb-4">
              How It <span className="bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">Works</span>
            </h2>
            <p className="text-slate-400 text-lg">Three simple steps to smarter studying</p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {steps.map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.2 }}
                className="relative h-full"
              >
                {/* Connection Line */}
                {index < steps.length - 1 && (
                  null
                )}

                <div className="relative bg-slate-800/50 border border-slate-700/50 rounded-2xl p-8 hover:border-cyan-500/50 transition-all h-full">
                  <div className="absolute -top-4 left-8 bg-gradient-to-r from-cyan-500 to-purple-500 text-white px-4 py-1 rounded-full text-sm">
                    {step.number}
                  </div>
                  
                  <div className="bg-gradient-to-br from-cyan-500/20 to-purple-500/20 w-16 h-16 rounded-2xl flex items-center justify-center mb-6 mt-4">
                    <step.icon className="w-8 h-8 text-cyan-400" />
                  </div>

                  <h3 className="text-slate-100 text-xl mb-3">{step.title}</h3>
                  <p className="text-slate-400">{step.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      {approvedReviews.length > 0 && (
        <section className="py-20 px-4 relative overflow-hidden">
          <div className="container mx-auto max-w-6xl">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-16"
            >
              <h2 className="text-4xl text-slate-100 mb-4">
                What Our Students{' '}
                <span className="bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
                  Say
                </span>
              </h2>
              <p className="text-slate-400 text-lg">Real feedback from learners like you</p>
            </motion.div>

            <div className="relative">
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {approvedReviews.slice(0, 6).map((review, index) => (
                  <motion.div
                    key={review.id}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                    whileHover={{ y: -8, scale: 1.02 }}
                    className="bg-slate-800/40 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 hover:border-cyan-500/50 transition-all cursor-default shadow-lg hover:shadow-cyan-500/20"
                  >
                    {/* Quote Icon */}
                    <div className="mb-4">
                      <Quote className="w-8 h-8 text-cyan-400/40" />
                    </div>

                    {/* Star Rating */}
                    <div className="flex items-center gap-1 mb-4">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-4 h-4 ${
                            star <= review.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </div>

                    {/* Review Text */}
                    <p className="text-slate-300 mb-6 line-clamp-4 leading-relaxed">
                      {review.feedback}
                    </p>

                    {/* Student Info */}
                    <div className="flex items-center gap-3 pt-4 border-t border-slate-700/50">
                      <img
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${review.studentEmail}`}
                        alt={review.studentName}
                        className="w-10 h-10 rounded-full ring-2 ring-cyan-500/30"
                      />
                      <div>
                        <div className="text-slate-200 font-medium">
                          {review.studentName}
                        </div>
                        <div className="text-slate-500 text-sm">
                          NeuraLearn Student
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Show more indicator if there are more than 6 reviews */}
              {approvedReviews.length > 6 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  className="text-center mt-8"
                >
                  <p className="text-slate-400">
                    And {approvedReviews.length - 6} more happy students...
                  </p>
                </motion.div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto max-w-4xl">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative bg-gradient-to-br from-cyan-500/10 to-purple-500/10 border border-cyan-500/20 rounded-3xl p-12 text-center overflow-hidden"
          >
            {/* Background decoration */}
            <div className="absolute inset-0 overflow-hidden">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
                className="absolute -top-20 -right-20 w-40 h-40 bg-cyan-500/20 rounded-full blur-2xl"
              />
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
                className="absolute -bottom-20 -left-20 w-40 h-40 bg-purple-500/20 rounded-full blur-2xl"
              />
            </div>

            <div className="relative z-10">
              <h2 className="text-4xl text-slate-100 mb-4">
                Ready to Transform Your Learning?
              </h2>
              <p className="text-slate-400 text-lg mb-8">
                Join thousands of students already studying smarter with AI
              </p>

              <motion.button
                onClick={() => onNavigate('signup')}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="group px-10 py-4 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-xl shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 transition-all inline-flex items-center gap-2"
              >
                Start Learning Now
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </motion.button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}