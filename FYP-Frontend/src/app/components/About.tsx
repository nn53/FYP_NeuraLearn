import { motion } from 'motion/react';

import { 
  Brain, 
  Target, 
  Users, 
  Zap, 
  Award, 
  TrendingUp,
  BookOpen,
  Sparkles
} from 'lucide-react';

export default function About() {
  const values = [
    {
      icon: Target,
      title: 'Mission-Driven',
      description: 'Democratizing AI-powered education for every student worldwide.',
    },
    {
      icon: Sparkles,
      title: 'Innovation First',
      description: 'Cutting-edge AI technology that adapts to your learning style.',
    },
    {
      icon: Users,
      title: 'Student-Focused',
      description: 'Built by students, for students. We understand your challenges.',
    },
    {
      icon: Award,
      title: 'Excellence',
      description: 'Committed to delivering the highest quality learning experience.',
    },
  ];

  const benefits = [
    {
      icon: Zap,
      title: 'Save Time',
      description: 'Cut study time in half with AI-powered summaries and smart learning.',
      stat: '50% Faster',
    },
    {
      icon: TrendingUp,
      title: 'Boost Performance',
      description: 'Students see an average grade improvement within weeks.',
      stat: '+15% Grades',
    },
    {
      icon: BookOpen,
      title: 'Learn Smarter',
      description: 'Personalized learning paths that adapt to your needs.',
      stat: '100% Adaptive',
    },
    {
      icon: Brain,
      title: '24/7 AI Tutor',
      description: 'Get instant answers and explanations anytime, anywhere.',
      stat: 'Always Available',
    },
  ];

  const stats = [
    { value: '50,000+', label: 'Active Students' },
    { value: '500+', label: 'Universities' },
    { value: '1M+', label: 'PDFs Processed' },
    { value: '98%', label: 'Satisfaction Rate' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 pt-24 pb-20">
      {/* Hero Section */}
      <section className="px-4 py-20">
        <div className="container mx-auto max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500/10 border border-cyan-500/20 rounded-full mb-6">
              <Brain className="w-4 h-4 text-cyan-400" />
              <span className="text-cyan-400 text-sm">About NeuraLearn</span>
            </div>

            <h1 className="text-5xl lg:text-6xl text-slate-100 mb-6 leading-tight">
              Revolutionizing Education with{' '}
              <span className="bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
                Artificial Intelligence
              </span>
            </h1>

            <p className="text-slate-400 text-lg leading-relaxed max-w-3xl mx-auto">
              NeuraLearn was born from a simple observation: students spend too much time 
              on inefficient study methods. We're on a mission to change that by harnessing 
              the power of AI to make learning faster, smarter, and more effective.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Mission Statement */}
      <section className="px-4 py-20 bg-slate-900/50">
        <div className="container mx-auto max-w-6xl">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <h2 className="text-4xl text-slate-100 mb-6">
                Our Mission
              </h2>
              <p className="text-slate-400 text-lg mb-6 leading-relaxed">
                We believe every student deserves access to world-class learning tools. 
                NeuraLearn combines advanced artificial intelligence with proven educational 
                methodologies to create a personalized learning experience that adapts to 
                each student's unique needs.
              </p>
              <p className="text-slate-400 text-lg leading-relaxed">
                Whether you're preparing for finals, mastering complex subjects, or just 
                trying to study more efficiently, NeuraLearn is your intelligent companion 
                on the journey to academic excellence.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="relative"
            >
              <div className="grid grid-cols-2 gap-4">
                {stats.map((stat, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.9 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 text-center"
                  >
                    <div className="text-3xl bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent mb-2">
                      {stat.value}
                    </div>
                    <div className="text-slate-400">{stat.label}</div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Who It's For */}
      <section className="px-4 py-20">
        <div className="container mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl text-slate-100 mb-4">
              Built For{' '}
              <span className="bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
                Modern Students
              </span>
            </h2>
            <p className="text-slate-400 text-lg max-w-2xl mx-auto">
              Designed specifically for university and college students who want to maximize 
              their learning efficiency
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-6">
            {benefits.map((benefit, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-slate-800/30 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-8 hover:border-cyan-500/50 transition-all group"
              >
                <div className="flex items-start gap-4">
                  <div className="bg-gradient-to-br from-cyan-500/20 to-purple-500/20 w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                    <benefit.icon className="w-7 h-7 text-cyan-400" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-slate-100 text-xl">{benefit.title}</h3>
                      <span className="text-cyan-400 text-sm px-3 py-1 bg-cyan-500/10 rounded-full">
                        {benefit.stat}
                      </span>
                    </div>
                    <p className="text-slate-400">{benefit.description}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="px-4 py-20 bg-slate-900/50">
        <div className="container mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl text-slate-100 mb-4">
              Our Core{' '}
              <span className="bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
                Values
              </span>
            </h2>
            <p className="text-slate-400 text-lg">
              The principles that guide everything we do
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-slate-800/30 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 text-center hover:border-cyan-500/50 transition-all group"
              >
                <div className="bg-gradient-to-br from-cyan-500/20 to-purple-500/20 w-16 h-16 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <value.icon className="w-8 h-8 text-cyan-400" />
                </div>
                <h3 className="text-slate-100 text-lg mb-2">{value.title}</h3>
                <p className="text-slate-400 text-sm">{value.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Vision Statement */}
      <section className="px-4 py-20">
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
              <Brain className="w-16 h-16 text-cyan-400 mx-auto mb-6" />
              <h2 className="text-3xl text-slate-100 mb-4">
                The Future of Learning is Here
              </h2>
              <p className="text-slate-400 text-lg leading-relaxed">
                We're just getting started. Our vision is a world where every student has 
                access to personalized, AI-powered learning that helps them reach their full 
                potential. Join us on this journey to transform education.
              </p>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
