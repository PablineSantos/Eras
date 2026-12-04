/**
 * Ranking na tela de vitória: envia a partida, mostra o tempo, a posição geral
 * (tempo é o principal; moedas e menos mortes em outras abas) e a vizinhança do jogador na tabela.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Trophy, Timer, Coins, Skull, RotateCw } from 'lucide-react';
import { EventBus } from '../../core/EventBus';
import { AchievementSystem, type AchievementId } from '../../core/AchievementSystem';
import { ApiError, fetchPlayerScores, fetchRankings, getSessionPlayer, submitScore } from '../../core/api';
import type { Jogador, RankingEntry, Rankings } from '../../core/api';
import { formatRunTime } from '../RunTelemetryHUD';
import { PixelPanel } from './screenKit';

const CYAN = '#22D3EE';
const GOLD = '#FACC15';
const ROSE = '#F43F5E';
const MODE_COLOR = { tempo: CYAN, moedas: GOLD, mortes: ROSE } as const;
const MODE_LABEL = { tempo: 'TEMPO', moedas: 'MOEDAS', mortes: 'MORTES' } as const;
const MEDALS = ['#FACC15', '#CBD5E1', '#D97706'];

interface Outcome {
  rankings: Rankings;
  /** Melhor tempo (s) antes desta partida; null = primeira partida. */
  previousBest: number | null;
}

/** Uma submissão por partida concluída (StrictMode monta o efeito duas vezes). */
const submissions = new WeakMap<object, Promise<Outcome>>();

type Mode = keyof Rankings;

function submitAndRank(token: object, j: Jogador, coins: number, seconds: number, deaths: number): Promise<Outcome> {
  let p = submissions.get(token);
  if (!p) {
    p = (async () => {
      const before = await fetchPlayerScores(j.id).catch(() => []);
      const previousBest = before.length ? Math.min(...before.map((s) => s.tempo)) : null;
      const conquistas = AchievementSystem.getAchievements().filter((a) => a.unlocked).map((a) => a.id as AchievementId);
      await submitScore(j.id, coins, seconds, deaths, conquistas);
      return { rankings: await fetchRankings(), previousBest };
    })();
    // Falhou: permite tentar de novo.
    p.catch(() => submissions.delete(token));
    submissions.set(token, p);
  }
  return p;
}

/** Número que "sobe" na tabela: do último lugar até a posição real. */
function useClimb(target: number, from: number, delay: number): number {
  const [v, setV] = useState(from);
  useEffect(() => {
    setV(from);
    if (from <= target) {
      setV(target);
      return;
    }
    let raf = 0;
    let start = 0;
    const ms = Math.min(1600, 500 + (from - target) * 60);
    const timer = window.setTimeout(() => {
      const step = (t: number) => {
        if (!start) start = t;
        const k = Math.min(1, (t - start) / ms);
        setV(Math.round(from - (from - target) * (1 - Math.pow(1 - k, 3))));
        if (k < 1) raf = requestAnimationFrame(step);
        else EventBus.emit('PLAY_SFX', { sound: target <= 3 ? 'artifact' : 'coin' });
      };
      raf = requestAnimationFrame(step);
    }, delay);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [target, from, delay]);
  return v;
}

function headline(pos: number, total: number): { text: string; color: string } {
  if (pos === 1) return { text: total === 1 ? 'PRIMEIRO NO RANKING!' : 'VOCÊ É O MAIS RÁPIDO!', color: GOLD };
  if (pos <= 3) return { text: 'NO PÓDIO!', color: MEDALS[pos - 1] };
  if (pos <= 10) return { text: 'TOP 10!', color: CYAN };
  const ahead = Math.round(((total - pos) / Math.max(1, total - 1)) * 100);
  return { text: ahead > 0 ? `MAIS RÁPIDO QUE ${ahead}% DOS JOGADORES` : 'VOCÊ ESTÁ NO RANKING!', color: CYAN };
}

/** Máximo de linhas visíveis: cabe na tela do celular deitado, com qualquer número de jogadores. */
const MAX_ROWS = 4;

/**
 * Janela do ranking: com poucos jogadores mostra todos; com muitos, o 1º + "···" + quem está logo à
 * sua frente, você e quem vem logo atrás. Você sempre aparece.
 */
function rankWindow<T>(list: T[], meIdx: number): (T | null)[] {
  if (list.length <= MAX_ROWS || meIdx < MAX_ROWS - 1) return list.slice(0, MAX_ROWS);
  const end = Math.min(list.length, meIdx + 2);
  return [list[0], null, ...list.slice(end - 3, end)];
}

function Row({ e, me, mode, dist }: { e: RankingEntry; me: boolean; mode: Mode; dist: number }) {
  const medal = e.posicao <= 3 ? MEDALS[e.posicao - 1] : null;
  return (
    <motion.li
      data-me={me || undefined}
      initial={{ x: me ? 0 : -12, opacity: 0, scale: me ? 0.9 : 1 }}
      animate={{ x: 0, opacity: 1, scale: 1 }}
      // Entra de dentro pra fora: primeiro a sua linha, depois os vizinhos.
      transition={{ delay: 0.15 + Math.min(dist, 8) * 0.05 }}
      // A sua linha "gruda" na borda ao rolar para longe dela: você nunca some da tabela.
      className={`flex items-center gap-3 px-3 py-1.5 ${me ? 'eras-me-row' : ''}`}
      style={{
        // Fundo opaco: a linha fixa passa por cima das outras.
        background: me ? '#0E2A33' : '#0B0D14',
        boxShadow: me ? `inset 0 0 0 2px ${CYAN}, 0 0 20px ${CYAN}55` : 'inset 0 0 0 1px #1E293B',
      }}
    >
      <span className="w-9 shrink-0 text-right font-pixel text-[11px]" style={{ color: medal ?? (me ? CYAN : '#64748B') }}>
        {e.posicao}º
      </span>
      <span className={`min-w-0 flex-1 truncate text-left font-terminal text-[22px] leading-none ${me ? 'text-white' : 'text-slate-300'}`}>
        {e.nome}
        {me && <span className="ml-2 font-pixel text-[8px] text-cyan-300">VOCÊ</span>}
      </span>
      {/* Só o número da aba atual. */}
      <span className="w-16 text-right font-pixel text-[11px]" style={{ color: MODE_COLOR[mode] }}>
        {mode === 'tempo' ? formatRunTime(e.tempo * 1000) : mode === 'moedas' ? e.moedas : e.mortes}
      </span>
    </motion.li>
  );
}

export default function RankingPanel({ coins }: { coins: number }) {
  const player = getSessionPlayer();
  const [seconds] = useState(() => Math.floor(AchievementSystem.getRunStats().elapsedMs / 1000));
  const [deaths] = useState(() => AchievementSystem.getRunStats().deaths);
  const [token] = useState<object>(() => EventBus.getLast('RUN_COMPLETED') ?? {});
  const [state, setState] = useState<{ status: 'loading' } | { status: 'error'; msg: string } | { status: 'ok'; data: Outcome }>({ status: 'loading' });
  const [mode, setMode] = useState<Mode>('tempo');

  const load = useCallback(() => {
    if (!player) return;
    setState({ status: 'loading' });
    submitAndRank(token, player, coins, seconds, deaths)
      .then((data) => setState({ status: 'ok', data }))
      .catch((e) =>
        setState({ status: 'error', msg: e instanceof ApiError && e.kind !== 'offline' ? e.message : 'Sem conexão com o servidor do ranking.' }),
      );
  }, [player, token, coins, seconds, deaths]);

  useEffect(load, [load]);

  const list = state.status === 'ok' ? state.data.rankings[mode] : [];
  const meIdx = player ? list.findIndex((e) => e.jogadorId === player.id) : -1;
  const me = meIdx >= 0 ? list[meIdx] : null;
  const total = list.length;
  const listRef = useRef<HTMLUListElement>(null);
  // Centraliza a lista na sua linha (ao carregar e ao trocar de aba).
  useLayoutEffect(() => {
    const ul = listRef.current;
    const row = ul?.querySelector<HTMLElement>('[data-me]');
    if (!ul || !row) return;
    // A linha é "sticky": o offsetTop dela é a posição já presa na borda, não a real.
    // Mede pela linha anterior (normal), relativa à lista (ul é "relative"); gap-1 = 4px.
    const prev = row.previousElementSibling as HTMLElement | null;
    const top = prev ? prev.offsetTop + prev.offsetHeight + 4 : 0;
    ul.scrollTop = top - (ul.clientHeight - row.offsetHeight) / 2;
  }, [mode, meIdx, state.status]);
  const climbed = useClimb(me?.posicao ?? 0, total, 600);
  const head = me ? headline(me.posicao, total) : null;

  const prev = state.status === 'ok' ? state.data.previousBest : null;
  const personalRecord = state.status === 'ok' && (prev === null || seconds < prev);

  return (
    <PixelPanel accent={CYAN} className="w-full">
      {/* Tempo da partida: o número principal */}
      <div className="flex items-center justify-between gap-3">
        <div className="text-left">
          <div className="flex items-center gap-2 font-pixel text-[9px] text-slate-400">
            <Timer size={12} /> SEU TEMPO
          </div>
          <motion.div
            className="mt-1 font-pixel text-[30px] leading-none sm:text-[38px]"
            style={{ color: CYAN, textShadow: `0 0 18px ${CYAN}99, 3px 3px 0 #000` }}
            initial={{ scale: 1.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 14, delay: 0.2 }}
          >
            {formatRunTime(seconds * 1000)}
          </motion.div>
          <AnimatePresence>
            {state.status === 'ok' && (
              <motion.div className="mt-2 font-pixel text-[9px]" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                {personalRecord ? (
                  <span style={{ color: GOLD }}>★ {prev === null ? 'PRIMEIRA MARCA REGISTRADA' : 'NOVO RECORDE PESSOAL!'}</span>
                ) : (
                  <span className="text-slate-400">SEU MELHOR CONTINUA {formatRunTime((prev ?? 0) * 1000)}</span>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Posição */}
        {me && (
          <motion.div
            className="flex shrink-0 flex-col items-center px-4 py-2"
            style={{ background: '#07080D', boxShadow: `inset 0 0 0 3px ${head!.color}, 0 0 26px ${head!.color}55` }}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 240, damping: 14, delay: 0.4 }}
          >
            <div className="font-pixel text-[8px] text-slate-400">POSIÇÃO</div>
            <div className="font-pixel text-[34px] leading-tight sm:text-[42px]" style={{ color: head!.color, textShadow: '3px 3px 0 #000' }}>
              {climbed}º
            </div>
            <div className="font-pixel text-[8px] text-slate-400">DE {total}</div>
          </motion.div>
        )}
      </div>

      {!player && (
        <p className="mt-4 text-left font-terminal text-[20px] text-slate-400">
          Você jogou sem ranking. Na próxima, informe seu nome em <span className="text-cyan-300">INICIAR JORNADA</span> para
          entrar na tabela.
        </p>
      )}

      {player && state.status === 'loading' && (
        <div className="mt-5 font-pixel text-[10px] text-cyan-300">
          <span className="eras-blink">REGISTRANDO PARTIDA DE {player.nome.toUpperCase()}…</span>
        </div>
      )}

      {player && state.status === 'error' && (
        <div className="mt-4 flex items-center justify-between gap-3 text-left">
          <span className="font-terminal text-[20px] text-rose-300">{state.msg}</span>
          <button
            type="button"
            onClick={load}
            className="flex items-center gap-2 px-3 py-2 font-pixel text-[9px] text-cyan-300"
            style={{ boxShadow: `inset 0 0 0 2px ${CYAN}88` }}
          >
            <RotateCw size={12} /> TENTAR DE NOVO
          </button>
        </div>
      )}

      {state.status === 'ok' && me && (
        <>
          <motion.div
            className="mt-3 font-pixel text-[11px] sm:text-[13px] [@media(max-height:640px)]:mt-1.5"
            style={{ color: head!.color, textShadow: `0 0 12px ${head!.color}88` }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1.4, type: 'spring' }}
          >
            {mode === 'tempo'
              ? head!.text
              : mode === 'moedas'
                ? `${me.posicao}º EM MOEDAS (MELHOR: ${me.moedas})`
                : `${me.posicao}º EM MENOS MORTES (MELHOR: ${me.mortes})`}
          </motion.div>

          <div className="mt-3 flex gap-2 [@media(max-height:640px)]:mt-1.5" role="tablist">
            {(
              [
                ['tempo', 'TEMPO', Timer, CYAN],
                ['moedas', 'MOEDAS', Coins, GOLD],
                ['mortes', 'MENOS MORTES', Skull, ROSE],
              ] as const
            ).map(([id, label, Icon, color]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={mode === id}
                onClick={() => {
                  EventBus.emit('PLAY_SFX', { sound: 'click' });
                  setMode(id);
                }}
                className="flex flex-1 items-center justify-center gap-2 px-3 py-2 font-pixel text-[9px] [@media(max-height:640px)]:py-1.5"
                style={{
                  color: mode === id ? '#07080D' : color,
                  background: mode === id ? color : 'transparent',
                  boxShadow: `inset 0 0 0 2px ${color}88`,
                }}
              >
                <Icon size={12} /> {label}
              </button>
            ))}
          </div>

          <div className="mt-2 flex items-center gap-3 px-3 font-pixel text-[7px] text-slate-500">
            <Trophy size={10} className="w-9" />
            <span className="flex-1 text-left">JOGADOR</span>
            <span className="w-16 text-right">{MODE_LABEL[mode]}</span>
          </div>
          <ul
            ref={listRef}
            className="relative mt-1 flex flex-col gap-1"
          >
            {rankWindow(list, meIdx).map((r, i) =>
              r ? (
                <Row key={`${mode}-${r.jogadorId}`} e={r} me={r.jogadorId === player!.id} mode={mode} dist={Math.abs(list.indexOf(r) - meIdx)} />
              ) : (
                <li key={`gap-${i}`} className="text-center font-pixel text-[9px] leading-none text-slate-600" aria-hidden>
                  ···
                </li>
              ),
            )}
          </ul>
          <div className="mt-1 text-left font-terminal text-[16px] text-slate-500 [@media(max-height:640px)]:hidden">Conta só a melhor partida de cada jogador.</div>
        </>
      )}
    </PixelPanel>
  );
}
