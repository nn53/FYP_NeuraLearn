import { motion } from 'motion/react';
import { Brain, Mail, MapPin, Twitter, Github, Linkedin } from 'lucide-react';

interface FooterProps {
  onNavigate: (page: string) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  const links = {
    product: [
      { label: 'Features', onClick: () => onNavigate('home') },
      { label: 'Pricing', onClick: () => onNavigate('home') },
      { label: 'FAQ', onClick: () => onNavigate('contact') },
    ],
    company: [
      { label: 'About', onClick: () => onNavigate('about') },
      { label: 'Contact', onClick: () => onNavigate('contact') },
      { label: 'Careers', onClick: () => onNavigate('contact') },
    ],
    legal: [
      { label: 'Privacy Policy', onClick: () => {} },
      { label: 'Terms of Service', onClick: () => {} },
      { label: 'Cookie Policy', onClick: () => {} },
    ],
  };

  const socialLinks = [
    { icon: Twitter, href: '#', label: 'Twitter' },
    { icon: Github, href: '#', label: 'GitHub' },
    { icon: Linkedin, href: '#', label: 'LinkedIn' },
  ];

  return (
    <footer className="bg-slate-950/90 border-t border-slate-800">
      <div className="container mx-auto max-w-6xl px-4 py-12">
        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-8 mb-8">
          {/* Brand Column */}
          <div className="lg:col-span-2">
            <button
              onClick={() => onNavigate('home')}
              className="flex items-center gap-3 mb-4 group"
            >
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-full blur-md opacity-50 group-hover:opacity-75 transition-opacity"></div>
                <Brain className="w-8 h-8 text-cyan-400 relative" />
              </div>
              <span className="text-slate-100 text-xl tracking-tight">NeuraLearn</span>
            </button>
            <p className="text-slate-400 mb-4 max-w-xs">
              Empowering students with AI-powered learning tools for smarter, faster exam preparation.
            </p>
            <div className="flex items-center gap-4">
              {socialLinks.map((social, index) => (
                <motion.a
                  key={index}
                  href={social.href}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-10 h-10 bg-slate-800/50 border border-slate-700 rounded-lg flex items-center justify-center hover:border-cyan-500/50 hover:bg-slate-800 transition-all"
                  aria-label={social.label}
                >
                  <social.icon className="w-5 h-5 text-slate-400 hover:text-cyan-400 transition-colors" />
                </motion.a>
              ))}
            </div>
          </div>

          {/* Product Links */}
          <div>
            <h3 className="text-slate-100 mb-4">Product</h3>
            <ul className="space-y-2">
              {links.product.map((link, index) => (
                <li key={index}>
                  <button
                    onClick={link.onClick}
                    className="text-slate-400 hover:text-cyan-400 transition-colors"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Links */}
          <div>
            <h3 className="text-slate-100 mb-4">Company</h3>
            <ul className="space-y-2">
              {links.company.map((link, index) => (
                <li key={index}>
                  <button
                    onClick={link.onClick}
                    className="text-slate-400 hover:text-cyan-400 transition-colors"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Links */}
          <div>
            <h3 className="text-slate-100 mb-4">Legal</h3>
            <ul className="space-y-2">
              {links.legal.map((link, index) => (
                <li key={index}>
                  <button
                    onClick={link.onClick}
                    className="text-slate-400 hover:text-cyan-400 transition-colors"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-slate-800">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-slate-500 text-sm text-center md:text-left">
              © {new Date().getFullYear()} NeuraLearn. All rights reserved.
            </p>
            <div className="flex items-center gap-6 text-sm text-slate-500">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                <a href="mailto:support@neuralearn.com" className="hover:text-cyan-400 transition-colors">
                  neuralearn-admin@gmail.com
                </a>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <span>{'Pakistan, Lahore'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
