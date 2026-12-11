import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

const ROLES = ['All-rounder', 'Batsman', 'Bowler', 'Wicketkeeper'];

export default function PlayerFormSheet({ open, onClose, onSubmit, onBulkSubmit, initialData = null }) {
  const [mode, setMode] = useState('single'); // 'single' | 'bulk'
  const [playerName, setPlayerName] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [jerseyNumber, setJerseyNumber] = useState('');
  const [playingRole, setPlayingRole] = useState('All-rounder');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setMode('single');
      setPlayerName(initialData.playerName || '');
      setJerseyNumber(initialData.jerseyNumber ?? '');
      setPlayingRole(initialData.playingRole || 'All-rounder');
      setPhone(initialData.contactDetails?.phone || '');
    } else {
      setPlayerName('');
      setBulkText('');
      setJerseyNumber('');
      setPlayingRole('All-rounder');
      setPhone('');
    }
    setError('');
  }, [initialData, open]);

  const parsedBulkNames = bulkText
    .split(/[\n,]+/)
    .map((n) => n.trim())
    .filter(Boolean);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (mode === 'bulk' && !initialData && onBulkSubmit) {
        await onBulkSubmit({ names: parsedBulkNames, playingRole });
      } else {
        await onSubmit({
          playerName,
          jerseyNumber,
          playingRole,
          contactDetails: { phone },
        });
      }
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save player(s)');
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
              <h3 className="text-base font-bold text-slate-900">
                {initialData ? 'Edit Player' : 'Register Players'}
              </h3>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 flex items-center justify-center text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!initialData && onBulkSubmit && (
              <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 border border-slate-200">
                {[
                  { id: 'single', label: 'Single Player' },
                  { id: 'bulk', label: 'Multiple Players' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMode(m.id);
                      setError('');
                    }}
                    className={`min-h-[36px] rounded-lg text-xs font-bold transition-colors ${
                      mode === m.id ? 'bg-red-600 text-white shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'bulk' && !initialData ? (
                <>
                  <div>
                    <label className="text-xs text-slate-700 font-semibold">
                      Player Names (one per line or comma-separated) *
                    </label>
                    <textarea
                      rows={5}
                      required
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      placeholder={'Rohit\nMithun\nDurga\nAshish'}
                      className="mt-1 w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-red-600"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      {parsedBulkNames.length} player{parsedBulkNames.length === 1 ? '' : 's'} ready to add
                    </p>
                  </div>

                  <div>
                    <label className="text-xs text-slate-700 font-semibold">Default Role</label>
                    <select
                      value={playingRole}
                      onChange={(e) => setPlayingRole(e.target.value)}
                      className="mt-1 w-full min-h-[46px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="text-xs text-slate-700 font-semibold">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder="Enter player name"
                      className="mt-1 w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-red-600"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-700 font-semibold">Playing Role</label>
                      <select
                        value={playingRole}
                        onChange={(e) => setPlayingRole(e.target.value)}
                        className="mt-1 w-full min-h-[46px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs text-slate-700 font-semibold">Jersey #</label>
                      <input
                        type="number"
                        min="0"
                        max="999"
                        value={jerseyNumber}
                        onChange={(e) => setJerseyNumber(e.target.value)}
                        placeholder="Optional"
                        className="mt-1 w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-slate-700 font-semibold">Phone (Optional)</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 ..."
                      className="mt-1 w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:bg-white"
                    />
                  </div>
                </>
              )}

              {error && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[48px] rounded-xl bg-red-600 text-white font-bold text-sm active:scale-[0.98] transition-transform disabled:opacity-60"
              >
                {saving
                  ? 'Saving...'
                  : initialData
                    ? 'Save Changes'
                    : mode === 'bulk'
                      ? `Add ${parsedBulkNames.length || ''} Players`
                      : 'Add Player'}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
