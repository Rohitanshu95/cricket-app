import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, Plus, Search, ShieldAlert, Trash2, X } from 'lucide-react';
import {
  createOpponentRequest,
  deleteOpponentRequest,
  fetchOpponents,
} from '../../api/opponentApi';
import { useAuth } from '../../context/AuthContext';
import {
  MobilePage,
  StaggerItem,
  StaggerList,
} from '../../components/common/MotionPrimitives';

export default function OpponentsPage() {
  const { isAdmin } = useAuth();
  const [opponents, setOpponents] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);

  const [teamName, setTeamName] = useState('');
  const [homeGround, setHomeGround] = useState('');
  const [location, setLocation] = useState('');
  const [saving, setSaving] = useState(false);

  const loadOpponents = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchOpponents(search);
      setOpponents(list || []);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(loadOpponents, 200);
    return () => clearTimeout(t);
  }, [loadOpponents]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createOpponentRequest({ teamName, homeGround, location });
      setTeamName('');
      setHomeGround('');
      setLocation('');
      setSheetOpen(false);
      await loadOpponents();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (opp) => {
    if (!window.confirm(`Delete opponent "${opp.teamName}"?`)) return;
    await deleteOpponentRequest(opp._id);
    setOpponents((prev) => prev.filter((o) => o._id !== opp._id));
  };

  return (
    <MobilePage className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">External Opponents</h2>
          <p className="text-xs text-slate-500">Reusable teams for Inbound &amp; Outbound</p>
        </div>
        {isAdmin && (
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setSheetOpen(true)}
            className="min-h-[42px] px-3.5 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Add Team
          </motion.button>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search team or location..."
          className="w-full min-h-[44px] pl-10 pr-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400"
        />
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-20 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : opponents.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-xs text-slate-500 shadow-sm">
          No external opponents registered yet.
        </div>
      ) : (
        <StaggerList className="space-y-2.5">
          {opponents.map((opp) => (
            <StaggerItem
              key={opp._id}
              className="rounded-2xl bg-white border border-slate-200 p-3.5 flex items-center gap-3 shadow-sm"
            >
              <div className="h-11 w-11 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold text-slate-900 truncate">{opp.teamName}</h3>
                <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                  <MapPin className="h-3 w-3 shrink-0" />
                  {[opp.homeGround, opp.location].filter(Boolean).join(' • ') || opp.opponentCode}
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleDelete(opp)}
                  aria-label="Delete opponent"
                  className="min-h-[36px] min-w-[36px] rounded-xl bg-red-50 text-red-600 flex items-center justify-center"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </StaggerItem>
          ))}
        </StaggerList>
      )}

      <AnimatePresence>
        {sheetOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-end justify-center"
            onClick={() => setSheetOpen(false)}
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
                <h3 className="text-base font-bold text-slate-900">Register Opponent Team</h3>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 flex items-center justify-center text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-3">
                <input
                  type="text"
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Team Name *"
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
                />
                <input
                  type="text"
                  value={homeGround}
                  onChange={(e) => setHomeGround(e.target.value)}
                  placeholder="Home Ground (Optional)"
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
                />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City / Location (Optional)"
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full min-h-[48px] rounded-xl bg-slate-900 text-white font-bold text-sm"
                >
                  {saving ? 'Saving...' : 'Save Opponent'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MobilePage>
  );
}
