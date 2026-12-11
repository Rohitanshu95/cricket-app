import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Camera, Edit3, Power, Trash2 } from 'lucide-react';
import {
  deletePlayerRequest,
  fetchPlayerStatistics,
  updatePlayerRequest,
  uploadPlayerPhotoRequest,
} from '../../api/playerApi';
import { useAuth } from '../../context/AuthContext';
import {
  MobilePage,
  StaggerItem,
  StaggerList,
} from '../../components/common/MotionPrimitives';
import PlayerFormSheet from '../../components/players/PlayerFormSheet';

export default function PlayerProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const fileInputRef = useRef(null);

  const [player, setPlayer] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchPlayerStatistics(id);
      setPlayer(data.player);
      setStats(data.statistics);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const updated = await uploadPlayerPhotoRequest(id, file);
      setPlayer(updated);
    } finally {
      setUploading(false);
    }
  };

  const handleEditSubmit = async (payload) => {
    const updated = await updatePlayerRequest(id, payload);
    setPlayer(updated);
  };

  const handleToggleStatus = async () => {
    if (!player) return;
    const nextStatus = player.status === 'Active' ? 'Inactive' : 'Active';
    const updated = await updatePlayerRequest(id, { status: nextStatus });
    setPlayer(updated);
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete ${player.playerName}? This cannot be undone.`)) return;
    await deletePlayerRequest(id);
    navigate('/players', { replace: true });
  };

  if (loading || !player) {
    return (
      <MobilePage>
        <div className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
      </MobilePage>
    );
  }

  const statTiles = [
    { label: 'Matches', value: stats?.matchesPlayed ?? 0 },
    { label: 'Total Runs', value: stats?.totalRuns ?? 0 },
    { label: 'Highest Score', value: stats?.highestScore ?? 0 },
    { label: 'Batting Avg', value: stats?.battingAverage ?? 0 },
    { label: 'Strike Rate', value: stats?.strikeRate ?? 0 },
    { label: 'Wickets', value: stats?.totalWickets ?? 0 },
    { label: 'Bowling Avg', value: stats?.bowlingAverage ?? 0 },
    { label: 'Economy', value: stats?.economyRate ?? 0 },
  ];

  return (
    <MobilePage className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="min-h-[40px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 shadow-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        {isAdmin && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleStatus}
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 shadow-sm ${
                player.status === 'Active'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              <Power className="h-3.5 w-3.5" />
              {player.status === 'Active' ? 'Deactivate' : 'Activate'}
            </button>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="min-h-[40px] px-3 rounded-xl bg-slate-900 text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={handleDelete}
              aria-label="Delete player"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-red-600 text-white flex items-center justify-center shadow-sm"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Player Hero Card */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl bg-white border border-slate-200 p-4 flex items-center gap-4 shadow-sm"
      >
        <div className="relative">
          {player.profilePhotoUrl ? (
            <img
              src={player.profilePhotoUrl}
              alt={player.playerName}
              className="h-20 w-20 rounded-2xl object-cover border-2 border-slate-200"
            />
          ) : (
            <div className="h-20 w-20 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-xl font-black text-slate-800">
              {player.playerName.slice(0, 2).toUpperCase()}
            </div>
          )}

          {isAdmin && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoSelect}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-1.5 -right-1.5 h-8 w-8 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-md"
                aria-label="Upload profile photo"
              >
                <Camera className="h-4 w-4" />
              </button>
            </>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-extrabold text-slate-900 truncate">{player.playerName}</h2>
            {player.jerseyNumber !== null && (
              <span className="text-xs font-bold text-amber-700">#{player.jerseyNumber}</span>
            )}
          </div>
          <p className="text-xs text-emerald-700 font-semibold mt-0.5">{player.playingRole}</p>
          <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-500">
            <span>{player.playerCode}</span>
            <span>•</span>
            <span className={player.status === 'Active' ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-semibold'}>
              {player.status}
            </span>
          </div>
        </div>
      </motion.section>

      {/* Career Stats Grid */}
      <StaggerList className="grid grid-cols-2 gap-2.5">
        {statTiles.map(({ label, value }) => (
          <StaggerItem
            key={label}
            className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm"
          >
            <p className="text-[11px] text-slate-500 font-medium">{label}</p>
            <p className="text-xl font-extrabold text-slate-900 mt-1">{value}</p>
          </StaggerItem>
        ))}
      </StaggerList>

      <PlayerFormSheet
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleEditSubmit}
        initialData={player}
      />
    </MobilePage>
  );
}
