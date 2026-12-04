/**
 * Cliente da API do backend (repositório separado: backend/, Spring Boot).
 *
 * - Base: VITE_API_URL (ex.: https://api.exemplo.com). Vazio = mesma origem (/api),
 *   que no `npm run dev` passa pelo proxy do Vite até o backend local (sem CORS).
 * - Ranking: GET /api/ranking devolve TODAS as partidas; aqui fica só a MELHOR
 *   partida de cada jogador (uma pessoa = uma linha). Se o servidor ainda não
 *   tiver esse endpoint (404), monta a partir de /api/jogadores + placares.
 * - Conquistas: o backend usa códigos próprios (enum Conquista); CONQUISTA_CODIGO
 *   traduz os ids do jogo antes de enviar.
 * - Tudo é tolerante a falhas: sem API o jogo segue normalmente, só sem ranking.
 */

import type { AchievementId } from './AchievementSystem';

const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const PLAYER_KEY = 'eras.jogador.v1';
/** De quem é o progresso (conquistas) guardado neste aparelho: id do jogador ou "anon". */
const OWNER_KEY = 'eras.progresso.dono.v1';
const TIMEOUT_MS = 8000;

export const NAME_MIN = 3;
export const NAME_MAX = 30;

export interface Jogador {
  id: number;
  nome: string;
}

export interface Placar {
  id: number;
  jogadorId: number;
  moedas: number;
  /** segundos */
  tempo: number;
  mortes: number;
  conquistas: string[];
}

export interface RankingEntry {
  jogadorId: number;
  nome: string;
  moedas: number;
  tempo: number;
  mortes: number;
  /** 1-based */
  posicao: number;
}

export type ApiErrorKind = 'offline' | 'conflict' | 'invalid' | 'not_found' | 'server';

export class ApiError extends Error {
  constructor(public kind: ApiErrorKind, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...init?.headers },
    });
  } catch {
    throw new ApiError('offline', 'Servidor do ranking indisponível.');
  } finally {
    window.clearTimeout(timer);
  }
  if (res.ok) return (res.status === 204 ? undefined : await res.json()) as T;
  if (res.status === 409) throw new ApiError('conflict', 'Esse nome já está em uso.');
  if (res.status === 400) throw new ApiError('invalid', 'Dados inválidos.');
  if (res.status === 404) throw new ApiError('not_found', 'Não encontrado.');
  throw new ApiError('server', `Erro do servidor (${res.status}).`);
}

// --- Jogador salvo neste aparelho ---------------------------------------------

export function getSavedPlayer(): Jogador | null {
  try {
    const raw = localStorage.getItem(PLAYER_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Jogador;
    return typeof p?.id === 'number' && typeof p?.nome === 'string' ? p : null;
  } catch {
    return null;
  }
}

function savePlayer(p: Jogador | null): void {
  try {
    if (p) localStorage.setItem(PLAYER_KEY, JSON.stringify(p));
    else localStorage.removeItem(PLAYER_KEY);
  } catch {
    /* sem storage: vale só nesta sessão */
  }
  sessionPlayer = p;
}

/** Jogador da partida atual (null = jogando sem ranking). */
let sessionPlayer: Jogador | null = null;
export const getSessionPlayer = (): Jogador | null => sessionPlayer;
export const clearSessionPlayer = (): void => {
  sessionPlayer = null;
};

/**
 * Conquistas são do jogador: o progresso local precisa ser só de quem está jogando.
 * Retorna true se o dono mudou (aí quem chama zera o progresso do aparelho).
 */
export function claimDeviceProgress(jogadorId: number | null): boolean {
  const owner = jogadorId === null ? 'anon' : String(jogadorId);
  try {
    if (localStorage.getItem(OWNER_KEY) === owner) return false;
    localStorage.setItem(OWNER_KEY, owner);
  } catch {
    /* sem storage: o progresso também não persiste */
  }
  return true;
}

/** "Trocar jogador": esquece o nome salvo neste aparelho. */
export function forgetPlayer(): void {
  savePlayer(null);
}

export function normalizeName(nome: string): string {
  return nome.replace(/\s+/g, ' ').trim();
}

/**
 * Entra com um nome. Se o aparelho já cadastrou esse mesmo nome, reaproveita o
 * cadastro (mesma pessoa voltando). Senão cria; 409 = nome de outra pessoa.
 */
export async function enterWithName(raw: string): Promise<Jogador> {
  const nome = normalizeName(raw);
  if (nome.length < NAME_MIN || nome.length > NAME_MAX) {
    throw new ApiError('invalid', `O nome precisa ter de ${NAME_MIN} a ${NAME_MAX} letras.`);
  }
  const saved = getSavedPlayer();
  if (saved && saved.nome.toLowerCase() === nome.toLowerCase()) {
    try {
      const j = await request<Jogador>(`/api/jogadores/${saved.id}`);
      savePlayer(j);
      return j;
    } catch (e) {
      if (!(e instanceof ApiError) || e.kind !== 'not_found') throw e;
      // Apagado no servidor: cadastra de novo abaixo.
    }
  }
  const j = await request<Jogador>('/api/jogadores', { method: 'POST', body: JSON.stringify({ nome }) });
  savePlayer(j);
  return j;
}

/** Id da conquista no jogo (AchievementSystem) → código no backend (enum Conquista). */
export const CONQUISTA_CODIGO: Record<AchievementId, string> = {
  first_boot: 'HELLO_WORLD',
  full_museum: 'CURADOR_DO_SILICIO',
  museum_first_visit: 'VISITA_GUIADA',
  historian_rtfm: 'RTFM',
  clean_sector: 'UPTIME_99_9',
  kernel_panic_zero: 'KERNEL_PANIC_ZERO',
  ctrl_alt_del: 'CTRL_ALT_DEL',
  overclock_speedrun: 'OVERCLOCK_EXTREMO',
  time_traveler_combo: 'MIGRACAO_DE_SISTEMA',
  legacy_maintainer: 'INCOMPATIBILIDADE_RETROATIVA',
  era_1958_ballistic: 'FISICA_DE_OSCILOSCOPIO_1958',
  era_1977_comment: 'ISTO_E_SO_UM_COMENTARIO_1977',
  era_1984_xerox: 'JANELAS_DE_PALO_ALTO_1984',
  era_1995_popup_reflex: 'REFLEXO_ANTI_POPUP_1995',
  era_1999_bullet_time: 'ESCOLHIDO_DA_MATRIX_1999',
  era_2005_2013_flat_shift: 'ONDE_FOI_PARAR_O_RELEVO_2013',
  era_2026_glass_walk: 'CAMINHANDO_NO_VIDRO_ESPACIAL_2026',
};

export function submitScore(
  jogadorId: number,
  moedas: number,
  tempo: number,
  mortes: number,
  conquistas: AchievementId[],
): Promise<Placar> {
  const n = (v: number) => Math.max(0, Math.round(v));
  return request<Placar>(`/api/jogadores/${jogadorId}/placares`, {
    method: 'POST',
    body: JSON.stringify({
      moedas: n(moedas),
      tempo: n(tempo),
      mortes: n(mortes),
      conquistas: conquistas.map((id) => CONQUISTA_CODIGO[id]).filter(Boolean),
    }),
  });
}

// --- Ranking ------------------------------------------------------------------

export interface Rankings {
  /** Menor tempo primeiro (desempate: menos mortes, depois mais moedas). Principal. */
  tempo: RankingEntry[];
  /** Mais moedas primeiro (desempate: menor tempo). */
  moedas: RankingEntry[];
  /** Menos mortes primeiro (desempate: menor tempo). */
  mortes: RankingEntry[];
}

type Score = Pick<Placar, 'moedas' | 'tempo' | 'mortes'>;
const byTime = (a: Score, b: Score) => a.tempo - b.tempo || a.mortes - b.mortes || b.moedas - a.moedas;
const byCoins = (a: Score, b: Score) => b.moedas - a.moedas || a.tempo - b.tempo;
const byDeaths = (a: Score, b: Score) => a.mortes - b.mortes || a.tempo - b.tempo;

function rank(best: { j: Jogador; p: Score }[], cmp: (a: Score, b: Score) => number): RankingEntry[] {
  const sorted = [...best].sort((a, b) => cmp(a.p, b.p) || a.j.id - b.j.id);
  let pos = 0;
  return sorted.map((e, i) => {
    // Empate total divide a posição.
    if (i === 0 || cmp(sorted[i - 1].p, e.p) !== 0) pos = i + 1;
    return { jogadorId: e.j.id, nome: e.j.nome, moedas: e.p.moedas, tempo: e.p.tempo, mortes: e.p.mortes, posicao: pos };
  });
}

/** Linha de GET /api/ranking: uma partida (o mesmo jogador pode aparecer várias vezes). */
interface RankingRow {
  placarId: number;
  jogadorId: number;
  nome: string;
  moedas: number;
  tempo: number;
  mortes: number;
}

/** Todas as partidas, agrupadas por jogador. */
async function fetchAllScores(): Promise<{ j: Jogador; ps: Score[] }[]> {
  try {
    const rows = await request<RankingRow[]>('/api/ranking');
    const by = new Map<number, { j: Jogador; ps: Score[] }>();
    for (const r of rows) {
      const g = by.get(r.jogadorId) ?? { j: { id: r.jogadorId, nome: r.nome }, ps: [] };
      g.ps.push({ moedas: r.moedas, tempo: r.tempo, mortes: r.mortes ?? 0 });
      by.set(r.jogadorId, g);
    }
    return [...by.values()];
  } catch (e) {
    if (!(e instanceof ApiError) || e.kind !== 'not_found') throw e;
  }
  // Servidor sem /api/ranking: monta jogador por jogador.
  const jogadores = await request<Jogador[]>('/api/jogadores');
  const lists = await Promise.all(
    jogadores.map((j) => request<Placar[]>(`/api/jogadores/${j.id}/placares`).catch(() => [] as Placar[])),
  );
  return jogadores.map((j, i) => ({ j, ps: lists[i].map((p) => ({ ...p, mortes: p.mortes ?? 0 })) }));
}

export async function fetchRankings(): Promise<Rankings> {
  const all = (await fetchAllScores()).filter((g) => g.ps.length);
  const best = (cmp: (a: Score, b: Score) => number) => rank(all.map(({ j, ps }) => ({ j, p: [...ps].sort(cmp)[0] })), cmp);
  return { tempo: best(byTime), moedas: best(byCoins), mortes: best(byDeaths) };
}

/** Melhor partida de um jogador (para saber se a atual foi recorde pessoal). */
export async function fetchPlayerScores(jogadorId: number): Promise<Placar[]> {
  return request<Placar[]>(`/api/jogadores/${jogadorId}/placares`);
}

// --- Conquistas do jogador (somando todas as partidas) -------------------------

export interface ConquistaJogador {
  codigo: string;
  nome: string;
  descricao: string;
  raridade: 'COMUM' | 'RARA' | 'EPICA';
  conquistada: boolean;
}

export function fetchPlayerAchievements(jogadorId: number): Promise<ConquistaJogador[]> {
  return request<ConquistaJogador[]>(`/api/jogadores/${jogadorId}/conquistas`);
}
