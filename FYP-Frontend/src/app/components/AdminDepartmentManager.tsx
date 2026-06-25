import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Edit2, Trash2, Check, X, Building2 } from 'lucide-react';
import { toast } from 'sonner';

const DEFAULTS = [
  'Computer Science', 'Software Engineering',
];

interface Props {
  onDepartmentsChange?: (depts: string[]) => void;
}

export default function AdminDepartmentManager({ onDepartmentsChange }: Props) {
  const [departments, setDepartments] = useState<string[]>(DEFAULTS);
  const [adding, setAdding]       = useState(false);
  const [newName, setNewName]     = useState('');
  const [editIdx, setEditIdx]     = useState<number | null>(null);
  const [editName, setEditName]   = useState('');

  const persist = (updated: string[]) => {
    setDepartments(updated);
    onDepartmentsChange?.(updated);
  };

  const handleAdd = () => {
    const val = newName.trim();
    if (!val) return;
    if (departments.map(d => d.toLowerCase()).includes(val.toLowerCase())) {
      toast.error('Department already exists'); return;
    }
    persist([...departments, val]);
    setNewName('');
    setAdding(false);
    toast.success(`"${val}" added`);
  };

  const handleEdit = (i: number) => {
    const val = editName.trim();
    if (!val) return;
    if (
      departments.map(d => d.toLowerCase()).includes(val.toLowerCase()) &&
      departments[i].toLowerCase() !== val.toLowerCase()
    ) { toast.error('Department already exists'); return; }
    const updated = [...departments];
    updated[i] = val;
    persist(updated);
    setEditIdx(null);
    toast.success('Department updated');
  };

  const handleDelete = (i: number) => {
    persist(departments.filter((_, idx) => idx !== i));
    toast.success('Department removed');
  };

  return (
    <div>
      {/* List */}
      <div className="space-y-2 mb-4 max-h-64 overflow-y-auto pr-1">
        <AnimatePresence>
          {departments.map((dept, i) => (
            <motion.div key={dept} layout
              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }}
              className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700/50 group hover:border-slate-300 dark:hover:border-slate-600 transition-colors">
              {editIdx === i ? (
                <div className="flex items-center gap-2 flex-1">
                  <input
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') handleEdit(i); if (e.key === 'Escape') setEditIdx(null); }}
                    autoFocus
                    className="flex-1 bg-white dark:bg-slate-800 border border-cyan-500/50 rounded-lg px-3 py-1.5 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                  />
                  <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => handleEdit(i)}
                    className="w-7 h-7 rounded-lg bg-green-100 dark:bg-green-500/20 text-green-600 dark:text-green-400 flex items-center justify-center hover:bg-green-200 dark:hover:bg-green-500/30 transition-colors">
                    <Check className="w-3.5 h-3.5" />
                  </motion.button>
                  <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => setEditIdx(null)}
                    className="w-7 h-7 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-500 flex items-center justify-center hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </motion.button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    <span className="text-slate-700 dark:text-slate-300 text-sm">{dept}</span>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                      onClick={() => { setEditIdx(i); setEditName(dept); }}
                      className="w-7 h-7 rounded-lg text-slate-400 hover:text-cyan-500 hover:bg-cyan-50 dark:hover:bg-cyan-500/10 flex items-center justify-center transition-colors">
                      <Edit2 className="w-3.5 h-3.5" />
                    </motion.button>
                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                      onClick={() => handleDelete(i)}
                      className="w-7 h-7 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center justify-center transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </motion.button>
                  </div>
                </>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Add new */}
      <AnimatePresence>
        {adding && (
          <motion.div key="add" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} className="flex gap-2 mb-3 overflow-hidden">
            <input
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') setAdding(false); }}
              autoFocus
              placeholder="Department name…"
              className="flex-1 bg-white dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 text-sm transition-all"
            />
            <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={handleAdd}
              className="px-4 py-2.5 bg-cyan-500 text-white rounded-lg text-sm font-medium flex items-center gap-1.5 hover:bg-cyan-600 transition-colors shadow-sm">
              <Check className="w-4 h-4" /> Save
            </motion.button>
            <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              onClick={() => { setAdding(false); setNewName(''); }}
              className="px-3 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg text-sm hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
              <X className="w-4 h-4" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
        onClick={() => setAdding(true)}
        className="w-full px-4 py-2.5 bg-cyan-50 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 rounded-xl hover:bg-cyan-100 dark:hover:bg-cyan-500/30 transition-colors text-sm font-medium flex items-center justify-center gap-2 border border-cyan-200 dark:border-cyan-500/20">
        <Plus className="w-4 h-4" /> Add Department
      </motion.button>
    </div>
  );
}
