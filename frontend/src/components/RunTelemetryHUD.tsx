/**
 * Compact run telemetry (timer · deaths · "Museu [M]" button) + a one-line reference banner
 * shown after the player uses an era mechanic (REFERENCE_CALLOUT).
 * Visible only while 'playing' / 'paused'.
 *
 * Placement (checked against the 9 era HUDs):
 *  - Telemetry pill: LEFT edge at top = max(190px, 36%). Every HUD's top-left block ends above
 *    ~170 px (tallest: the 1999 CHRONAMP window, ~16 + 125 px) and every bottom element (DOS help
 *    line, Win95 taskbar/Start menu, Mac/Flat hint boxes, oscilloscope knobs) stays in the lower
 *    ~35 %. The top-center is NOT free (DOS command bar, Mac menu bar and NES/SNES score rows are
 *    full width) and the left edge is "behind" the runner (levels scroll left → right).
 *  - Banner: horizontally centered, bottom = max(118px, 22%), i.e. just above the hint lines /
 *    taskbar / Win95 yellow tooltip, so it reads like a subtitle without hiding the player.
 * Root is pointer-events-none; only the museum button takes the pointer. Suggested mount: z-[35]
 * (above the era HUD z-20, below pause/victory z-50).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BookOpen, Coins, Landmark, Lightbulb, Package, Pause, ShieldCheck, Skull, Timer } from 'lucide-react';
import { pauseGame } from './eras-hud/PauseScreen';
import { EventBus } from '../core/EventBus';
import { ERA_CONFIGS } from '../core/EraManager';
import { AchievementSystem } from '../core/AchievementSystem';
import type { EraId, RunStats } from '../core/types';
import { useCompactHud, useEraConfig, useGameState, useInputMode, usePlayerStats } from './eras-hud/hooks';
import { ARTIFACT_TOTAL, ERA_ACCENTS } from './eras-hud/shared';
import { PAD, TOUCH, type InputMode } from '../core/InputMode';
import { ALL_ERAS, eraHotkey } from '../core/types';

/** Troca os tokens das dicas do tutorial pelos controles do dispositivo em uso. */
export function formatTip(text: string, mode: InputMode): string {
  const L = mode === 'touch' ? TOUCH : PAD;
  const kb = mode === 'keyboard';
  return text
    .replace(/\{PULO\}/g, kb ? 'Espaço' : L.jump)
    .replace(/\{DASH\}/g, kb ? 'X' : L.dash)
    .replace(/\{BT\}/g, kb ? 'Shift' : L.bullet)
    .replace(/\{MOUSE\}/g, mode === 'touch' ? 'o dedo' : 'o mouse')
    .replace(/\{ERA:(\d+)\}/g, (_, year: string) => {
      const era = ALL_ERAS.find((e) => ERA_CONFIGS[e].year === Number(year));
      const key = era === undefined ? null : eraHotkey(era);
      if (kb) return key ? `tecla ${key}` : 'clique na barra de eras';
      return mode === 'touch' ? 'toque em ◀ ▶ embaixo' : `${PAD.eras} ou barra de eras`;
    });
}

/** mm:ss (h:mm:ss after one hour). */
export function formatRunTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const two = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`;
}


function initialStats(): RunStats | undefined {
  return EventBus.getLast('STATS_UPDATED')?.stats ?? AchievementSystem.getRunStats();
}

interface Banner {
  key: number;
  era: EraId;
  kind: 'era' | 'callout' | 'tip';
  title: string;
  text: string;
  /** Dica curta (celular): o cartão da era certa pisca na barra de eras. */
  short?: string;
}

/** Long enough to read one sentence calmly; callouts only fire after the player uses a mechanic. */
const BANNER_MS = 9000;
/** Celular: a dica cobre parte da fase, então fica menos tempo. */
const BANNER_MS_COMPACT = 5000;

export function RunTelemetryHUD() {
  const mode = useInputMode();
  const isPad = mode === 'gamepad';
  const gameState = useGameState();
  const config = useEraConfig();
  const reduceMotion = useReducedMotion();
  const accent = ERA_ACCENTS[config.id];
  const compact = useCompactHud();
  const stats = usePlayerStats();

  // --- Timer: last authoritative value + local interpolation while playing ---------------
  const [initial] = useState(() => initialStats());
  const base = useRef({ ms: initial?.elapsedMs ?? 0, at: 0 });
  const running = useRef(false);
  const msAt = (now: number) => base.current.ms + (running.current ? now - base.current.at : 0);
  const [timeText, setTimeText] = useState(() => formatRunTime(initial?.elapsedMs ?? 0));
  const [deaths, setDeaths] = useState(() => initial?.deaths ?? 0);

  const refreshTime = useCallback(() => setTimeText(formatRunTime(msAt(performance.now()))), []);

  useEffect(
    () =>
      EventBus.on('STATS_UPDATED', ({ stats }) => {
        const now = performance.now();
        const shown = msAt(now);
        const incoming = stats.elapsedMs;
        // Ignore small backwards corrections (keeps the clock monotonic); a big drop is a new run.
        const ms = incoming < shown && shown - incoming < 1500 ? shown : incoming;
        base.current = { ms, at: now };
        setDeaths(stats.deaths);
        refreshTime();
      }),
    [refreshTime],
  );

  useEffect(() => {
    const now = performance.now();
    base.current = { ms: msAt(now), at: now };
    running.current = gameState === 'playing';
    refreshTime();
    if (!running.current) return;
    const id = window.setInterval(refreshTime, 250);
    return () => window.clearInterval(id);
  }, [gameState, refreshTime]);

  // --- "Contexto rápido" banner -----------------------------------------------------------
  const [banner, setBanner] = useState<Banner | null>(null);
  const bannerSeq = useRef(0);
  const bannerTimer = useRef<number | undefined>(undefined);

  const showBanner = useCallback((b: Omit<Banner, 'key'>) => {
    // O relógio de BANNER_MS é ligado pelo efeito abaixo, só enquanto o jogo está rodando.
    setBanner({ ...b, key: ++bannerSeq.current });
  }, []);

  useEffect(() => {
    const offCallout = EventBus.on('REFERENCE_CALLOUT', ({ era, title, explanation }) =>
      showBanner({ era, kind: 'callout', title, text: explanation }),
    );
    const offTip = EventBus.on('TUTORIAL_TIP', ({ era, title, text, short }) => showBanner({ era, kind: 'tip', title, text, short }));
    return () => {
      offCallout();
      offTip();
      window.clearTimeout(bannerTimer.current);
    };
  }, [showBanner]);

  // No automatic per-era tip: the level signs already say what to do; the banner only explains
  // the real reference right after the player uses a mechanic (REFERENCE_CALLOUT).
  useEffect(() => {
    if (gameState === 'title' || gameState === 'victory') setBanner(null);
  }, [gameState]);

  // Pausado (cartão de artefato, museu, menu): a dica some e o relógio dela para; ao voltar ao
  // jogo ela reaparece com o tempo cheio — nunca fica por baixo do cartão de "novo artefato".
  const playing = gameState === 'playing';
  useEffect(() => {
    window.clearTimeout(bannerTimer.current);
    if (playing && banner) bannerTimer.current = window.setTimeout(() => setBanner(null), compact ? BANNER_MS_COMPACT : BANNER_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, banner?.key, compact]);

  if (gameState !== 'playing' && gameState !== 'paused') return null;

  const clean = deaths === 0;
  const bannerAccent = banner ? ERA_ACCENTS[banner.era] ?? accent : accent;

  const openMuseum = () => EventBus.emit('CODEX_OPENED', { tab: 'codex' });

  if (compact) {
    // Celular deitado: uma faixa fina no topo substitui o HUD da era + a pílula de tempo.
    // (A camada do HUD é reduzida por useUiScale() ≈0,5 no celular deitado: os px aqui valem ~metade na tela.)
    return (
      <div className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-x-0 top-0 flex items-center gap-6 font-terminal text-[30px] leading-none text-slate-100"
          style={{
            background: 'linear-gradient(rgba(7,8,13,.82), rgba(7,8,13,.6))',
            boxShadow: `inset 0 -2px 0 ${accent}66`,
            paddingLeft: 'max(24px, calc(env(safe-area-inset-left) * 1.8))',
            paddingRight: 'max(24px, calc(env(safe-area-inset-right) * 1.8))',
            height: 60,
          }}
        >
          <span className="font-pixel text-[22px]" style={{ color: accent }}>{config.year}</span>
          <span className="flex items-center gap-2 tabular-nums" title="Moedas">
            <Coins size={24} className="text-amber-300" />
            {stats.coins}
          </span>
          <span className="flex items-center gap-2 tabular-nums" title="Artefatos">
            <Package size={24} style={{ color: accent }} />
            {stats.artifacts.length}/{ARTIFACT_TOTAL}
          </span>
          <span className="flex items-center gap-2 tabular-nums" title="Mortes">
            {clean ? <ShieldCheck size={24} className="text-emerald-400" /> : <Skull size={24} className="text-rose-400" />}
            <span className={clean ? 'text-emerald-300' : 'text-rose-200'}>{deaths}</span>
          </span>
          <span className="flex items-center gap-2 tabular-nums" title="Tempo">
            <Timer size={24} style={{ color: accent }} />
            {timeText}
          </span>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Museu"
            onPointerDown={(e) => e.preventDefault()}
            onClick={openMuseum}
            className="pointer-events-auto ml-auto flex h-[48px] items-center gap-2 px-4 font-pixel text-[16px] outline-none"
            style={{ background: `${accent}26`, boxShadow: `inset 0 0 0 2px ${accent}99` }}
          >
            <Landmark size={24} style={{ color: accent }} />
            Museu
          </button>
          {/* Sem a barra de eras no celular deitado, a pausa (e o reiniciar, dentro dela) mora aqui. */}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Pausar"
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => pauseGame()}
            className="pointer-events-auto flex h-[48px] w-[64px] items-center justify-center outline-none"
            style={{ background: `${accent}26`, boxShadow: `inset 0 0 0 2px ${accent}99` }}
          >
            <Pause size={28} style={{ color: accent }} />
          </button>
        </div>

        <div
          className="absolute left-1/2 top-[72px] flex w-[min(1100px,70%)] -translate-x-1/2 justify-center"
          // Pausado: esconde na hora (a animação de saída pode não terminar se o cartão abre logo após a dica).
          style={{ visibility: playing ? 'visible' : 'hidden' }}
        >
          <AnimatePresence mode="wait">
            {banner && playing && (
              <motion.div
                key={banner.key}
                role="status"
                aria-live="polite"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
                className="max-w-full px-4 py-2 font-terminal text-[28px] leading-[1.1] text-slate-100"
                style={{ background: 'rgba(7,8,13,.78)', boxShadow: `inset 4px 0 0 ${bannerAccent}` }}
              >
                <span className="line-clamp-2">
                  {/* Mesmo rótulo do PC: diz se é dica de jogo ou referência histórica. */}
                  <span className="mr-2 font-pixel text-[16px] uppercase" style={{ color: bannerAccent }}>
                    {banner.kind === 'tip' ? 'Dica' : banner.kind === 'era' ? `Contexto · ${ERA_CONFIGS[banner.era]?.year ?? ''}` : 'Referência'}
                  </span>
                  <span className="font-bold text-white">{banner.title}</span>
                  <span className="text-slate-300">
                    {' — '}
                    {banner.kind === 'tip' ? (banner.short ? formatTip(banner.short, mode) : formatTip(banner.text, mode)) : banner.text}
                  </span>
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0">
      {/* Telemetry pill */}
      <div className="absolute left-3 flex items-center gap-2" style={{ top: 'max(190px, 36%)' }}>
        <div
          className="flex items-center gap-2.5 px-2.5 py-1 font-terminal text-[20px] leading-none text-slate-100"
          style={{ background: 'rgba(7,8,13,.78)', boxShadow: `inset 0 0 0 1px ${accent}66, 0 2px 8px rgba(0,0,0,.4)` }}
        >
          <span className="flex items-center gap-1.5 tabular-nums" title="Tempo da run">
            <Timer size={14} style={{ color: accent }} />
            {timeText}
          </span>
          <span className="h-4 w-px bg-white/15" />
          <span
            className="flex items-center gap-1.5 tabular-nums"
            title={clean ? 'Nenhuma morte nesta run: Kernel Panic Zero ativo' : 'Mortes nesta run'}
          >
            {clean ? <ShieldCheck size={14} className="text-emerald-400" /> : <Skull size={14} className="text-rose-400" />}
            <span className={clean ? 'text-emerald-300' : 'text-rose-200'}>{deaths}</span>
          </span>
        </div>
        <button
          type="button"
          tabIndex={-1}
          title="Museu & Referências Históricas [M]"
          onPointerDown={(e) => e.preventDefault()}
          onClick={openMuseum}
          // Mesmo "pill" escuro do tempo/mortes ao lado: legível sobre qualquer era (inclusive as claras).
          className="pointer-events-auto flex items-center gap-2 self-stretch px-2.5 font-pixel text-[9px] leading-none tracking-wider text-slate-100 outline-none transition-[filter] hover:brightness-125"
          style={{ background: 'rgba(7,8,13,.78)', boxShadow: `inset 0 0 0 1px ${accent}66, 0 2px 8px rgba(0,0,0,.4)` }}
        >
          <Landmark size={14} style={{ color: accent }} />
          <span>MUSEU</span>
          {mode !== 'touch' && (
            <span
              // Press Start 2P sobra espaço embaixo do glifo: 2px de respiro no topo centralizam a letra.
              className="flex h-[16px] min-w-[16px] items-center justify-center px-[4px] pt-[2px] text-[8px] leading-none"
              style={{ color: accent, boxShadow: `inset 0 0 0 1px ${accent}88` }}
            >
              {isPad ? 'SELECT' : 'M'}
            </span>
          )}
        </button>
      </div>

      {/* "Contexto rápido" banner */}
      <div
        className="absolute left-1/2 flex w-[min(680px,92%)] -translate-x-1/2 justify-center"
        // Pausado: esconde na hora (a animação de saída pode não terminar se o cartão abre logo após a dica).
        style={{ bottom: 'max(118px, 22%)', visibility: playing ? 'visible' : 'hidden' }}
      >
        <AnimatePresence mode="wait">
          {banner && playing && (
            <motion.div
              key={banner.key}
              role="status"
              aria-live="polite"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ duration: 0.22 }}
              className="flex max-w-full items-start gap-2 px-3 py-1.5 font-terminal text-[18px] leading-[1.1] text-slate-100"
              style={{ background: 'rgba(7,8,13,.8)', boxShadow: `inset 3px 0 0 ${bannerAccent}, 0 4px 14px rgba(0,0,0,.45)` }}
            >
              {banner.kind !== 'callout' ? (
                <Lightbulb size={15} className="mt-[2px] shrink-0" style={{ color: bannerAccent }} />
              ) : (
                <BookOpen size={15} className="mt-[2px] shrink-0" style={{ color: bannerAccent }} />
              )}
              <span className="line-clamp-2">
                <span className="mr-1.5 font-pixel text-[9px] uppercase" style={{ color: bannerAccent }}>
                  {banner.kind === 'tip' ? 'Dica' : banner.kind === 'era' ? `Contexto rápido · ${ERA_CONFIGS[banner.era]?.year ?? ''}` : 'Referência'}
                </span>
                <span className="font-bold text-white">{banner.title}</span>
                <span className="text-slate-300"> — {banner.kind === 'tip' ? formatTip(banner.text, mode) : banner.text}</span>
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default RunTelemetryHUD;
