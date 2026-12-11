import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Check, Lock, Shield, Trash2, Users, X } from 'lucide-react';
import { fetchPlayers } from '../../api/playerApi';
import {
  deleteSeriesRequest,
  fetchSeriesDetails,
  setSeriesParticipantsRequest,
  updateSeriesRequest,
} from '../../api/seriesApi';
import { useAuth } from '../../context/AuthContext';
import { MobilePage } from '../../components/common/MotionPrimitives';

export default function SeriesDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const [series, setSeries] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [allPlayers, setAllPlayers] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [savingPicker, setSavingPicker] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchSeriesDetails(id);
      setSeries(data.series);
      setParticipants(data.participants || []);
      setTeams(data.teams || []);
      setSelectedIds(new Set((data.participants || []).map((p) => p.playerId?._id)));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const openParticipantPicker = async () => {
    const res = await fetchPlayers({ status: 'Active' });
    setAllPlayers(res.players || []);
    setPickerOpen(true);
  };

  const togglePlayer = (playerId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(playerId)) next.delete(playerId);
      else next.add(playerId);
      return next;
    });
  };

  const saveParticipants = async () => {
    setSavingPicker(true);
    try {
      await setSeriesParticipantsRequest(id, [...selectedIds]);
      await loadDetails();
      setPickerOpen(false);
    } finally {
      setSavingPicker(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    const updated = await updateSeriesRequest(id, { status: newStatus });
    setSeries(updated);
  };

  const handleDeleteSeries = async () => {
    if (!window.confirm(`Delete series "${series.seriesName}"?`)) return;
    await deleteSeriesRequest(id);
    navigate('/series', { replace: true });
  };

  if (loading || !series) {
    return (
      <MobilePage>
        <div className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
      </MobilePage>
    );
  }

  const teamA = teams.find((t) => t.teamName === 'Team A');
  const teamB = teams.find((t) => t.teamName === 'Team B');

  return (
    <MobilePage className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/series')}
          className="min-h-[40px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 shadow-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Series
        </button>

        {isAdmin && (
          <div className="flex items-center gap-2">
            <select
              value={series.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="min-h-[40px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-emerald-700 shadow-sm"
            >
              <option value="Upcoming">Upcoming</option>
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <button
              type="button"
              onClick={handleDeleteSeries}
              aria-label="Delete series"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-red-600 text-white flex items-center justify-center shadow-sm"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Series Header Card */}
      <section className="rounded-3xl bg-white border border-slate-200 p-4 space-y-2 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-amber-700">{series.seriesCode}</span>
          {series.teamsLocked && (
            <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
              <Lock className="h-3 w-3" /> Teams Locked
            </span>
          )}
        </div>
        <h2 className="text-lg font-extrabold text-slate-900">{series.seriesName}</h2>
        {series.description && <p className="text-xs text-slate-600">{series.description}</p>}
        <p className="text-[11px] text-slate-500">
          {series.matchFormat} • {series.defaultOvers} Overs • Starts{' '}
          {new Date(series.startDate).toLocaleDateString()}
        </p>
      </section>

      {/* Team A vs Team B Summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm">
          <p className="text-[11px] text-emerald-700 font-bold">TEAM A</p>
          <p className="text-xl font-extrabold text-slate-900 mt-1">
            {teamA?.players?.length || 0} <span className="text-xs font-normal text-slate-500">players</span>
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm">
          <p className="text-[11px] text-sky-700 font-bold">TEAM B</p>
          <p className="text-xl font-extrabold text-slate-900 mt-1">
            {teamB?.players?.length || 0} <span className="text-xs font-normal text-slate-500">players</span>
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-3">
        {isAdmin && !series.teamsLocked && (
          <button
            type="button"
            onClick={openParticipantPicker}
            className="min-h-[46px] rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5 shadow-sm"
          >
            <Users className="h-4 w-4 text-emerald-700" />
            Select Players ({participants.length})
          </button>
        )}
        <Link
          to={`/series/${id}/teams`}
          className={`min-h-[46px] rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm ${
            !isAdmin || series.teamsLocked ? 'col-span-2' : ''
          }`}
        >
          <Shield className="h-4 w-4" />
          Team Division
        </Link>
      </div>

      {/* Participating Squad Preview */}
      <section className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Participants ({participants.length})
        </h3>
        {participants.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-4 text-xs text-slate-500 text-center shadow-sm">
            No players selected for this series yet.
          </div>
        ) : (
          <div className="space-y-2">
            {participants.map((p) => (
              <div
                key={p._id}
                className="flex items-center justify-between rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 shadow-sm"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">{p.playerId?.playerName}</p>
                  <p className="text-[11px] text-slate-500">{p.playerId?.playingRole}</p>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
                  {p.assignedTeam || 'Unassigned'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Participant Picker Bottom Sheet */}
      <AnimatePresence>
        {pickerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-end justify-center"
            onClick={() => setPickerOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] max-h-[82dvh] rounded-t-3xl bg-white border-t border-slate-200 p-5 flex flex-col gap-3 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Select Series Players ({selectedIds.size})
                </h3>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 flex items-center justify-center text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {allPlayers.map((pl) => {
                  const checked = selectedIds.has(pl._id);
                  return (
                    <button
                      key={pl._id}
                      type="button"
                      onClick={() => togglePlayer(pl._id)}
                      className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 border text-left ${
                        checked
                          ? 'bg-emerald-50 border-emerald-300'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900">{pl.playerName}</p>
                        <p className="text-[11px] text-slate-500">{pl.playingRole}</p>
                      </div>
                      <span
                        className={`h-5 w-5 rounded-md flex items-center justify-center ${
                          checked ? 'bg-emerald-600 text-white' : 'bg-slate-200'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={savingPicker}
                onClick={saveParticipants}
                className="w-full min-h-[48px] rounded-xl bg-slate-900 text-white font-bold text-sm"
              >
                {savingPicker ? 'Saving...' : 'Save Participants'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MobilePage>
  );
}
