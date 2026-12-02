/**
 * Overlay React sobre o canvas Phaser: HUD temático da era, janelas
 * interativas, toasts e telas de título/vitória. Raiz pointer-events-none.
 */
import { useEffect } from 'react';
import type { ComponentType } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { HudTheme } from '../core/types';
import { useCompactHud, useEraConfig, useGameState, usePlayerStats, useUiScale, useUnlockedEras } from './eras-hud/hooks';
import type { HudProps } from './eras-hud/shared';
import PunchCardHud from './eras-hud/PunchCardHud';
import OscilloscopeHud from './eras-hud/OscilloscopeHud';
import MsDosHud from './eras-hud/MsDosHud';
import MacintoshHud from './eras-hud/MacintoshHud';
import ArcadeHud from './eras-hud/ArcadeHud';
import Win95Hud from './eras-hud/Win95Hud';
import WinampHud from './eras-hud/WinampHud';
import AeroHud from './eras-hud/AeroHud';
import FlatHud from './eras-hud/FlatHud';
import NeonHud from './eras-hud/NeonHud';
import { WindowLayer } from './eras-hud/WindowLayer';
import { ArtifactToasts } from './eras-hud/ArtifactToasts';
import TitleScreen from './eras-hud/TitleScreen';
import VictoryScreen from './eras-hud/VictoryScreen';
import PauseScreen, { togglePause, useOverlayPause } from './eras-hud/PauseScreen';
import RunTelemetryHUD from './RunTelemetryHUD';
import ArtifactUnlockCard from './ArtifactUnlockCard';
import MuseumModal from './MuseumModal';
import AchievementToast from './AchievementToast';
import DevWarpPanel from './DevWarpPanel';

const HUDS: Record<HudTheme, ComponentType<HudProps>> = {
  punchcard: PunchCardHud,
  oscilloscope: OscilloscopeHud,
  msdos: MsDosHud,
  macintosh: MacintoshHud,
  arcade8: ArcadeHud,
  arcade16: ArcadeHud,
  win95: Win95Hud,
  winamp: WinampHud,
  aero: AeroHud,
  flat: FlatHud,
  neon: NeonHud,
};

export function HUDContainer() {
  const config = useEraConfig();
  const stats = usePlayerStats();
  const unlocked = useUnlockedEras();
  const gameState = useGameState();
  // Artifact card / museum pause the game without the pause menu behind them.
  const overlayPause = useOverlayPause();
  const Hud = HUDS[config.hudTheme];
  // Celular deitado: o HUD da era não cabe; a faixa compacta do RunTelemetryHUD o substitui.
  const compact = useCompactHud();
  // Interface proporcional à tela: a camada inteira é desenhada em 1/k do tamanho e reduzida por k.
  const k = useUiScale();

  // Esc / P pausam; na pausa, Esc é tratado pela própria PauseScreen.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.key === 'Escape' && gameState === 'playing') || e.code === 'KeyP') {
        e.preventDefault();
        togglePause();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameState]);

  return (
    <div
      className="eras-hud-zoom pointer-events-none absolute left-0 top-0 select-none overflow-hidden"
      style={{ width: `${100 / k}%`, height: `${100 / k}%`, transform: `scale(${k})`, transformOrigin: '0 0' }}
    >
      {/* Janelas: posicionadas em pixels reais do canvas (viewport.ts), então desfazem a escala. */}
      <div
        className="eras-hud-unzoom absolute left-0 top-0 z-10"
        style={{ width: `${100 * k}%`, height: `${100 * k}%`, transform: `scale(${1 / k})`, transformOrigin: '0 0' }}
      >
        <WindowLayer gameState={gameState} />
      </div>

      {/* HUD temático — só opacidade (sem transform) na transição */}
      <div className="absolute inset-0 z-20">
        <AnimatePresence>
          {!compact && (gameState === 'playing' || gameState === 'paused') && (
            <motion.div
              key={config.hudTheme}
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Hud config={config} stats={stats} unlocked={unlocked} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="absolute inset-0 z-30">
        <ArtifactToasts />
      </div>

      {/* Run telemetry + "contexto rápido" banner, above the era HUD */}
      <div className="absolute inset-0 z-[35]">
        <RunTelemetryHUD />
      </div>
      <div className="absolute inset-0 z-40">
        <ArtifactUnlockCard />
      </div>

      <AnimatePresence>
        {gameState === 'title' && <TitleScreen key="title" />}
        {gameState === 'paused' && !overlayPause && <PauseScreen key="paused" config={config} />}
        {gameState === 'victory' && <VictoryScreen key="victory" stats={stats} />}
      </AnimatePresence>

      {/* Museum (z-70) sits over pause/victory; achievement toasts go above it so
          unlocks earned inside the museum (reading lore) are still visible. */}
      <MuseumModal />
      <div className="absolute inset-0 z-[75]">
        <AchievementToast />
      </div>
      <div className="pointer-events-none absolute inset-0 z-[80]">
        <DevWarpPanel />
      </div>
    </div>
  );
}

export default HUDContainer;
