import { motion } from 'framer-motion';

/** Mobile-first bottom sheet. `expanded` toggles between peek and tall layouts. */
export default function BottomSheet({ children, expanded = true, className = '', onToggle }) {
  return (
    <motion.section
      initial={false}
      animate={{ height: expanded ? '72dvh' : '30dvh' }}
      transition={{ type: 'spring', stiffness: 260, damping: 30 }}
      className={`absolute inset-x-0 bottom-0 z-[500] flex flex-col overflow-hidden rounded-t-3xl bg-white shadow-sheet ${className}`}
    >
      <button
        type="button"
        aria-label="Toggle sheet"
        onClick={onToggle}
        className="flex w-full justify-center py-2"
      >
        <span className="h-1.5 w-12 rounded-full bg-neutral-300" />
      </button>
      <div className="flex-1 overflow-y-auto px-4 pb-4">{children}</div>
    </motion.section>
  );
}
