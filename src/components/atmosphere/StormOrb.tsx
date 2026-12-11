import React from 'react';

interface StormOrbProps {
  size?: number;
  calm?: boolean;
}

/**
 * Exact Penpot Radial Gradient Sun/Storm Orb (#fef3c7 -> #f59e0b -> #d97706)
 * with diffused luminous glow (0 0 28px 5px rgba(245,158,11,0.55)) and breathing motion.
 */
export const StormOrb: React.FC<StormOrbProps> = ({ size = 44, calm = false }) => {
  return (
    <div
      aria-hidden="true"
      className="animate-orb-breathe relative shrink-0 rounded-full"
      style={{
        width: size,
        height: size,
        background: calm
          ? 'radial-gradient(circle at 35% 35%, #fef9c3 0%, #fbbf24 68%, #f59e0b 100%)'
          : 'radial-gradient(circle at 35% 35%, #fef3c7 0%, #f59e0b 65%, #d97706 100%)',
        boxShadow: calm
          ? '0 0 24px 4px rgba(251, 191, 36, 0.45)'
          : '0 0 28px 5px rgba(245, 158, 11, 0.55)',
      }}
    />
  );
};
