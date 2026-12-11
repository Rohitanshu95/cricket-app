import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, Plus, Search, UserCheck, UserX } from 'lucide-react';
import {
  createPlayerRequest,
  createPlayersBulkRequest,
  fetchPlayers,
} from '../../api/playerApi';
import { useAuth } from '../../context/AuthContext';
import {
  MobilePage,
  StaggerItem,
  StaggerList,
} from '../../components/common/MotionPrimitives';
import PlayerFormSheet from '../../components/players/PlayerFormSheet';

const ROLE_FILTERS = ['All', 'Batsman', 'Bowler', 'All-rounder', 'Wicketkeeper'];

export default function PlayerDirectoryPage() {
  const { isAdmin } = useAuth();
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('Active');
  const [sheetOpen, setSheetOpen] = useState(false);

  const loadPlayers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchPlayers({
        q: search,
        role: roleFilter,
        status: statusFilter,
      });
      setPlayers(data.players || []);
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(loadPlayers, 200);
    return () => clearTimeout(timer);
  }, [loadPlayers]);

  const handleAddPlayer = async (payload) => {
    await createPlayerRequest(payload);
    await loadPlayers();
  };

  const handleBulkAdd = async (payload) => {
    await createPlayersBulkRequest(payload);
    await loadPlayers();
  };

  return (
    <MobilePage className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">KSC Players</h2>
          <p className="text-xs text-slate-500">{players.length} registered</p>
        </div>
        {isAdmin && (
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setSheetOpen(true)}
            className="min-h-[42px] px-3.5 rounded-xl bg-red-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Add Player
          </motion.button>
        )}
      </div>

      {/* Search & Status Toggle */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or KSC ID..."
            className="w-full min-h-[44px] pl-10 pr-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
          />
        </div>
        <button
          type="button"
          onClick={() => setStatusFilter((prev) => (prev === 'Active' ? 'All' : 'Active'))}
          className="min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 whitespace-nowrap shadow-sm"
        >
          {statusFilter === 'Active' ? 'Active' : 'All'}
        </button>
      </div>

      {/* Swipeable Role Filter Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {ROLE_FILTERS.map((role) => {
          const active = roleFilter === role;
          return (
            <button
              key={role}
              type="button"
              onClick={() => setRoleFilter(role)}
              className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {role}
            </button>
          );
        })}
      </div>

      {/* Player List */}
      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-[72px] rounded-2xl bg-slate-200/70 animate-pulse"
            />
          ))}
        </div>
      ) : players.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-xs text-slate-500 shadow-sm">
          No players match your filter.
        </div>
      ) : (
        <StaggerList className="space-y-2.5">
          {players.map((p) => (
            <StaggerItem key={p._id}>
              <Link
                to={`/players/${p._id}`}
                className="flex items-center justify-between rounded-2xl bg-white border border-slate-200 p-3 shadow-sm active:bg-slate-50"
              >
                <div className="flex items-center gap-3">
                  {p.profilePhotoUrl ? (
                    <img
                      src={p.profilePhotoUrl}
                      alt={p.playerName}
                      className="h-12 w-12 rounded-xl object-cover border border-slate-200"
                    />
                  ) : (
                    <div className="h-12 w-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-800 text-sm">
                      {p.playerName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-bold text-slate-900">{p.playerName}</h3>
                      {p.jerseyNumber !== null && (
                        <span className="text-[11px] font-bold text-amber-700">
                          #{p.jerseyNumber}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                      <span>{p.playingRole}</span>
                      <span>•</span>
                      <span>{p.playerCode}</span>
                      {p.status === 'Active' ? (
                        <UserCheck className="h-3 w-3 text-emerald-700" />
                      ) : (
                        <UserX className="h-3 w-3 text-rose-600" />
                      )}
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </Link>
            </StaggerItem>
          ))}
        </StaggerList>
      )}

      <PlayerFormSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSubmit={handleAddPlayer}
        onBulkSubmit={handleBulkAdd}
      />
    </MobilePage>
  );
}
