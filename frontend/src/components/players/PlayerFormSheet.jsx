import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

const ROLES = ['Batsman', 'Bowler', 'All-rounder', 'Wicketkeeper'];

export default function PlayerFormSheet({ open, onClose, onSubmit, initialData = null }) {
  const [playerName, setPlayerName] = useState('');
  const [jerseyNumber, setJerseyNumber] = useState('');
  const [playingRole, setPlayingRole] = useState('All-rounder');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setPlayerName(initialData.playerName || '');
      setJerseyNumber(initialData.jerseyNumber ?? '');
      setPlayingRole(initialData.playingRole || 'All-rounder');
      setPhone(initialData.contactDetails?.phone || '');
    } else {
      setPlayerName('');
      setJerseyNumber('');
      setPlayingRole('All-rounder');
      setPhone('');
    }
    setError('');
  }, [initialData, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSubmit({
        playerName,
        jerseyNumber,
        playingRole,
        contactDetails: { phone },
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save player');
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
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end justify-center"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] rounded-t-3xl bg-ksc-navy border-t border-slate-700/80 p-5 pb-8 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {initialData ? 'Edit Player' : 'Register New Player'}
              </h3>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 flex items-center justify-center text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs text-slate-300 font-medium">Full Name *</label>
                <input
                  type="text"
                  required
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Enter player name"
                  className="mt-1 w-full min-h-[46px] px-3.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500/60"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-300 font-medium">Playing Role</label>
                  <select
                    value={playingRole}
                    onChange={(e) => setPlayingRole(e.target.value)}
                    className="mt-1 w-full min-h-[46px] px-3 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500/60"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs text-slate-300 font-medium">Jersey #</label>
                  <input
                    type="number"
                    min="0"
                    max="999"
                    value={jerseyNumber}
                    onChange={(e) => setJerseyNumber(e.target.value)}
                    placeholder="Optional"
                    className="mt-1 w-full min-h-[46px] px-3.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-300 font-medium">Phone (Optional)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="mt-1 w-full min-h-[46px] px-3.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500/60"
                />
              </div>

              {error && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[48px] rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm active:scale-[0.98] transition-transform disabled:opacity-60"
              >
                {saving ? 'Saving...' : initialData ? 'Save Changes' : 'Add Player'}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
