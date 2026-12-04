import { useNativeViewportScale } from '../../core/IosViewport';
import { useEffect, useRef, useState } from 'react';
import { EventBus } from '../../core/EventBus';
import { EraManager } from '../../core/EraManager';
import { getInputMode, onInputModeChange, type InputMode } from '../../core/InputMode';
import type { ArtifactId, EraConfig, EraId, GameState, PlayerStats } from '../../core/types';

/** Config da era atual (reage a ERA_CHANGED). */
export function useEraConfig(): EraConfig {
  const [config, setConfig] = useState<EraConfig>(() => EraManager.getCurrentConfig());
  useEffect(() => {
    setConfig(EraManager.getCurrentConfig());
    return EventBus.on('ERA_CHANGED', (p) => setConfig(p.config));
  }, []);
  return config;
}

/** Eras desbloqueadas (reage a ERAS_UNLOCKED). */
export function useUnlockedEras(): EraId[] {
  const [unlocked, setUnlocked] = useState<EraId[]>(() => EraManager.getUnlocked());
  useEffect(() => {
    setUnlocked(EraManager.getUnlocked());
    return EventBus.on('ERAS_UNLOCKED', (p) => setUnlocked(p.unlocked));
  }, []);
  return unlocked;
}

/** Estado do jogo; 'title' até o primeiro GAME_STATE_CHANGED. */
export function useGameState(): GameState {
  const [state, setState] = useState<GameState>(
    () => EventBus.getLast('GAME_STATE_CHANGED')?.state ?? 'title',
  );
  useEffect(() => {
    const last = EventBus.getLast('GAME_STATE_CHANGED');
    if (last) setState(last.state);
    return EventBus.on('GAME_STATE_CHANGED', (p) => setState(p.state));
  }, []);
  return state;
}

/** Artefatos coletados (EraManager é a fonte da verdade; reset dispara ERAS_UNLOCKED). */
export function useCollectedArtifacts(): ArtifactId[] {
  const [list, setList] = useState<ArtifactId[]>(() => EraManager.getCollectedArtifacts());
  useEffect(() => {
    const refresh = () => setList(EraManager.getCollectedArtifacts());
    refresh();
    const a = EventBus.on('ARTIFACT_COLLECTED', refresh);
    const b = EventBus.on('ERAS_UNLOCKED', refresh);
    return () => {
      a();
      b();
    };
  }, []);
  return list;
}

const DEFAULT_STATS: PlayerStats = {
  x: 0,
  y: 0,
  sector: 1,
  sectorName: 'Setor 1',
  coins: 0,
  deaths: 0,
  artifacts: [],
  dashReady: true,
  bulletTimeActive: false,
  grounded: true,
};

/** Só os campos relevantes para o HUD (x/y/grounded mudam todo frame e são ignorados). */
function sameHudStats(a: PlayerStats, b: PlayerStats): boolean {
  return (
    a.sector === b.sector &&
    a.sectorName === b.sectorName &&
    a.coins === b.coins &&
    a.deaths === b.deaths &&
    a.dashReady === b.dashReady &&
    a.bulletTimeActive === b.bulletTimeActive &&
    a.artifacts.length === b.artifacts.length
  );
}

/** Stats do jogador, mesclados com artefatos do EraManager e BULLET_TIME_CHANGED. */
export function usePlayerStats(): PlayerStats {
  const [stats, setStats] = useState<PlayerStats>(
    () => EventBus.getLast('PLAYER_STATS_UPDATED') ?? DEFAULT_STATS,
  );
  const current = useRef(stats);
  const collected = useCollectedArtifacts();

  useEffect(() => {
    const apply = (next: PlayerStats) => {
      if (sameHudStats(current.current, next)) return;
      current.current = next;
      setStats(next);
    };
    const offStats = EventBus.on('PLAYER_STATS_UPDATED', apply);
    const offBt = EventBus.on('BULLET_TIME_CHANGED', (p) =>
      apply({ ...current.current, bulletTimeActive: p.active }),
    );
    return () => {
      offStats();
      offBt();
    };
  }, []);

  const artifacts = Array.from(new Set<ArtifactId>([...collected, ...stats.artifacts]));
  return { ...stats, artifacts };
}

/** Relógio real HH:MM (atualiza a cada 10 s). */
export function useClock(): string {
  const fmt = () =>
    new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', hour12: false });
  const [time, setTime] = useState(fmt);
  useEffect(() => {
    const id = window.setInterval(() => setTime(fmt()), 10_000);
    return () => window.clearInterval(id);
  }, []);
  return time;
}

/** Último dispositivo usado (teclado ou controle) — troca as dicas de botões. */
export function useInputMode(): InputMode {
  const [mode, setMode] = useState<InputMode>(getInputMode);
  useEffect(() => {
    setMode(getInputMode());
    return onInputModeChange(setMode);
  }, []);
  return mode;
}

/** Celular deitado: tela baixa + toque. Troca o HUD temático pela faixa compacta. */
const COMPACT_QUERY = '(max-height: 520px) and (pointer: coarse)';
/** Celular (tela física baixa + toque). Usa screen.*: no iPhone o viewport é virtual (720 de altura). */
function isCompact(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia(COMPACT_QUERY).matches) return true;
  return window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 520;
}
export function useCompactHud(): boolean {
  const [compact, setCompact] = useState(isCompact);
  useEffect(() => {
    const mq = window.matchMedia(COMPACT_QUERY);
    const on = () => setCompact(isCompact());
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return compact;
}

/**
 * Escala da interface proporcional à tela ("porcentagem"): tudo foi desenhado para 1280×720;
 * em telas menores encolhe e em telas maiores cresce na mesma proporção (0,42× a 1,5×).
 * Usa transform (funciona igual no Safari do iPhone, onde CSS `zoom` não era confiável).
 */
export function computeUiScale(): number {
  if (typeof window === 'undefined') return 1;
  if (UI_SCALE_MODE === 'nativa') return 1; // o Safari já reduziu a página inteira
  const vv = window.visualViewport;
  const w = vv?.width ?? window.innerWidth;
  const h = vv?.height ?? window.innerHeight;
  // Proporcional nos dois sentidos: encolhe em celular, cresce em monitor grande (até 1,5× em 1920×1080).
  return Math.max(0.42, Math.min(1.5, w / 1280, h / 720));
}

export function useUiScale(): number {
  const [k, setK] = useState(computeUiScale);
  useEffect(() => {
    const on = () => setK(computeUiScale());
    window.addEventListener('resize', on);
    window.visualViewport?.addEventListener('resize', on);
    on();
    return () => {
      window.removeEventListener('resize', on);
      window.visualViewport?.removeEventListener('resize', on);
    };
  }, []);
  return k;
}

/**
 * Como aplicar a escala. 'zoom' (padrão onde o navegador suporta) desenha já no tamanho final;
 * 'transform' desenha a camada em 1/k do tamanho e reduz — no iPhone (densidade 3×) isso cria
 * uma camada gráfica enorme e o Safari derrubava a página por falta de memória.
 * Teste/comparação: ?escala=transform ou ?escala=zoom na URL.
 */
export type UiScaleMode = 'zoom' | 'transform' | 'nativa';
export const UI_SCALE_MODE: UiScaleMode = (() => {
  if (typeof window === 'undefined') return 'zoom';
  const forced = new URLSearchParams(window.location.search).get('escala');
  if (forced === 'zoom' || forced === 'transform') return forced;
  // iPhone/iPad: `zoom` não reduz (aumenta a caixa) e `transform` estoura a memória do Safari.
  // Lá quem reduz é o próprio Safari via meta viewport (src/core/IosViewport.ts).
  if (useNativeViewportScale()) return 'nativa';
  return typeof CSS !== 'undefined' && CSS.supports('zoom', '0.5') ? 'zoom' : 'transform';
})();

/** Estilo da camada escalada (k) e da camada que desfaz a escala (janelas em px reais do canvas). */
export function scaledLayerStyle(k: number): import('react').CSSProperties {
  if (UI_SCALE_MODE === 'nativa') return { width: '100%', height: '100%' };
  return UI_SCALE_MODE === 'zoom'
    ? { width: '100%', height: '100%', zoom: k }
    : { width: `${100 / k}%`, height: `${100 / k}%`, transform: `scale(${k})`, transformOrigin: '0 0' };
}
export function unscaledLayerStyle(k: number): import('react').CSSProperties {
  if (UI_SCALE_MODE === 'nativa') return { width: '100%', height: '100%' };
  return UI_SCALE_MODE === 'zoom'
    ? { width: '100%', height: '100%', zoom: 1 / k }
    : { width: `${100 * k}%`, height: `${100 * k}%`, transform: `scale(${1 / k})`, transformOrigin: '0 0' };
}
