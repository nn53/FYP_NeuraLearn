import { motion } from 'motion/react';

export function CardSkeleton() {
  return (
    <div className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-6 animate-pulse">
      <div className="flex items-start justify-between mb-4">
        <div className="w-12 h-12 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="w-16 h-6 bg-slate-200 dark:bg-slate-700 rounded" />
      </div>
      <div className="space-y-3">
        <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
      </div>
    </div>
  );
}

export function TableRowSkeleton() {
  return (
    <tr className="border-b border-slate-200 dark:border-slate-700/50 animate-pulse">
      <td className="p-4">
        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-8" />
      </td>
      <td className="p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-200 dark:bg-slate-700 rounded-full" />
          <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-32" />
        </div>
      </td>
      <td className="p-4">
        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-40" />
      </td>
      <td className="p-4">
        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-24" />
      </td>
      <td className="p-4">
        <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-16" />
      </td>
    </tr>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-6 animate-pulse">
      <div className="flex items-start justify-between mb-4">
        <div className="w-12 h-12 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="w-12 h-6 bg-slate-200 dark:bg-slate-700 rounded" />
      </div>
      <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded w-24 mb-2" />
      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-32" />
    </div>
  );
}

export function ShimmerEffect() {
  return (
    <motion.div
      animate={{
        backgroundPosition: ['200% 0', '-200% 0'],
      }}
      transition={{
        duration: 2,
        repeat: Infinity,
        ease: 'linear',
      }}
      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
      style={{
        backgroundSize: '200% 100%',
      }}
    />
  );
}

export function ContentSkeleton() {
  return (
    <div className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-6 animate-pulse">
      <div className="relative overflow-hidden">
        <div className="h-40 bg-slate-200 dark:bg-slate-700 rounded-lg mb-4" />
        <ShimmerEffect />
      </div>
      <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded mb-2" />
      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4 mb-4" />
      <div className="flex gap-2">
        <div className="flex-1 h-10 bg-slate-200 dark:bg-slate-700 rounded-lg" />
        <div className="flex-1 h-10 bg-slate-200 dark:bg-slate-700 rounded-lg" />
      </div>
    </div>
  );
}

export function ListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 p-4 bg-white dark:bg-slate-800/50 rounded-lg animate-pulse">
          <div className="w-10 h-10 bg-slate-200 dark:bg-slate-700 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
            <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
