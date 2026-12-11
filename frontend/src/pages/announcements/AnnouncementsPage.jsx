import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Megaphone, Pin, Plus, Trash2, X } from 'lucide-react';
import {
  createAnnouncementRequest,
  deleteAnnouncementRequest,
  fetchAnnouncements,
} from '../../api/announcementApi';
import { useAuth } from '../../context/AuthContext';
import {
  MobilePage,
  StaggerItem,
  StaggerList,
} from '../../components/common/MotionPrimitives';

const CATEGORIES = ['All', 'Match Schedule', 'Series', 'Team Division', 'Result', 'General'];

export default function AnnouncementsPage() {
  const { isAdmin } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [formCat, setFormCat] = useState('Match Schedule');
  const [isPinned, setIsPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchAnnouncements(category);
      setAnnouncements(list || []);
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const handlePublish = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createAnnouncementRequest({ title, message, category: formCat, isPinned });
      setTitle('');
      setMessage('');
      setIsPinned(false);
      setSheetOpen(false);
      await loadList();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    await deleteAnnouncementRequest(id);
    setAnnouncements((prev) => prev.filter((a) => a._id !== id));
  };

  return (
    <MobilePage className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">Announcements</h2>
          <p className="text-xs text-slate-400">Official KSC updates &amp; schedules</p>
        </div>
        {isAdmin && (
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setSheetOpen(true)}
            className="min-h-[42px] px-3.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            Publish
          </motion.button>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`min-h-[34px] px-3 rounded-full text-[11px] font-semibold whitespace-nowrap border ${
              category === cat
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-900 text-slate-400 border-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 rounded-2xl bg-slate-900/70 animate-pulse" />
          ))}
        </div>
      ) : announcements.length === 0 ? (
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-6 text-center text-xs text-slate-400">
          <Megaphone className="h-6 w-6 mx-auto mb-2 text-slate-500" />
          No announcements in this category.
        </div>
      ) : (
        <StaggerList className="space-y-2.5">
          {announcements.map((a) => (
            <StaggerItem
              key={a._id}
              className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {a.isPinned && <Pin className="h-3.5 w-3.5 text-amber-400" />}
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300">
                    {a.category}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-500">
                    {new Date(a.createdAt).toLocaleDateString()}
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDelete(a._id)}
                      className="text-slate-500 hover:text-rose-400"
                      aria-label="Delete announcement"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <h3 className="text-sm font-bold text-white">{a.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{a.message}</p>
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
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end justify-center"
            onClick={() => setSheetOpen(false)}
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
                <h3 className="text-base font-bold text-white">Publish Announcement</h3>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 flex items-center justify-center text-slate-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handlePublish} className="space-y-3">
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Title *"
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white"
                />
                <select
                  value={formCat}
                  onChange={(e) => setFormCat(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <textarea
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write announcement details..."
                  className="w-full p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white"
                />
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-900"
                  />
                  Pin to top
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full min-h-[48px] rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
                >
                  {saving ? 'Publishing...' : 'Publish'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MobilePage>
  );
}
