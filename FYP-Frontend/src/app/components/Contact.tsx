// ============================================================
// Contact.tsx — EmailJS Integration
// ============================================================
// SETUP (one-time):
//   npm install @emailjs/browser
//
// Create a .env file in your project root with:
//   VITE_EMAILJS_SERVICE_ID=service_xxxxxxx
//   VITE_EMAILJS_TEMPLATE_ID=template_xxxxxxx
//   VITE_EMAILJS_PUBLIC_KEY=your_public_key
//
// EmailJS Template Variables (must match input `name` attrs):
//   {{from_name}}    → sender's name
//   {{from_email}}   → sender's email
//   {{subject}}      → subject
//   {{message}}      → message body
//   {{to_name}}      → your name (set as constant in template or pass it)
// ============================================================

import { useState, useRef } from 'react';
import { motion } from 'motion/react';
import emailjs from '@emailjs/browser';
import {
  Mail,
  MessageSquare,
  Send,
  MapPin,
  Phone,
  CheckCircle2,
  User,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';

// ── Read credentials from .env ────────────────────────────────
const EMAILJS_SERVICE_ID  = import.meta.env.VITE_EMAILJS_SERVICE_ID  as string;
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID as string;
const EMAILJS_PUBLIC_KEY  = import.meta.env.VITE_EMAILJS_PUBLIC_KEY  as string;

// ── Types ─────────────────────────────────────────────────────
interface FormData {
  from_name: string;
  from_email: string;
  subject: string;
  message: string;
}

type SubmitStatus = 'idle' | 'sending' | 'success' | 'error';

// ── Component ─────────────────────────────────────────────────
export default function Contact() {
  const formRef = useRef<HTMLFormElement>(null);

  const [formData, setFormData] = useState<FormData>({
    from_name: '',
    from_email: '',
    subject: '',
    message: '',
  });

  const [status, setStatus] = useState<SubmitStatus>('idle');
  const [errorMsg, setErrorMsg] = useState<string>('');

  // ── Handlers ───────────────────────────────────────────────
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    // Clear error when user starts typing again
    if (status === 'error') setStatus('idle');
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!formRef.current) return;

    // Guard: ensure env vars are configured
    if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY) {
      setErrorMsg(
        'EmailJS is not configured. Add VITE_EMAILJS_* variables to your .env file.'
      );
      setStatus('error');
      return;
    }

    setStatus('sending');
    setErrorMsg('');

    try {
      await emailjs.sendForm(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        formRef.current,
        EMAILJS_PUBLIC_KEY
      );

      setStatus('success');
      toast.success("Message sent! We'll get back to you soon.");

      // Reset form after 3 s
      setTimeout(() => {
        setFormData({ from_name: '', from_email: '', subject: '', message: '' });
        setStatus('idle');
      }, 3000);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to send message.';
      setErrorMsg(message);
      setStatus('error');
      toast.error('Something went wrong. Please try again.');
    }
  };

  // ── Static data ────────────────────────────────────────────
  const contactInfo = [
    {
      icon: Mail,
      title: 'Email',
      value: 'support@neuralearn.com',
      link: 'mailto:support@neuralearn.com',
    },
    {
      icon: Phone,
      title: 'Phone',
      value: '+1 (555) 123-4567',
      link: 'tel:+15551234567',
    },
    {
      icon: MapPin,
      title: 'Office',
      value: 'San Francisco, CA',
      link: null,
    },
  ];

  const faqs = [
    {
      question: 'How does the AI chatbot work?',
      answer:
        'Our AI analyzes your uploaded content and provides contextual answers to your questions.',
    },
    {
      question: 'Is my data secure?',
      answer:
        'Yes, we use enterprise-grade encryption to protect all your study materials and personal information.',
    },
    {
      question: 'Can I use it for free?',
      answer:
        'We offer a free plan with basic features. Premium plans unlock advanced AI capabilities.',
    },
    {
      question: 'What file types are supported?',
      answer:
        'We support PDF, DOCX, TXT, and most common document formats.',
    },
  ];

  // ── Derived UI helpers ─────────────────────────────────────
  const isSending = status === 'sending';
  const isSuccess = status === 'success';
  const isDisabled = isSending || isSuccess;

  const buttonContent = () => {
    if (isSending) {
      return (
        <>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
          />
          Sending…
        </>
      );
    }
    if (isSuccess) {
      return (
        <>
          <CheckCircle2 className="w-5 h-5" />
          Message Sent!
        </>
      );
    }
    return (
      <>
        Send Message
        <Send className="w-5 h-5" />
      </>
    );
  };

  // ── Render ─────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 pt-24 pb-20">
      <div className="container mx-auto max-w-6xl px-4">

        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500/10 border border-cyan-500/20 rounded-full mb-6">
            <MessageSquare className="w-4 h-4 text-cyan-400" />
            <span className="text-cyan-400 text-sm">Get in Touch</span>
          </div>

          <h1 className="text-5xl lg:text-6xl text-slate-100 mb-6 leading-tight">
            Contact{' '}
            <span className="bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
              Our Team
            </span>
          </h1>

          <p className="text-slate-400 text-lg max-w-2xl mx-auto">
            Have questions? We're here to help. Send us a message and we'll
            respond as soon as possible.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-8 mb-20">

          {/* ── Contact Form ── */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="lg:col-span-2"
          >
            <div className="bg-slate-800/30 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-8">
              <h2 className="text-slate-100 text-2xl mb-6">
                Send us a Message
              </h2>

              {/* Error banner */}
              {status === 'error' && errorMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-start gap-3 mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm"
                >
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </motion.div>
              )}

              {/*
               * IMPORTANT: `name` attributes on inputs MUST match your
               * EmailJS template variables exactly:
               *   from_name, from_email, subject, message
               */}
              <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Name */}
                  <div>
                    <label htmlFor="from_name" className="block text-slate-300 mb-2">
                      Your Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                      <input
                        id="from_name"
                        type="text"
                        name="from_name"           // ← EmailJS template var
                        value={formData.from_name}
                        onChange={handleChange}
                        required
                        disabled={isDisabled}
                        className="w-full bg-slate-900/50 border border-slate-600/50 rounded-lg pl-12 pr-4 py-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        placeholder="John Doe"
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label htmlFor="from_email" className="block text-slate-300 mb-2">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                      <input
                        id="from_email"
                        type="email"
                        name="from_email"          // ← EmailJS template var
                        value={formData.from_email}
                        onChange={handleChange}
                        required
                        disabled={isDisabled}
                        className="w-full bg-slate-900/50 border border-slate-600/50 rounded-lg pl-12 pr-4 py-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        placeholder="john@example.com"
                      />
                    </div>
                  </div>
                </div>

                {/* Subject */}
                <div>
                  <label htmlFor="subject" className="block text-slate-300 mb-2">
                    Subject
                  </label>
                  <input
                    id="subject"
                    type="text"
                    name="subject"                 // ← EmailJS template var
                    value={formData.subject}
                    onChange={handleChange}
                    required
                    disabled={isDisabled}
                    className="w-full bg-slate-900/50 border border-slate-600/50 rounded-lg px-4 py-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    placeholder="How can we help?"
                  />
                </div>

                {/* Message */}
                <div>
                  <label htmlFor="message" className="block text-slate-300 mb-2">
                    Message
                  </label>
                  <textarea
                    id="message"
                    name="message"                 // ← EmailJS template var
                    value={formData.message}
                    onChange={handleChange}
                    required
                    rows={6}
                    disabled={isDisabled}
                    className="w-full bg-slate-900/50 border border-slate-600/50 rounded-lg px-4 py-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all resize-none disabled:opacity-50 disabled:cursor-not-allowed"
                    placeholder="Tell us more about your inquiry…"
                  />
                </div>

                {/* Submit button */}
                <motion.button
                  type="submit"
                  disabled={isDisabled}
                  whileHover={{ scale: isDisabled ? 1 : 1.02 }}
                  whileTap={{ scale: isDisabled ? 1 : 0.98 }}
                  className={`w-full py-4 rounded-lg transition-all flex items-center justify-center gap-2 font-medium ${
                    isSuccess
                      ? 'bg-green-500 text-white cursor-default'
                      : isSending
                      ? 'bg-gradient-to-r from-cyan-500/70 to-purple-500/70 text-white cursor-wait'
                      : 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40'
                  }`}
                >
                  {buttonContent()}
                </motion.button>
              </form>
            </div>
          </motion.div>

          {/* ── Contact Info sidebar ── */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="space-y-6"
          >
            <div className="space-y-4">
              {contactInfo.map((info, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 + index * 0.1 }}
                  className="bg-slate-800/30 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 hover:border-cyan-500/50 transition-all"
                >
                  <div className="flex items-start gap-4">
                    <div className="bg-gradient-to-br from-cyan-500/20 to-purple-500/20 w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0">
                      <info.icon className="w-6 h-6 text-cyan-400" />
                    </div>
                    <div>
                      <h3 className="text-slate-300 text-sm mb-1">{info.title}</h3>
                      {info.link ? (
                        <a
                          href={info.link}
                          className="text-slate-100 hover:text-cyan-400 transition-colors"
                        >
                          {info.value}
                        </a>
                      ) : (
                        <p className="text-slate-100">{info.value}</p>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Support hours */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="bg-gradient-to-br from-cyan-500/10 to-purple-500/10 border border-cyan-500/20 rounded-2xl p-6"
            >
              <h3 className="text-slate-100 mb-4">Support Hours</h3>
              <div className="space-y-2 text-slate-400">
                <p>Monday – Friday: 9 am – 6 pm PST</p>
                <p>Saturday: 10 am – 4 pm PST</p>
                <p>Sunday: Closed</p>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-700">
                <p className="text-sm text-slate-500">
                  Average response time:{' '}
                  <span className="text-cyan-400">2–4 hours</span>
                </p>
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* ── FAQ section ── */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-20"
        >
          <div className="text-center mb-12">
            <h2 className="text-4xl text-slate-100 mb-4">
              Frequently Asked{' '}
              <span className="bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
                Questions
              </span>
            </h2>
            <p className="text-slate-400 text-lg">
              Quick answers to common questions
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {faqs.map((faq, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-slate-800/30 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 hover:border-cyan-500/50 transition-all"
              >
                <h3 className="text-slate-100 mb-3">{faq.question}</h3>
                <p className="text-slate-400">{faq.answer}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

      </div>
    </div>
  );
}