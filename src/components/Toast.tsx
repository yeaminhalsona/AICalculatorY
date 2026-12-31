import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { useAppState } from '../hooks/useAppState';

export function ToastContainer() {
  const { toasts } = useAppState();

  return (
    <div
      className="pointer-events-none fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="glass-panel-elevated pointer-events-auto flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] shadow-xl"
          >
            {toast.tone === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />}
            {toast.tone === 'error' && <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />}
            {toast.tone === 'info' && <Info className="h-4 w-4 shrink-0 text-sky-400" />}
            <span>{toast.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
