import { bindNativeViewportScale } from './core/IosViewport';
import { useEffect, useRef } from 'react';
import type Phaser from 'phaser';
import { EraManager } from './core/EraManager';
import { bindGamepad } from './core/GamepadBridge';
import { AchievementSystem } from './core/AchievementSystem';
import { SoundSynthesizer } from './core/SoundSynthesizer';
import { GAME_CONTAINER_ID } from './core/types';
import { createPhaserGame, destroyPhaserGame } from './game/PhaserGame';
import HUDContainer from './components/HUDContainer';
import TimelineSelector from './components/TimelineSelector';
import SoundUnlockNotice from './components/SoundUnlockNotice';
import TouchControls from './components/TouchControls';
import { bindInputModeTracking } from './core/InputMode';

/** Monta o canvas Phaser uma única vez (seguro sob StrictMode). */
function PhaserGame() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let game: Phaser.Game | null = null;
    let cancelled = false;
    // Texturas ASCII/pixel dependem de VT323 e Press Start 2P já carregadas.
    void document.fonts.ready.then(() => {
      if (cancelled || !containerRef.current) return;
      game = createPhaserGame(containerRef.current);
      // Gancho de depuração/testes E2E (apenas em dev).
      if (import.meta.env.DEV) (window as unknown as { __ERAS_GAME__?: Phaser.Game }).__ERAS_GAME__ = game;
    });
    // Celular: girar a tela / entrar em tela cheia muda o container depois do evento
    // de resize que o Phaser escuta, e o canvas ficava pequeno. Reajusta a cada mudança.
    const observer = new ResizeObserver(() => game?.scale.refresh());
    if (containerRef.current) observer.observe(containerRef.current);
    // iPhone: a escala da página muda via meta viewport (IosViewport) e o Safari nem sempre avisa
    // o ResizeObserver — o canvas ficava no tamanho antigo, pequeno no meio da tela.
    // Rede de segurança: se o canvas não encosta em nenhuma borda do container (modo FIT), reajusta.
    const fit = () => {
      const box = containerRef.current?.getBoundingClientRect();
      const cv = containerRef.current?.querySelector('canvas')?.getBoundingClientRect();
      if (!game || !box || !cv || box.width === 0) return;
      const fillsWidth = Math.abs(cv.width - box.width) < 2;
      const fillsHeight = Math.abs(cv.height - box.height) < 2;
      if (!fillsWidth && !fillsHeight) game.scale.refresh();
    };
    const fitInterval = window.setInterval(fit, 1000);
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', fit);
    return () => {
      window.clearInterval(fitInterval);
      window.removeEventListener('resize', fit);
      window.removeEventListener('orientationchange', fit);
      observer.disconnect();
      cancelled = true;
      if (game) destroyPhaserGame(game);
    };
  }, []);

  return <div id={GAME_CONTAINER_ID} ref={containerRef} className="absolute inset-0" />;
}

export default function App() {
  useEffect(() => {
    SoundSynthesizer.init();
    // Subscribes before broadcastInitial so it catches the starting era/state.
    const stopAchievements = AchievementSystem.init();
    const unbindKeys = EraManager.bindKeyboard();
    const unbindGamepad = bindGamepad();
    const unbindInputMode = bindInputModeTracking();
    // iPhone/iPad: o Safari reduz a página inteira (meta viewport) — sem camadas extras de escala.
    const unbindViewport = bindNativeViewportScale();
    EraManager.broadcastInitial();

    // AudioContext só pode iniciar após um gesto do usuário. O GamepadBridge despacha
    // keydown, então controle e teclado passam pelo mesmo desbloqueio.
    // No celular, pointerdown de TOQUE não conta como gesto (Chrome e Safari): o áudio só
    // libera no fim do toque (pointerup/touchend/click). Captura = roda antes dos botões
    // que dão stopPropagation (janelas do Win95, HUD).
    const unlockAudio = () => void SoundSynthesizer.resume();
    const UNLOCK_EVENTS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;
    UNLOCK_EVENTS.forEach((ev) => window.addEventListener(ev, unlockAudio, { capture: true, passive: true }));

    return () => {
      unbindKeys();
      unbindGamepad();
      unbindInputMode();
      unbindViewport();
      stopAchievements();
      UNLOCK_EVENTS.forEach((ev) => window.removeEventListener(ev, unlockAudio, { capture: true }));
    };
  }, []);

  return (
    <div className="w-full h-full flex flex-col bg-black overflow-hidden">
      <div className="relative flex-1 min-h-0">
        <PhaserGame />
        <HUDContainer />
        <TouchControls />
      </div>
      <TimelineSelector />
      <SoundUnlockNotice />
    </div>
  );
}
