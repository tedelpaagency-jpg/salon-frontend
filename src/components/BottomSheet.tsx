import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect } from 'react';
import { springPresets } from '@/lib/format';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function BottomSheet({ open, onClose, title, subtitle, children }: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 90 || info.velocity.y > 400) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
          />

          <motion.div
            initial={{ y: '100%', opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={springPresets.smooth}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.35 }}
            onDragEnd={handleDragEnd}
            className="relative z-10 w-full md:max-w-lg bg-white border border-[#e5e7eb] rounded-t-2xl md:rounded-xl max-h-[90dvh] flex flex-col overflow-hidden"
          >
            <div className="flex justify-center pt-2.5 pb-1 md:hidden">
              <div className="w-10 h-1 rounded-full bg-[#d1d5db]" />
            </div>

            <div className="flex items-start justify-between px-5 pt-3 pb-3 border-b border-[#f2f2f2]">
              <div>
                <h2 className="text-[18px] font-semibold text-[#111827] leading-tight">{title}</h2>
                {subtitle && <p className="text-[13px] text-[#5f6672] mt-0.5">{subtitle}</p>}
              </div>
              <motion.button
                whileTap={{ scale: 0.92 }}
                onClick={onClose}
                aria-label="Cerrar"
                className="w-9 h-9 -mr-1.5 rounded-lg flex items-center justify-center text-[#5f6672] hover:bg-[#f3f4f6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            <div className="p-5 overflow-y-auto overscroll-contain pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
