import { AnimatePresence, motion } from 'framer-motion';

export default function BallEventOverlay({ event }) {
  return (
    <AnimatePresence>
      {event && (
        <motion.div
          key={event.id}
          initial={{ opacity: 0, scale: 0.65, y: -16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: -12 }}
          transition={{ type: 'spring', stiffness: 450, damping: 24 }}
          className="fixed top-20 inset-x-0 z-50 flex justify-center pointer-events-none px-4"
        >
          <div
            className={`px-6 py-3 rounded-2xl font-black text-base tracking-wider shadow-2xl border ${
              event.type === 'SIX'
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : event.type === 'FOUR'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                  : 'bg-rose-600 text-white border-rose-400'
            }`}
          >
            {event.label}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
