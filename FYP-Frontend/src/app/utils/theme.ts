/**
 * NeuraLearn shared light/dark theme class utilities.
 * Import `t` and compose classes for consistent styling everywhere.
 */

export const t = {
  // ── Page Wrapper ──────────────────────────────────────────────────────────
  page: 'p-8 min-h-screen',

  // ── Section header ────────────────────────────────────────────────────────
  pageTitle:    'text-slate-900 dark:text-slate-100',
  pageSubtitle: 'text-slate-500 dark:text-slate-400',

  // ── Cards ─────────────────────────────────────────────────────────────────
  card:
    'bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl shadow-sm dark:shadow-none',
  cardHover:
    'hover:shadow-md hover:-translate-y-0.5 dark:hover:shadow-none dark:hover:border-cyan-500/30 transition-all duration-200',
  cardInner:
    'bg-slate-50 dark:bg-slate-900/50 rounded-xl',
  cardInnerBorder:
    'bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700/30 rounded-xl',

  // ── Text ──────────────────────────────────────────────────────────────────
  text1: 'text-slate-900 dark:text-slate-100',
  text2: 'text-slate-700 dark:text-slate-300',
  text3: 'text-slate-600 dark:text-slate-400',
  text4: 'text-slate-500 dark:text-slate-400',

  // ── Inputs ────────────────────────────────────────────────────────────────
  input:
    'bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-600/50 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all',

  // ── Dividers & borders ────────────────────────────────────────────────────
  divider:    'border-slate-200 dark:border-slate-700/50',
  dividerTop: 'border-t border-slate-200 dark:border-slate-700/50',
  dividerBot: 'border-b border-slate-200 dark:border-slate-700/50',

  // ── Buttons ───────────────────────────────────────────────────────────────
  btnPrimary:
    'bg-gradient-to-r from-cyan-500 to-purple-500 text-white shadow-md hover:shadow-cyan-500/25 transition-all',
  btnSecondary:
    'bg-slate-100 dark:bg-slate-700/50 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors',
  btnDanger:
    'bg-red-50 dark:bg-red-500/20 text-red-500 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-500/30 transition-colors',

  // ── Tables ────────────────────────────────────────────────────────────────
  tableHead:
    'bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400',
  tableRow:
    'border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors',

  // ── Badges ────────────────────────────────────────────────────────────────
  badgeActive:
    'bg-green-50 dark:bg-green-500/20 text-green-600 dark:text-green-400 border border-green-200 dark:border-green-500/30',
  badgeSuspended:
    'bg-red-50 dark:bg-red-500/20 text-red-500 dark:text-red-400 border border-red-200 dark:border-red-500/30',
  badgeDraft:
    'bg-amber-50 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30',
  badgeCyan:
    'bg-cyan-50 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-500/30',

  // ── Misc hover fills ──────────────────────────────────────────────────────
  hoverFill: 'hover:bg-slate-50 dark:hover:bg-slate-700/50',
};
