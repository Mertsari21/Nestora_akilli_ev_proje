import React from 'react';

/**
 * Nestora Logo bileşeni.
 * Kullanıcının yüklediği özgün Akıllı Ekolojik Ev amblemini kullanır
 * ve açık / koyu (gece) temaya göre renkleri otomatik uyarlar.
 */
const NESTORA_LOGO_SRC = '/assets/aistudio/Ak_ll__Ekolojik_Ev_Amblemi_5898b489.png';

interface NestoraLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
  sm: 'w-12 h-12',
  md: 'w-14 h-14',
  lg: 'w-16 h-16',
  xl: 'w-24 h-24',
};

export const NestoraLogo: React.FC<NestoraLogoProps> = ({
  size = 'md',
  className = '',
}) => {
  return (
    <div
      className={`relative flex items-center justify-center shrink-0 rounded-2xl overflow-hidden transition-all bg-white dark:bg-slate-900 ring-1 ring-slate-200/80 dark:ring-teal-500/35 shadow-xs dark:shadow-[0_0_16px_-4px_rgba(20,184,166,0.35)] p-1 ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src={NESTORA_LOGO_SRC}
        alt="Nestora Logosu"
        className="w-full h-full object-contain select-none mix-blend-multiply dark:mix-blend-screen dark:invert dark:hue-rotate-180 dark:brightness-110 dark:contrast-110 transition-all duration-300"
      />
    </div>
  );
};
