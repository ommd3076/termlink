import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useToast } from '../lib/ToastContext';
import './Toast.css';

/** Inline forest confirmation. Sits in a section header rather than floating over the page. */
export function Toast() {
  const { toast } = useToast();
  const reduce = useReducedMotion();

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {toast && (
        <motion.p
          key={toast.id}
          role="status"
          className="toast mono"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={reduce ? { duration: 0 } : { duration: 0.18, ease: 'easeOut' }}
        >
          {toast.text}
        </motion.p>
      )}
    </AnimatePresence>
  );
}
