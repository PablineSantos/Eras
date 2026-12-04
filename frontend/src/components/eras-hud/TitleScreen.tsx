/** Tela de título (arcade/CRT): menu ↑↓ + Enter → GAME_STATE_CHANGED 'playing'. */
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Trophy } from 'lucide-react';
import { EventBus } from '../../core/EventBus';
import { ALL_ERAS } from '../../core/types';
import { ERA_CONFIGS } from '../../core/EraManager';
import { ARTIFACT_TOTAL, ERA_ACCENTS } from './shared';
import { useInputMode } from './hooks';
import { Blink, CrtOverlay, EraStripe, GameMenu, LayeredTitle, PerspectiveGrid } from './screenKit';
import { HowToPlayPanel } from './HowToPlay';
import PlayerNamePanel from './PlayerNamePanel';
import PlayerAchievementsBadge from './PlayerAchievementsBadge';
import { claimDeviceProgress, getSessionPlayer } from '../../core/api';
import { AchievementSystem } from '../../core/AchievementSystem';

const ACCENT = '#10B981';
/** Mesmo tom das abas do museu. */
const TAB_ACCENT = '#E9D8A6';

export function startGame(): void {
  EventBus.emit('PLAY_SFX', { sound: 'click' });
  EventBus.emit('GAME_STATE_CHANGED', { state: 'playing' });
}

const DROP_COUNT = 34;

/** Pseudoaleatório determinístico (mulberry32): mesma chuva a cada abertura. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Anos das eras caindo do topo em colunas, como uma chuva de dados.
 * Delay negativo: já começam espalhados pela tela. Perto do centro ficam
 * menores e mais apagados para não brigar com o logo e o menu.
 * Com "reduzir movimento" a chuva continua (é o destaque da tela), só 3× mais lenta.
 */
function FallingYears() {
  const drops = useMemo(() => {
    const slow = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 3 : 1;
    const rand = seeded(1958);
    return Array.from({ length: DROP_COUNT }, (_, i) => {
      const id = ALL_ERAS[(i * 7) % ALL_ERAS.length];
      const left = rand() * 90 + 1.5;
      const center = left > 28 && left < 72;
      const size = center ? 14 + (i % 3) * 3 : 18 + (i % 4) * 5;
      const duration = (7 + ((i * 13) % 9)) * slow;
      // Fase espalhada em 0..1 do ciclo, independente da duração.
      const phase = rand();
      return {
        key: i,
        year: ERA_CONFIGS[id].year,
        color: ERA_ACCENTS[id],
        left,
        size,
        duration,
        delay: -phase * duration,
        opacity: center ? 0.16 : 0.32 + (i % 3) * 0.1,
      };
    });
  }, []);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {drops.map((d) => (
        <span
          key={d.key}
          className="eras-drop absolute top-0 font-pixel leading-none"
          style={{
            left: `${d.left}%`,
            fontSize: d.size,
            color: d.color,
            opacity: d.opacity,
            textShadow: `0 0 12px ${d.color}88`,
            animationDuration: `${d.duration}s`,
            animationDelay: `${d.delay}s`,
          }}
        >
          {d.year}
        </span>
      ))}
    </div>
  );
}

export default function TitleScreen() {
  const mode = useInputMode();
  const isPad = mode === 'gamepad';
  const isTouch = mode === 'touch';
  /** 'start': "Como jogar" antes de começar (com COMEÇAR); 'help': só leitura (com VOLTAR). */
  const [howTo, setHowTo] = useState<null | 'start' | 'help'>(null);
  const [startTab, setStartTab] = useState<'manual' | 'conquistas'>('manual');
  /** Cadastro do nome (antes do "Como jogar" de início). */
  const [askName, setAskName] = useState(false);
  const showControls = howTo !== null;

  const items = useMemo(() => {
    const open = (m: 'start' | 'help') => () => {
      EventBus.emit('PLAY_SFX', { sound: 'click' });
      setHowTo(m);
    };
    const back = { label: 'VOLTAR', onSelect: () => { EventBus.emit('PLAY_SFX', { sound: 'click' }); setHowTo(null); } };
    if (howTo === 'start') return [{ label: 'COMEÇAR', onSelect: startGame }, back];
    if (howTo === 'help') return [back];
    return [
      { label: 'INICIAR JORNADA', onSelect: () => { EventBus.emit('PLAY_SFX', { sound: 'click' }); setAskName(true); } },
      { label: 'COMO JOGAR', onSelect: open('help') },
    ];
  }, [howTo]);

  return (
    <motion.div
      className="pointer-events-auto absolute inset-0 z-50 flex flex-col items-center overflow-y-auto overflow-x-hidden bg-[#05060A] p-4 text-slate-100"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
    >
      {/* Céu: brilho no horizonte + chuva de anos das eras */}
      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 h-40 -translate-y-1/2"
        style={{
          background: `radial-gradient(ellipse at center, ${ACCENT}33, transparent 70%)`,
        }}
      />
      <FallingYears />
      <PerspectiveGrid color={ACCENT} />

      {askName ? (
        // Clicar fora do painel fecha (volta ao menu).
        <div
          className="absolute inset-0 z-10 flex overflow-y-auto p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAskName(false);
          }}
        >
          <div className="m-auto flex w-full flex-col items-center py-2">
          <PlayerNamePanel
            onBack={() => setAskName(false)}
            onDone={(j) => {
              // Outra pessoa neste aparelho: começa sem as conquistas de quem jogou antes.
              if (claimDeviceProgress(j?.id ?? null)) AchievementSystem.resetProgress();
              setAskName(false);
              setHowTo('start');
            }}
          />
          </div>
        </div>
      ) : showControls ? (
        // "Como jogar": tela própria, sem o logo grande — painel em 2 colunas e botões sempre à vista.
        // Três faixas: topo (nome/abas), meio (painel, rola por dentro) e rodapé (botões) — cabe em telas baixas (celular deitado).
        <div className="relative z-10 flex h-full min-h-0 w-full max-w-4xl flex-col items-center gap-2 text-center">
          {howTo === 'start' && (
            <div className="font-pixel text-[10px] text-cyan-300">
              {getSessionPlayer() ? `JOGANDO COMO ${getSessionPlayer()!.nome.toUpperCase()}` : 'JOGANDO SEM RANKING'}
            </div>
          )}
          {/* Antes de começar, com nome: abas "Como jogar" (manual) e "Conquistas" do jogador, como no museu. */}
          {howTo === 'start' && getSessionPlayer() && (
            <div className="flex w-full gap-2" role="tablist">
              {(
                [
                  ['manual', 'COMO JOGAR', BookOpen],
                  ['conquistas', 'CONQUISTAS', Trophy],
                ] as const
              ).map(([id, label, Icon]) => {
                const on = startTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => {
                      EventBus.emit('PLAY_SFX', { sound: 'click' });
                      setStartTab(id);
                    }}
                    className="flex flex-1 items-center justify-center gap-2 px-2 py-2 font-pixel text-[9px] outline-none sm:flex-none sm:px-4 sm:text-[10px]"
                    style={{
                      color: on ? '#07080D' : '#CBD5E1',
                      background: on ? TAB_ACCENT : 'transparent',
                      boxShadow: on ? `0 0 18px ${TAB_ACCENT}55, inset 0 -3px 0 rgba(0,0,0,.25)` : `inset 0 0 0 2px ${TAB_ACCENT}33`,
                    }}
                  >
                    <Icon size={14} />
                    {label}
                  </button>
                );
              })}
            </div>
          )}
          {/* Painel centralizado; se não couber, encolhe e rola por dentro — a moldura fica sempre inteira. */}
          <div className="flex min-h-0 w-full flex-1 flex-col justify-center">
            {howTo === 'start' && getSessionPlayer() && startTab === 'conquistas' ? (
              <PlayerAchievementsBadge player={getSessionPlayer()!} />
            ) : (
              <HowToPlayPanel mode={mode} fit />
            )}
          </div>
          {/* Rodapé sem fundo próprio (nada de faixa preta) e acima da barra de início do iPhone. */}
          <div className="flex w-full shrink-0 flex-col items-center gap-1.5 pb-[env(safe-area-inset-bottom)]">
            <div className="w-full max-w-md">
              <GameMenu items={items} accent={ACCENT} grid={items.length > 1} />
            </div>
          <div className="font-pixel text-[10px] text-slate-300">
            <Blink>{isTouch ? 'TOQUE PARA ESCOLHER' : isPad ? 'PRESSIONE A' : 'PRESSIONE ENTER'}</Blink>
          </div>
          </div>
        </div>
      ) : (
        <div className="relative z-10 m-auto flex w-full max-w-2xl flex-col items-center py-4 text-center">
          <motion.div
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 160, damping: 14 }}
          >
            <LayeredTitle text="ERAS" size="clamp(48px, 11vw, 104px)" />
          </motion.div>
          <motion.div
            className="mt-6 font-pixel text-[11px] tracking-[0.3em] text-emerald-300 sm:text-[14px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35 }}
          >
            CRÔNICAS DA INTERFACE
          </motion.div>
          <div className="mt-4 flex w-full max-w-md items-center gap-3 font-pixel text-[9px] text-slate-400">
            <span>1890</span>
            <EraStripe className="flex-1" />
            <span>2026</span>
          </div>

          <motion.div
            className="mt-8 w-full max-w-sm"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <GameMenu items={items} accent={ACCENT} />
          </motion.div>

          <div className="mt-6 font-pixel text-[10px] text-slate-300">
            <Blink>{isTouch ? 'TOQUE PARA ESCOLHER' : isPad ? 'PRESSIONE A' : 'PRESSIONE ENTER'}</Blink>
          </div>
          <div className="mt-3 font-terminal text-[18px] text-slate-500">11 eras · {ARTIFACT_TOTAL} artefatos · mais de 130 anos de interfaces</div>
        </div>
      )}

      <CrtOverlay />
    </motion.div>
  );
}
