import React, { useEffect, useRef } from 'react';
import type { AlertLevel, ThemeMode } from '../../types/domain';

interface WeatherRainCanvasProps {
  level: AlertLevel;
  theme: ThemeMode;
  paused?: boolean;
}

interface Drop {
  x: number;
  y: number;
  len: number;
  speed: number;
  opacity: number;
}

/**
 * Layer 2 Weather Motion: Lightweight diagonal rain streaks scaling by PAGASA level.
 * Honors prefers-reduced-motion, Battery-Saver Night Storm mode, and tab visibility.
 */
export const WeatherRainCanvas: React.FC<WeatherRainCanvasProps> = ({
  level,
  theme,
  paused = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (paused || level === 'normal') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = Math.min(window.innerHeight * 0.56, 460));

    const config =
      level === 'red'
        ? { count: 72, speedMin: 9, speedMax: 15, angle: 0.24, baseAlpha: 0.24 }
        : level === 'orange'
          ? { count: 44, speedMin: 6.5, speedMax: 11, angle: 0.18, baseAlpha: 0.19 }
          : { count: 22, speedMin: 4.5, speedMax: 7.5, angle: 0.12, baseAlpha: 0.14 };

    const drops: Drop[] = Array.from({ length: config.count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      len: 14 + Math.random() * 18,
      speed: config.speedMin + Math.random() * (config.speedMax - config.speedMin),
      opacity: config.baseAlpha * (0.5 + Math.random() * 0.8),
    }));

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = Math.min(window.innerHeight * 0.56, 460);
    };

    window.addEventListener('resize', handleResize, { passive: true });

    const render = () => {
      if (document.hidden) {
        animId = requestAnimationFrame(render);
        return;
      }
      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';

      const rgb = theme === 'dark' ? '186, 214, 247' : '255, 255, 255';

      for (const d of drops) {
        // Fade streaks smoothly near horizon mist
        const verticalFade = Math.max(0, 1 - d.y / height);
        ctx.strokeStyle = `rgba(${rgb}, ${(d.opacity * verticalFade).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * config.angle, d.y + d.len);
        ctx.stroke();

        d.x -= d.speed * config.angle;
        d.y += d.speed;

        if (d.y > height) {
          d.y = -d.len;
          d.x = Math.random() * (width + 80);
        }
        if (d.x < -20) {
          d.x = width + 20;
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [level, theme, paused]);

  if (paused || level === 'normal') return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 w-full"
    />
  );
};
