import { motion } from 'framer-motion';

interface BrandLogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ compact = false, size = 'md' }: BrandLogoProps) {
  const imgSize =
    size === 'lg' ? 'h-16 w-16 rounded-2xl' : size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-10 w-10 rounded-xl';

  return (
    <div className="group flex items-center gap-3 select-none">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        whileHover={{ scale: 1.06 }}
        className={`relative shrink-0 overflow-hidden bg-white p-0.5 shadow-lg ring-2 ring-orange-400/40 tricolour-glow ${imgSize}`}
      >
        <img
          src="/logo.jpg"
          alt="AI Calculator Y official logo"
          className="h-full w-full rounded-[inherit] object-cover"
        />
        <span className="pointer-events-none absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#060918] bg-[#138808]" />
      </motion.div>

      {!compact && (
        <div className="flex flex-col leading-tight">
          <div className="flex items-center gap-1">
            <span className="text-[15px] font-extrabold tracking-tight text-[var(--text-primary)]">
              AI Calculator
            </span>
            <span className="tricolour-text text-[16px] font-black">Y</span>
          </div>
          <span className="text-[10.5px] font-medium text-[var(--text-muted)]">
            All Calculations in One Place
          </span>
        </div>
      )}
    </div>
  );
}
