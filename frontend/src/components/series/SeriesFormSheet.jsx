import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

export default function SeriesFormSheet({ open, onClose, onSubmit }) {
  const [seriesName, setSeriesName] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [matchFormat, setMatchFormat] = useState('T20');
  const [defaultOvers, setDefaultOvers] = useState(20);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSubmit({
        seriesName,
        description,
        startDate,
        matchFormat,
        defaultOvers: Number(defaultOvers),
      });
      setSeriesName('');
      setDescription('');
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to create series');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-end justify-center"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] rounded-t-3xl bg-white border-t border-slate-200 p-5 pb-8 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Create Cricket Series</h3>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 flex items-center justify-center text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs text-slate-700 font-semibold">Series Name *</label>
                <input
                  type="text"
                  required
                  value={seriesName}
                  onChange={(e) => setSeriesName(e.target.value)}
                  placeholder="e.g. KSC Winter Cup 2026"
                  className="mt-1 w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-700 font-semibold">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1 w-full min-h-[46px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-700 font-semibold">Format / Overs</label>
                  <div className="mt-1 flex gap-2">
                    <select
                      value={matchFormat}
                      onChange={(e) => {
                        const fmt = e.target.value;
                        setMatchFormat(fmt);
                        if (fmt === 'T10') setDefaultOvers(10);
                        else if (fmt === 'T20') setDefaultOvers(20);
                        else if (fmt === 'ODI') setDefaultOvers(50);
                      }}
                      className="flex-1 min-h-[46px] px-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                    >
                      <option value="T10">T10</option>
                      <option value="T20">T20</option>
                      <option value="ODI">ODI</option>
                      <option value="Custom">Custom</option>
                    </select>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={defaultOvers}
                      onChange={(e) => setDefaultOvers(e.target.value)}
                      className="w-16 min-h-[46px] px-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 text-center"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-700 font-semibold">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Series notes..."
                  className="mt-1 w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>

              {error && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[48px] rounded-xl bg-slate-900 text-white font-bold text-sm active:scale-[0.98] disabled:opacity-60"
              >
                {saving ? 'Creating...' : 'Create Series'}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
