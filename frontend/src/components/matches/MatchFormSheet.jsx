import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { fetchOpponents } from '../../api/opponentApi';
import { fetchPlayers } from '../../api/playerApi';
import { fetchSeriesList } from '../../api/seriesApi';

export default function MatchFormSheet({ open, onClose, onSubmit }) {
  const [matchType, setMatchType] = useState('Internal');
  const [seriesId, setSeriesId] = useState('');
  const [opponentId, setOpponentId] = useState('');
  const [venue, setVenue] = useState('KSC Main Ground');
  const [location, setLocation] = useState('');
  const [matchDate, setMatchDate] = useState(() => new Date().toISOString().slice(0, 16));
  const [overs, setOvers] = useState(20);
  const [kscSquadIds, setKscSquadIds] = useState(new Set());

  const [seriesList, setSeriesList] = useState([]);
  const [opponents, setOpponents] = useState([]);
  const [players, setPlayers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    Promise.all([
      fetchSeriesList('All'),
      fetchOpponents(),
      fetchPlayers({ status: 'Active' }),
    ]).then(([sList, oppList, plRes]) => {
      setSeriesList(sList || []);
      setOpponents(oppList || []);
      setPlayers(plRes.players || []);
      if (sList?.[0]) setSeriesId(sList[0]._id);
      if (oppList?.[0]) setOpponentId(oppList[0]._id);
    });
    setError('');
  }, [open]);

  const toggleSquadPlayer = (pid) => {
    setKscSquadIds((prev) => {
      const next = new Set(prev);
      if (next.has(pid)) next.delete(pid);
      else next.add(pid);
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSubmit({
        matchType,
        seriesId: matchType === 'Internal' ? seriesId : null,
        opponentId: matchType !== 'Internal' ? opponentId : null,
        venue,
        location,
        matchDate,
        matchFormat: overs === 10 ? 'T10' : overs === 50 ? 'ODI' : 'T20',
        overs: Number(overs),
        teamAPlayers: matchType !== 'Internal' ? [...kscSquadIds] : [],
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to schedule match');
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
            className="w-full max-w-[430px] max-h-[88dvh] rounded-t-3xl bg-ksc-navy border-t border-slate-700/80 p-5 flex flex-col gap-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Schedule Match</h3>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 flex items-center justify-center text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto space-y-3 pr-1">
              {/* Match Type Selector */}
              <div className="grid grid-cols-3 gap-2">
                {['Internal', 'Inbound', 'Outbound'].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setMatchType(type);
                      if (type === 'Outbound') setVenue('');
                      else setVenue('KSC Main Ground');
                    }}
                    className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                      matchType === type
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-slate-900 text-slate-400 border-slate-800'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              {matchType === 'Internal' ? (
                <div>
                  <label className="text-xs text-slate-300 font-medium">Series *</label>
                  <select
                    required
                    value={seriesId}
                    onChange={(e) => setSeriesId(e.target.value)}
                    className="mt-1 w-full min-h-[46px] px-3 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white"
                  >
                    {seriesList.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.seriesName} ({s.seriesCode})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="text-xs text-slate-300 font-medium">Opponent Team *</label>
                  <select
                    required
                    value={opponentId}
                    onChange={(e) => setOpponentId(e.target.value)}
                    className="mt-1 w-full min-h-[46px] px-3 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white"
                  >
                    {opponents.map((o) => (
                      <option key={o._id} value={o._id}>
                        {o.teamName}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-300 font-medium">Venue *</label>
                  <input
                    type="text"
                    required
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="Ground name"
                    className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 font-medium">Overs</label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={overs}
                    onChange={(e) => setOvers(Number(e.target.value))}
                    className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
                  />
                </div>
              </div>

              {matchType === 'Outbound' && (
                <div>
                  <label className="text-xs text-slate-300 font-medium">External Location</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="City / Area"
                    className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
                  />
                </div>
              )}

              <div>
                <label className="text-xs text-slate-300 font-medium">Date &amp; Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={matchDate}
                  onChange={(e) => setMatchDate(e.target.value)}
                  className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
                />
              </div>

              {matchType !== 'Internal' && (
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-300 font-medium">
                    KSC Playing XI ({kscSquadIds.size} selected)
                  </label>
                  <div className="max-h-36 overflow-y-auto space-y-1.5 rounded-xl bg-slate-900/70 p-2 border border-slate-800">
                    {players.map((pl) => {
                      const picked = kscSquadIds.has(pl._id);
                      return (
                        <button
                          key={pl._id}
                          type="button"
                          onClick={() => toggleSquadPlayer(pl._id)}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs ${
                            picked ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-300'
                          }`}
                        >
                          <span>{pl.playerName}</span>
                          {picked && <Check className="h-3.5 w-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {error && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[48px] rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
              >
                {saving ? 'Scheduling...' : 'Create Match'}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
