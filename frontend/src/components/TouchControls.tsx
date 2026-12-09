/**
 * Controles de toque (celular na horizontal): direcional de 8 direções à esquerda,
 * botões de ação à direita. Cada toque vira tecla virtual (virtualKey), o mesmo
 * caminho do controle físico — Player/menus não sabem que é toque.
 *
 * Também: aviso "gire o celular" em retrato e tela cheia + trava horizontal no 1º toque.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { ChevronLeft, ChevronRight, Lock, RotateCw } from 'lucide-react';
import { EraManager } from '../core/EraManager';
import { EventBus } from '../core/EventBus';
import { cycleEra, virtualKey, type VirtualAction } from '../core/GamepadBridge';
import { isTouchDevice } from '../core/InputMode';
import { IS_IOS } from '../core/IosViewport';
import { useCompactHud, useEraConfig, useGameState, useInputMode, useUnlockedEras } from './eras-hud/hooks';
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
function useReleaseGuard(
  pointer: { current: number | null },
  release: () => void,
  /** Área onde o dedo que segura o controle pode estar (com folga). */
  zone: () => DOMRect | null,
  margin: () => number,
): void {
  const rel = useRef(release);
  rel.current = release;
  const area = useRef({ zone, margin });
  area.current = { zone, margin };
  useEffect(() => {
    const onPointerEnd = (e: PointerEvent) => {
      if (pointer.current !== null && e.pointerId === pointer.current) rel.current();
    };
    // iPhone às vezes não entrega o pointerup (ex.: segurando → na parede da chaminé e tocando A):
    // a cada toque que começa/termina, se nenhum dedo está mais sobre o controle, solta.
    const fingerOnControl = (list: TouchList): boolean => {
      const r = area.current.zone();
      if (!r) return true;
      const m = area.current.margin();
      for (let i = 0; i < list.length; i++) {
        const { clientX: x, clientY: y } = list[i];
        if (x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m) return true;
      }
      return false;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (pointer.current !== null && (e.touches.length === 0 || !fingerOnControl(e.touches))) rel.current();
    };
    const onLost = () => {
      if (pointer.current !== null) rel.current();
    };
    const offState = EventBus.on('GAME_STATE_CHANGED', ({ state }) => {
      if (state !== 'playing') onLost();
    });
    window.addEventListener('pointerup', onPointerEnd, true);
    window.addEventListener('pointercancel', onPointerEnd, true);
    window.addEventListener('touchstart', onTouchEnd, true);
    window.addEventListener('touchend', onTouchEnd, true);
    window.addEventListener('touchcancel', onTouchEnd, true);
    window.addEventListener('blur', onLost);
    document.addEventListener('visibilitychange', onLost);
    return () => {
      offState();
      window.removeEventListener('pointerup', onPointerEnd, true);
      window.removeEventListener('pointercancel', onPointerEnd, true);
      window.removeEventListener('touchstart', onTouchEnd, true);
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
  // Com a captura o polegar pode escorregar para fora do círculo: folga de um direcional inteiro.
  useReleaseGuard(pointer, releaseStick, () => base.current?.getBoundingClientRect() ?? null, () => STICK_SIZE);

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
        // Já "segurando" com outro id = o fim do toque anterior se perdeu: este dedo assume.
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

/**
 * Destaque da barra de eras: a era recém-liberada (artefato coletado) ou a sugerida pela dica do
 * obstáculo. Só aparece se a era já estiver liberada e some apenas quando o jogador troca para ela.
 */
let hintEra: number | null = null;
let knownUnlocked: number[] = EraManager.getUnlocked();
const hintListeners = new Set<() => void>();
function setHintEra(era: number | null): void {
  if (hintEra === era) return;
  hintEra = era;
  hintListeners.forEach((l) => l());
}
const getHint = (): number | null => hintEra;
function subscribeHint(l: () => void): () => void {
  hintListeners.add(l);
  return () => hintListeners.delete(l);
}
EventBus.on('ERAS_UNLOCKED', ({ unlocked }) => {
  const fresh = unlocked.filter((e) => !knownUnlocked.includes(e));
  knownUnlocked = [...unlocked];
  if (fresh.length) setHintEra(fresh[fresh.length - 1]);
});
EventBus.on('TUTORIAL_TIP', ({ era }) => {
  if (era !== EraManager.getCurrentEra()) setHintEra(era);
});
EventBus.on('ERA_CHANGED', ({ era }) => {
  if (era === hintEra) setHintEra(null);
});
EventBus.on('GAME_RESTART', () => {
  knownUnlocked = EraManager.getUnlocked();
  setHintEra(null);
});

function TouchEraBar({ accent }: { accent: string }) {
  // Mesma proporção nos dois sistemas: no iPhone o Safari já reduz a página inteira (altura virtual 720,
  // IosViewport), então a barra fica em 1. No Android não há essa redução: aplicamos a mesma conta
  // (altura visível ÷ 720) só na barra, para ela ocupar na tela o mesmo espaço que no iPhone.
  const z = IS_IOS ? 1 : Math.max(0.4, Math.min(1, (window.visualViewport?.height ?? window.innerHeight) / 720));
  const cardH = Math.round(72 * z);
  const config = useEraConfig();
  const unlocked = useUnlockedEras();
  const strip = useRef<HTMLDivElement>(null);
  // Era em destaque (store fora do componente: a barra é desmontada quando o jogo pausa, e o
  // destaque precisa continuar depois que o pop-up do artefato fecha).
  const hint = useSyncExternalStore(subscribeHint, getHint);
  const activeHint = hint !== null && hint !== config.id && unlocked.includes(hint) ? hint : null;
  // Largura dos cartões: quantos couberem INTEIROS na faixa (mín. 130 px), dividindo o espaço —
  // assim nenhum cartão fica cortado na borda.
  const [cardW, setCardW] = useState(150);
  const minCard = Math.round(130 * z);
  /** Muda a cada medida da faixa: ao aparecer (início/volta da pausa) ela só tem tamanho depois. */
  const [sized, setSized] = useState(0);
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const GAP = 6;
    const fit = () => {
      const w = el.clientWidth;
      if (!w) return;
      const n = Math.max(1, Math.floor((w + GAP) / (minCard + GAP)));
      setCardW((w - GAP * (n - 1)) / n);
      setSized((v) => v + 1);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [minCard]);
  // Sempre mostra a era mais nova já liberada (a barra "anda" conforme o jogador libera eras) e,
  // se couber junto, a era em foco (sugerida ou atual). Rola só a faixa (scrollIntoView rolava a página
  // inteira no iPhone, o que fazia a tela "pular") e só o necessário.
  const scrolled = useRef(false);
  const newest = unlocked.length ? Math.max(...unlocked) : config.id;
  useEffect(() => {
    const el = strip.current;
    if (!el || !el.clientWidth) return;
    const box = el.getBoundingClientRect();
    // Posição do cartão dentro da faixa (independe de offsetParent).
    const span = (sel: string) => {
      const t = el.querySelector<HTMLElement>(sel);
      if (!t) return null;
      const r = t.getBoundingClientRect();
      const left = r.left - box.left + el.scrollLeft;
      return { left, right: left + r.width };
    };
    const last = span(`[data-era="${newest}"]`);
    if (!last) return;
    const focus = span(activeHint !== null ? '[data-hint]' : '[data-current]');
    let lo = last.left;
    let hi = last.right;
    if (focus && Math.max(hi, focus.right) - Math.min(lo, focus.left) <= el.clientWidth) {
      lo = Math.min(lo, focus.left);
      hi = Math.max(hi, focus.right);
    }
    let next = el.scrollLeft;
    if (lo < el.scrollLeft) next = lo;
    else if (hi > el.scrollLeft + el.clientWidth) next = hi - el.clientWidth;
    if (Math.abs(next - el.scrollLeft) < 1) return;
    // Ao montar (a barra some na pausa e volta do início), pula direto; depois, rola suave.
    el.scrollTo({ left: next, behavior: scrolled.current ? 'smooth' : 'auto' });
    scrolled.current = true;
  }, [config.id, activeHint, cardW, newest, sized]);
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
      className="pointer-events-auto flex shrink-0 items-center justify-center"
      style={{ height: cardH, width: Math.round(64 * z), clipPath: CARD_NOTCH, background: 'rgba(14,16,25,.92)', boxShadow: `inset 0 0 0 3px ${accent}` }}
    >
      {dir < 0 ? <ChevronLeft size={Math.round(40 * z)} color={accent} /> : <ChevronRight size={Math.round(40 * z)} color={accent} />}
    </button>
  );
  return (
    <div className="mx-4 mb-1 flex min-w-0 max-w-[1100px] flex-1 items-center gap-2">
      {arrow(-1)}
      <div
        ref={strip}
        // pt-2/-mt-2: folga em cima para o cartão "pular" sem ser cortado (a rolagem horizontal recorta o resto).
        className="pointer-events-auto relative -mt-2 flex min-w-0 flex-1 snap-x snap-mandatory gap-1.5 overflow-x-auto pt-2"
        style={{ scrollbarWidth: 'none' }}
      >
        {EraManager.getAllConfigs().map((c) => {
          const on = c.id === config.id;
          const open = unlocked.includes(c.id);
          const a = ERA_ACCENTS[c.id];
          return (
            <button
              key={c.id}
              type="button"
              data-era={c.id}
              data-current={on ? '' : undefined}
              data-hint={c.id === activeHint ? '' : undefined}
              disabled={!open}
              aria-label={open ? `Ir para ${c.year}` : `${c.year} bloqueada`}
              onPointerDown={(e) => {
                e.preventDefault();
                if (open) go(c.id);
              }}
              // Mesmo "cartucho" da linha do tempo do PC (TimelineSelector), em versão compacta:
              // faixa colorida no topo, ano em pixel, nome da era (ou ??????), cadeado se bloqueada.
              // Era nova: só o contorno e a etiqueta "NOVA!" — sem pular (a tela do celular já tem placas e janelas se mexendo).
              className="relative flex shrink-0 snap-start flex-col justify-center px-2.5 text-left"
              style={{
                width: cardW,
                height: cardH,
                clipPath: CARD_NOTCH,
                // Base escura opaca por baixo da cor da era: legível mesmo sobre eras claras (1890, 2013).
                background: on
                  ? `linear-gradient(180deg, ${a}40, ${a}12), #0E1019`
                  : open
                    ? 'rgba(14,16,25,.92)'
                    : 'repeating-linear-gradient(135deg, rgba(10,11,17,.92) 0 6px, rgba(13,15,22,.92) 6px 12px)',
                boxShadow: on
                  ? `inset 0 0 0 3px ${a}, inset 0 -5px 0 ${a}66`
                  : c.id === activeHint
                    ? `inset 0 0 0 3px ${a}, inset 0 0 22px ${a}88`
                    : `inset 0 0 0 1px rgba(255,255,255,${open ? 0.1 : 0.05})`,
              }}
            >
              <span className="absolute inset-x-0 top-0 h-[4px]" style={{ background: a, opacity: open ? 0.95 : 0.2 }} />
              <span className="flex items-center gap-1.5">
                <span
                  className="font-pixel leading-none"
                  style={{ fontSize: Math.round(20 * z), color: on ? a : open ? '#E2E8F0' : '#475569', textShadow: on ? `0 0 10px ${a}AA, 2px 2px 0 #000` : '2px 2px 0 #000' }}
                >
                  {c.year}
                </span>
                {on && <span className="ml-auto font-pixel text-[12px]" style={{ color: a }}>◀</span>}
                {c.id === activeHint && (
                  <span className="ml-auto px-1 py-[2px] font-pixel text-[8px] leading-none text-[#07080D]" style={{ background: a }}>
                    NOVA!
                  </span>
                )}
                {!open && <Lock size={15} className="ml-auto text-slate-600" />}
              </span>
              <span
                className="mt-1.5 truncate font-terminal leading-none"
                style={{ fontSize: Math.round(20 * z), color: on ? '#F8FAFC' : open ? '#CBD5E1' : '#475569' }}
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
  const el = useRef<HTMLButtonElement>(null);
  const [down, setDown] = useState(false);
  const release = () => {
    if (pointer.current === null) return;
    pointer.current = null;
    setDown(false);
    virtualKey(action, false);
  };
  useEffect(() => release, []);
  // Folga generosa (no mínimo 60 px): o dedão escorrega para fora do botão enquanto segura, e soltar
  // o A ali cortava o pulo variável (chaminé de 1991). Com botões menores no Android, size*0,5 ficou curto.
  useReleaseGuard(pointer, release, () => el.current?.getBoundingClientRect() ?? null, () => Math.max(60, size));
  return (
    <button
      ref={el}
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
        // Botão ainda "apertado" de um toque cujo fim se perdeu: solta e aperta de novo,
        // senão o A ficava morto até tirar todos os dedos da tela.
        if (pointer.current !== null) release();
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

type LockableOrientation = ScreenOrientation & { lock?: (o: string) => Promise<void> };

/** Navegador consegue girar a tela sozinho (Android/Chrome: tela cheia + trava). iPhone (Safari) não. */
const canAutoRotate = (): boolean =>
  !!document.documentElement.requestFullscreen && typeof (screen.orientation as LockableOrientation | undefined)?.lock === 'function';

/** Botão "girar": entra em tela cheia e trava na horizontal (precisa ser chamado num toque). */
function rotateToLandscape(): Promise<void> {
  const el = document.documentElement;
  const full = document.fullscreenElement ? Promise.resolve() : el.requestFullscreen({ navigationUI: 'hide' });
  return full.then(() => (screen.orientation as LockableOrientation).lock?.('landscape'));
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
  const compact = useCompactHud();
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
        {canAutoRotate() ? (
          <button
            type="button"
            onClick={() => void rotateToLandscape().catch(() => {})}
            className="mt-2 flex items-center gap-2 bg-emerald-400 px-5 py-3 font-pixel text-[12px] text-black active:brightness-90"
          >
            <RotateCw size={16} /> GIRAR TELA
          </button>
        ) : (
          // iPhone: o Safari não deixa o site girar a tela; só o próprio aparelho.
          <div className="font-terminal text-[18px] leading-tight text-slate-500">
            Não girou? Desligue o bloqueio de rotação na Central de Controle e vire o aparelho.
          </div>
        )}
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
      {/* Tablet (tela alta): a linha do tempo do PC já aparece embaixo, com pausa/reiniciar e cartões
          grandes o bastante para o dedo; a barra do toque só duplicaria. Ela fica para o celular. */}
      {compact ? <TouchEraBar accent={accent} /> : <div className="flex-1" />}
      <div className="flex items-end gap-3">
        {config.allowBulletTime && <ActionButton label="BT" action="shift" size={Math.round(52 * k)} accent={accent} />}
        {config.allowDash && <ActionButton label="B" action="dash" size={Math.round(62 * k)} accent={accent} />}
        <ActionButton label="A" action="space" size={Math.round(78 * k)} accent={accent} />
      </div>
    </div>
  );
}
