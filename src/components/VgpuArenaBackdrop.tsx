import React, { useEffect, useRef, useState } from 'react';
import { clock, effect, frame, frameLoop, init, surface, type FrameLoopHandle } from 'vgpu';
import velorixArenaShader from '../shaders/velorixArena.wgsl';

interface VgpuArenaBackdropProps {
  isDark: boolean;
  className?: string;
}

export const VgpuArenaBackdrop: React.FC<VgpuArenaBackdropProps> = ({ isDark, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const effectRef = useRef<ReturnType<typeof effect> | null>(null);
  const [gpuReady, setGpuReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof navigator === 'undefined' || !('gpu' in navigator)) {
      return;
    }

    let disposed = false;
    let loop: FrameLoopHandle | undefined;
    let gpu: Awaited<ReturnType<typeof init>> | undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    void (async () => {
      try {
        gpu = await init();
        if (disposed) {
          gpu.dispose();
          return;
        }
        const canvasSurface = surface(gpu, canvas, { dpr: [1, 2] });
        const arenaEffect = effect(gpu, velorixArenaShader, {
          label: 'velorix-arena-backdrop',
          set: {
            params: {
              texel: canvasSurface.texelSize,
              time: 0,
              darkMode: isDark ? 1 : 0,
            },
          },
        });
        effectRef.current = arenaEffect;

        canvasSurface.onResize(() => {
          arenaEffect.set({ params: { texel: canvasSurface.texelSize } });
        });

        if (prefersReducedMotion) {
          frame(gpu, (f) => {
            f.pass(canvasSurface, arenaEffect);
          });
        } else {
          const timer = clock(gpu);
          loop = frameLoop(gpu, (f) => {
            arenaEffect.set({ params: { time: timer.time } });
            f.pass(canvasSurface, arenaEffect);
          });
        }
        setGpuReady(true);
      } catch {
        // Fallback CSS tactical grid remains active when WebGPU adapter is unavailable
        setGpuReady(false);
      }
    })();

    return () => {
      disposed = true;
      effectRef.current = null;
      loop?.stop();
      gpu?.dispose();
    };
  }, []);

  useEffect(() => {
    if (effectRef.current) {
      effectRef.current.set({ params: { darkMode: isDark ? 1 : 0 } });
    }
  }, [isDark]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {/* Crisp CSS architectural grid fallback when WebGPU is unavailable */}
      <div
        className="absolute inset-0 bg-[radial-gradient(circle_at_68%_22%,rgba(0,0,0,0.04),transparent_48%)] dark:bg-[radial-gradient(circle_at_68%_22%,rgba(255,255,255,0.06),transparent_52%)]"
      />
      <div className="velorix-tactical-grid absolute inset-0 opacity-[0.45] dark:opacity-[0.35]" />
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 w-full h-full block transition-opacity duration-500 ${
          gpuReady ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};
