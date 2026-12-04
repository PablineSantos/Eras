/**
 * Controles de toque (celular na horizontal): direcional de 8 direções à esquerda,
 * botões de ação à direita. Cada toque vira tecla virtual (virtualKey), o mesmo
 * caminho do controle físico — Player/menus não sabem que é toque.
 *
 * Também: aviso "gire o celular" em retrato e tela cheia + trava horizontal no 1º toque.
 */
import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { ChevronLeft, ChevronRight, Lock, RotateCw } from 'lucide-react';
import { EraManager } from '../core/EraManager';
import { EventBus } from '../core/EventBus';
import { cycleEra, virtualKey, type VirtualAction } from '../core/GamepadBridge';
import { isTouchDevice } from '../core/InputMode';
import { useEraConfig, useGameState, useInputMode, useUnlockedEras } from './eras-hud/hooks';
import { ERA_ACCENTS } from './eras-hud/shared';
import { pauseGame } from './eras-hud/PauseScreen';

/** Captura o dedo no controle (se o navegador recusar, segue sem captura). */
function capture(e: ReactPointerEvent): void {
  try {
    e.currentTarget.setPointerCapture(e.pointerId);
  } catch {
    /* ponteiro sintético/inválido */
  }
}

type Dir = 'left' | 'right' | 'up' | 'down';

/** Tamanhos base (tela alta); em telas baixas tudo encolhe por controlScale(). */
let STICK_SIZE = 132;
let KNOB_SIZE = 56;
let STICK_RADIUS = (STICK_SIZE - KNOB_SIZE) / 2;

/**
 * Tamanho dos controles pelo tamanho FÍSICO da tela (pontos do aparelho), não pelo layout:
 * no iPhone a página é reduzida pelo Safari (IosViewport, ~55%), então 132 px de layout
 * viravam ~72 pt na tela — pequeno para o polegar.
 * Meta: direcional com ~36% da altura física (≈140 pt num iPhone deitado), entre 110 e 170 pt.
 */
function controlScale(): number {
  const landscape = window.matchMedia('(orientation: landscape)').matches;
  const physW = landscape ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
  const physH = landscape ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
  // Quantos pontos físicos vale 1 px de layout (1 sem redução; ~0,55 no iPhone com IosViewport).
  const pageScale = Math.min(1, physW / window.innerWidth);
  const targetPt = Math.min(170, Math.max(110, physH * 0.36));
  return targetPt / 132 / pageScale;
}

function applyStickScale(k: number): void {
  STICK_SIZE = Math.round(132 * k);
  KNOB_SIZE = Math.round(56 * k);
  STICK_RADIUS = (STICK_SIZE - KNOB_SIZE) / 2;
}
const DEADZONE = 16;

/** Ângulo → até duas direções (8 setores de 45°). */
function dirsFor(dx: number, dy: number): Set<Dir> {
  const out = new Set<Dir>();
  if (Math.hypot(dx, dy) < DEADZONE) return out;
  const sector = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)); // -4..4, 0 = direita
  const s = ((sector % 8) + 8) % 8;
  if (s === 7 || s === 0 || s === 1) out.add('right');
  if (s >= 3 && s <= 5) out.add('left');
  if (s >= 1 && s <= 3) out.add('down');
  if (s >= 5 && s <= 7) out.add('up');
  return out;
}

/**
 * Rede de segurança para controles "presos" (dedo solto fora do controle no iPhone):
 * solta o controle se o dedo sair em qualquer lugar da tela, se não houver mais nenhum dedo
 * na tela, se o jogo pausar (cartão/menu) ou se o navegador perder o foco.
 */
function useReleaseGuard(pointer: { current: number | null }, release: () => void): void {
  const rel = useRef(release);
  rel.current = release;
  useEffect(() => {
    const onPointerEnd = (e: PointerEvent) => {
      if (pointer.current !== null && e.pointerId === pointer.current) rel.current();
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (pointer.current !== null && e.touches.length === 0) rel.current();
    };
    const onLost = () => {
      if (pointer.current !== null) rel.current();
    };
    const offState = EventBus.on('GAME_STATE_CHANGED', ({ state }) => {
      if (state !== 'playing') onLost();
    });
    window.addEventListener('pointerup', onPointerEnd, true);
    window.addEventListener('pointercancel', onPointerEnd, true);
    window.addEventListener('touchend', onTouchEnd, true);
    window.addEventListener('touchcancel', onTouchEnd, true);
    window.addEventListener('blur', onLost);
    document.addEventListener('visibilitychange', onLost);
    return () => {
      offState();
      window.removeEventListener('pointerup', onPointerEnd, true);
      window.removeEventListener('pointercancel', onPointerEnd, true);
      window.removeEventListener('touchend', onTouchEnd, true);
      window.removeEventListener('touchcancel', onTouchEnd, true);
      window.removeEventListener('blur', onLost);
      document.removeEventListener('visibilitychange', onLost);
    };
  }, [pointer]);
}

function Stick({ accent }: { accent: string }) {
  const base = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  const held = useRef<Set<Dir>>(new Set());
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const apply = (raw: Set<Dir>) => {
    // "Para cima" vira a seta ↑, que também é tecla de pulo: no toque só o botão A pula.
    const next = new Set<Dir>([...raw].filter((d) => d !== 'up'));
    for (const d of held.current) if (!next.has(d)) virtualKey(d, false);
    for (const d of next) if (!held.current.has(d)) virtualKey(d, true);
    held.current = next;
  };

  const move = (e: ReactPointerEvent) => {
    const r = base.current!.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > STICK_RADIUS) {
      dx = (dx / len) * STICK_RADIUS;
      dy = (dy / len) * STICK_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    apply(dirsFor(dx, dy));
  };

  const releaseStick = () => {
    pointer.current = null;
    setKnob({ x: 0, y: 0 });
    apply(new Set());
  };
  const end = (e: ReactPointerEvent) => {
    if (e.pointerId !== pointer.current) return;
    releaseStick();
  };
  useReleaseGuard(pointer, releaseStick);

  useEffect(() => () => apply(new Set()), []);

  return (
    <div
      ref={base}
      role="group"
      aria-label="Direcional"
      className="pointer-events-auto relative rounded-full"
      style={{
        width: STICK_SIZE,
        height: STICK_SIZE,
        background: 'radial-gradient(circle, rgba(15,17,26,.35), rgba(15,17,26,.6))',
        boxShadow: `inset 0 0 0 2px ${accent}55`,
        touchAction: 'none',
      }}
      onPointerDown={(e) => {
        if (pointer.current !== null) return;
        pointer.current = e.pointerId;
        capture(e);
        move(e);
      }}
      onPointerMove={(e) => e.pointerId === pointer.current && move(e)}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    >
      <div
        className="absolute rounded-full"
        style={{
          width: KNOB_SIZE,
          height: KNOB_SIZE,
          left: STICK_SIZE / 2 - KNOB_SIZE / 2 + knob.x,
          top: STICK_SIZE / 2 - KNOB_SIZE / 2 + knob.y,
          background: `${accent}55`,
          boxShadow: `inset 0 0 0 2px ${accent}AA`,
        }}
      />
    </div>
  );
}

/**
 * Barra de eras do toque: fica embaixo, entre o direcional e os botões de ação.
 * ◀ ▶ trocam para a era liberada anterior/seguinte; tocar num ano vai direto para ela.
 * (Substitui o gesto de deslizar, que não funcionava de forma confiável no iPhone.)
 */
/** Recorte de cantos chanfrados, igual ao da linha do tempo do PC. */
const CARD_NOTCH =
  'polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px)';

function TouchEraBar({ accent }: { accent: string }) {
  const config = useEraConfig();
  const unlocked = useUnlockedEras();
  const strip = useRef<HTMLDivElement>(null);
  // Era sugerida pela dica do obstáculo: o cartão dela pisca até o jogador trocar (ou 15 s).
  const [hint, setHint] = useState<number | null>(null);
  useEffect(
    () =>
      EventBus.on('TUTORIAL_TIP', ({ era }) => {
        if (era !== EraManager.getCurrentEra()) setHint(era);
      }),
    [],
  );
  useEffect(() => {
    if (hint === null) return;
    if (hint === config.id) {
      setHint(null);
      return;
    }
    const id = window.setTimeout(() => setHint(null), 15000);
    return () => window.clearTimeout(id);
  }, [hint, config.id]);
  // Mantém visível a era sugerida (ou a atual) na faixa, que rola na horizontal se não couber.
  useEffect(() => {
    const target = strip.current?.querySelector(hint !== null ? '[data-hint]' : '[data-current]');
    target?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [config.id, hint]);
  const go = (id: number) => {
    if (id === config.id) return;
    EventBus.emit('PLAY_SFX', { sound: 'click' });
    EraManager.setEra(id, 'timeline');
  };
  const arrow = (dir: 1 | -1) => (
    <button
      type="button"
      aria-label={dir < 0 ? 'Era anterior' : 'Próxima era'}
      onPointerDown={(e) => {
        e.preventDefault();
        cycleEra(dir);
      }}
      className="pointer-events-auto flex h-[72px] w-[64px] shrink-0 items-center justify-center"
      style={{ clipPath: CARD_NOTCH, background: 'rgba(14,16,25,.92)', boxShadow: `inset 0 0 0 3px ${accent}` }}
    >
      {dir < 0 ? <ChevronLeft size={40} color={accent} /> : <ChevronRight size={40} color={accent} />}
    </button>
  );
  return (
    <div className="mx-4 mb-1 flex min-w-0 max-w-[1100px] flex-1 items-center gap-2">
      {arrow(-1)}
      <div ref={strip} className="pointer-events-auto flex min-w-0 flex-1 gap-1.5 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        {EraManager.getAllConfigs().map((c) => {
          const on = c.id === config.id;
          const open = unlocked.includes(c.id);
          const a = ERA_ACCENTS[c.id];
          return (
            <button
              key={c.id}
              type="button"
              data-current={on ? '' : undefined}
              data-hint={c.id === hint ? '' : undefined}
              disabled={!open}
              aria-label={open ? `Ir para ${c.year}` : `${c.year} bloqueada`}
              onPointerDown={(e) => {
                e.preventDefault();
                if (open) go(c.id);
              }}
              // Mesmo "cartucho" da linha do tempo do PC (TimelineSelector), em versão compacta:
              // faixa colorida no topo, ano em pixel, nome da era (ou ??????), cadeado se bloqueada.
              className={`relative flex h-[72px] w-[150px] shrink-0 flex-col justify-center px-2.5 text-left ${c.id === hint ? 'eras-hint' : ''}`}
              style={{
                clipPath: CARD_NOTCH,
                background: on
                  ? `linear-gradient(180deg, ${a}40, ${a}12)`
                  : open
                    ? 'rgba(14,16,25,.92)'
                    : 'repeating-linear-gradient(135deg, rgba(10,11,17,.92) 0 6px, rgba(13,15,22,.92) 6px 12px)',
                boxShadow: on
                  ? `inset 0 0 0 3px ${a}, inset 0 -5px 0 ${a}66`
                  : c.id === hint
                    ? `inset 0 0 0 3px ${a}, 0 0 18px ${a}`
                    : `inset 0 0 0 1px rgba(255,255,255,${open ? 0.1 : 0.05})`,
              }}
            >
              <span className="absolute inset-x-0 top-0 h-[4px]" style={{ background: a, opacity: open ? 0.95 : 0.2 }} />
              <span className="flex items-center gap-1.5">
                <span
                  className="font-pixel text-[20px] leading-none"
                  style={{ color: on ? a : open ? '#E2E8F0' : '#475569', textShadow: on ? `0 0 10px ${a}AA, 2px 2px 0 #000` : '2px 2px 0 #000' }}
                >
                  {c.year}
                </span>
                {on && <span className="ml-auto font-pixel text-[12px]" style={{ color: a }}>◀</span>}
                {!open && <Lock size={15} className="ml-auto text-slate-600" />}
              </span>
              <span
                className="mt-1.5 truncate font-terminal text-[20px] leading-none"
                style={{ color: on ? '#F8FAFC' : open ? '#CBD5E1' : '#475569' }}
              >
                {open ? c.name : '??????'}
              </span>
            </button>
          );
        })}
      </div>
      {arrow(1)}
    </div>
  );
}

function ActionButton({ label, action, size, accent }: { label: string; action: VirtualAction; size: number; accent: string }) {
  const pointer = useRef<number | null>(null);
  const [down, setDown] = useState(false);
  const release = () => {
    if (pointer.current === null) return;
    pointer.current = null;
    setDown(false);
    virtualKey(action, false);
  };
  useEffect(() => release, []);
  useReleaseGuard(pointer, release);
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      className="pointer-events-auto flex select-none items-center justify-center rounded-full font-pixel outline-none"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.28,
        color: '#F8FAFC',
        background: down ? `${accent}99` : 'rgba(15,17,26,.5)',
        boxShadow: `inset 0 0 0 2px ${accent}AA`,
        touchAction: 'none',
      }}
      onPointerDown={(e) => {
        e.preventDefault();
        if (pointer.current !== null) return;
        pointer.current = e.pointerId;
        capture(e);
        setDown(true);
        virtualKey(action, true);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );
}

/** Pede tela cheia + trava horizontal no primeiro toque (gesto exigido pelo navegador). */
function useFullscreenOnFirstTouch(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    const onTouch = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' || document.fullscreenElement) return;
      window.removeEventListener('pointerup', onTouch, true);
      const el = document.documentElement;
      if (!el.requestFullscreen) return; // iPhone (Safari) não suporta: segue com a barra do navegador
      el.requestFullscreen({ navigationUI: 'hide' })
        .then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
        .catch(() => {});
    };
    window.addEventListener('pointerup', onTouch, true);
    return () => window.removeEventListener('pointerup', onTouch, true);
  }, [enabled]);
}

function usePortrait(): boolean {
  const query = '(orientation: portrait)';
  const [portrait, setPortrait] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setPortrait(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return portrait;
}

/** Distância mínima (px), tempo máximo (ms) e "horizontalidade" para contar como deslizar. */
const SWIPE_MIN_DX = 70;
const SWIPE_MAX_MS = 600;

/**
 * Gesto de trocar de era: deslizar o dedo para a ESQUERDA = próxima era liberada; para a DIREITA = anterior.
 * Só conta se o dedo começar numa área livre (não no direcional, nos botões, nem em janelas/pop-ups
 * que se arrastam/clicam), para não roubar os toques do jogo.
 */
function useEraSwipe(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    let start: { id: number; x: number; y: number; t: number } | null = null;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      const el = e.target as HTMLElement | null;
      if (el?.closest('[data-no-swipe], button, .pointer-events-auto, nav')) return;
      start = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
    };
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      const quick = performance.now() - start.t <= SWIPE_MAX_MS;
      start = null;
      if (quick && Math.abs(dx) >= SWIPE_MIN_DX && Math.abs(dx) > Math.abs(dy) * 2) cycleEra(dx < 0 ? 1 : -1);
    };
    const cancel = (e: PointerEvent) => {
      if (start && e.pointerId === start.id) start = null;
    };
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', cancel, true);
    return () => {
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', cancel, true);
    };
  }, [enabled]);
}

export default function TouchControls() {
  const mode = useInputMode();
  const config = useEraConfig();
  const gameState = useGameState();
  const portrait = usePortrait();
  const touch = mode === 'touch' || (mode !== 'gamepad' && isTouchDevice());
  useFullscreenOnFirstTouch(isTouchDevice());
  const blockedByPortrait = touch && portrait && isTouchDevice();
  useEraSwipe(touch && gameState === 'playing' && !blockedByPortrait);

  // Girou para retrato no meio da fase: pausa (o jogo não corre escondido atrás do aviso).
  useEffect(() => {
    if (blockedByPortrait && gameState === 'playing') pauseGame();
  }, [blockedByPortrait, gameState]);

  if (blockedByPortrait) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-[#07080D] px-8 text-center">
        <RotateCw size={48} className="animate-spin text-emerald-400" style={{ animationDuration: '2.5s' }} />
        <div className="font-pixel text-[12px] leading-relaxed text-slate-100">GIRE O CELULAR</div>
        <div className="font-terminal text-[20px] leading-tight text-slate-400">Eras é jogado na horizontal.</div>
      </div>
    );
  }

  if (!touch || gameState !== 'playing') return null;
  const accent = ERA_ACCENTS[config.id];
  const k = controlScale();
  applyStickScale(k);
  return (
    <div
      data-no-swipe
      className="pointer-events-none absolute inset-x-0 bottom-0 z-[50] flex items-end justify-between"
      style={{
        paddingLeft: 'max(16px, env(safe-area-inset-left))',
        paddingRight: 'max(16px, env(safe-area-inset-right))',
        paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
      }}
    >
      <Stick accent={accent} />
      <TouchEraBar accent={accent} />
      <div className="flex items-end gap-3">
        {config.allowBulletTime && <ActionButton label="BT" action="shift" size={Math.round(52 * k)} accent={accent} />}
        {config.allowDash && <ActionButton label="B" action="dash" size={Math.round(62 * k)} accent={accent} />}
        <ActionButton label="A" action="space" size={Math.round(78 * k)} accent={accent} />
      </div>
    </div>
  );
}
