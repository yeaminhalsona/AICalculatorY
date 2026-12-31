import { AnimatePresence, motion } from 'framer-motion';

export function LoadingScreen({ visible }: { visible: boolean }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.32 }}
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#060918]"
          aria-label="Loading AI Calculator Y"
        >
          <motion.div
            animate={{ y: [0, -6, 0], scale: [1, 1.03, 1] }}
            transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
            className="h-24 w-24 overflow-hidden rounded-3xl bg-white p-1 shadow-[0_0_45px_rgba(255,153,51,0.35)] ring-2 ring-orange-400/50"
          >
            <img
              src="/logo.jpg"
              alt="AI Calculator Y"
              className="h-full w-full rounded-[20px] object-cover"
            />
          </motion.div>
          <div className="mt-5 text-xl font-extrabold tracking-tight text-white">
            AI Calculator <span className="tricolour-text">Y</span>
          </div>
          <p className="mt-1 text-xs font-medium text-slate-400">
            All Calculations in One Place
          </p>
          <div className="mt-5 h-1 w-40 overflow-hidden rounded-full bg-white/10">
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '100%' }}
              transition={{ repeat: Infinity, duration: 1.1, ease: 'easeInOut' }}
              className="tricolour-gradient h-full w-1/2 rounded-full"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
