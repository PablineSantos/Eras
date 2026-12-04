/**
 * Museu final ("Galeria das Eras"), aberto pela tela de vitória.
 *
 * Um quadro por era, em ordem cronológica: a tela de dentro imita a interface daquela época
 * (cartão, osciloscópio, terminal, Macintosh...). Embaixo do quadro, a placa com o que o jogador
 * aprendeu e o colecionável que liberou a era — clicar nele reabre a mensagem completa.
 * Aba "Referências": todas as fontes do conteúdo histórico (PI 2026/2 — 3.1.4).
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, ExternalLink, Landmark, X } from 'lucide-react';
import { EventBus } from '../core/EventBus';
import { ARTIFACTS, ERA_CONFIGS } from '../core/EraManager';
import { ARTIFACT_LORE, ERA_LORE } from '../core/HistoricalCodex';
import { REFERENCES, referencesFor } from '../core/References';
import { ALL_ERAS, eraLoreId, type ArtifactId, type EraConfig, type EraId } from '../core/types';
import { ARTIFACT_ORDER, ERA_ACCENTS } from './eras-hud/shared';
import { ArtifactSprite } from './ArtifactSprite';

/** Capturas reais da fase em cada era (src/assets/gallery/era-<ano>.webp), com o obstáculo e o artefato. */
const ERA_PHOTOS: Record<string, string> = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/gallery/era-*.webp', { eager: true, import: 'default' }) as Record<string, string>).map(
    ([path, url]) => [path.match(/era-(\d+)\.webp$/)?.[1] ?? '', url],
  ),
);

const GOLD = '#C9A227';
const WALL = '#14110D';

/**
 * Colecionáveis de cada era = os artefatos que o jogador pega ESTANDO nela: o que libera a era seguinte
 * e, em algumas, um marco brasileiro. 2026 não tem: é o fim da jornada (o Núcleo).
 */
const ARTIFACTS_OF_ERA = new Map<EraId, ArtifactId[]>(
  ALL_ERAS.map((era) => [era, ARTIFACT_ORDER.filter((id) => ARTIFACTS[id].era === era)]),
);

// ---------------------------------------------------------------------------
// Tela dentro do quadro: miniatura da interface da era
// ---------------------------------------------------------------------------

function EraScreen({ config }: { config: EraConfig }) {
  const p = config.palette;
  const font = { fontFamily: config.fontFamily };
  const year = <span className="text-[22px] font-bold leading-none">{config.year}</span>;
  const name = <span className="mt-1 text-[12px] uppercase tracking-wider opacity-90">{config.name}</span>;

  let body: ReactNode;
  switch (config.hudTheme) {
    case 'punchcard':
      body = (
        <div className="flex h-full flex-col justify-center gap-1 px-3" style={{ color: p.foreground }}>
          <div className="flex gap-[3px]">
            {Array.from({ length: 18 }, (_, i) => (
              <span key={i} className="h-3 w-[5px]" style={{ background: i % 3 === 0 ? p.foreground : 'transparent', border: `1px solid ${p.secondary}` }} />
            ))}
          </div>
          {year}
          {name}
        </div>
      );
      break;
    case 'oscilloscope':
      body = (
        <div className="flex h-full items-center justify-center">
          <div className="flex h-[86%] aspect-square flex-col items-center justify-center rounded-full" style={{ boxShadow: `inset 0 0 0 2px ${p.foreground}, 0 0 18px ${p.foreground}55`, color: p.foreground, textShadow: `0 0 6px ${p.foreground}` }}>
            {year}
            {name}
          </div>
        </div>
      );
      break;
    case 'msdos':
      body = (
        <div className="flex h-full flex-col justify-center px-3 text-left" style={{ color: p.foreground, textShadow: `0 0 4px ${p.foreground}` }}>
          <span className="text-[13px]">C:\&gt; ERA {config.year}</span>
          <span className="text-[13px]">{config.name.toUpperCase()}</span>
          <span className="text-[13px]">READY._</span>
        </div>
      );
      break;
    case 'macintosh':
      body = (
        <div className="flex h-full flex-col bg-white text-black">
          <div className="border-b border-black px-2 text-[10px] font-bold"> File Edit View</div>
          <div className="m-auto border-2 border-black bg-white px-3 py-1 text-center shadow-[3px_3px_0_#000]">
            <div className="flex flex-col">{year}{name}</div>
          </div>
        </div>
      );
      break;
    case 'win95':
      body = (
        <div className="flex h-full items-center justify-center" style={{ background: '#008080' }}>
          <div className="w-[80%] border-2 border-b-black border-l-white border-r-black border-t-white bg-[#C0C0C0] text-black">
            <div className="bg-[#000080] px-1 text-left text-[10px] font-bold text-white">{config.name}</div>
            <div className="flex flex-col items-center py-1">{year}</div>
          </div>
        </div>
      );
      break;
    case 'flat':
      body = (
        <div className="flex h-full flex-col items-center justify-center text-white" style={{ background: p.primary }}>
          {year}
          {name}
        </div>
      );
      break;
    default:
      body = (
        <div className="flex h-full flex-col items-center justify-center" style={{ color: p.primary, textShadow: `0 0 8px ${p.primary}88` }}>
          {year}
          {name}
        </div>
      );
  }
  return (
    <div className="aspect-[16/10] w-full overflow-hidden" style={{ ...font, background: p.background }}>
      {body}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Quadro + placa
// ---------------------------------------------------------------------------

function Frame({ era, index, onOpen }: { era: EraId; index: number; onOpen: (id: ArtifactId) => void }) {
  const config = ERA_CONFIGS[era];
  const lore = ERA_LORE[era];
  const ids = ARTIFACTS_OF_ERA.get(era) ?? [];
  const names = ids.map((id) => ARTIFACT_LORE[id].name).join(' e ');
  const accent = ERA_ACCENTS[era];
  return (
    <motion.article
      className="flex flex-col items-center"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.06, 0.6) }}
    >
      {/* Moldura dourada com luz de museu por cima */}
      <div className="relative w-full">
        <div className="pointer-events-none absolute -top-6 left-1/2 h-16 w-3/4 -translate-x-1/2 rounded-full blur-2xl" style={{ background: 'rgba(255,236,190,.12)' }} />
        <div className="relative p-[10px]" style={{ background: `linear-gradient(135deg, #8A6D1A, ${GOLD} 40%, #6B5414)`, boxShadow: '0 10px 24px rgba(0,0,0,.6)' }}>
          <div className="p-[4px]" style={{ background: '#2A2215' }}>
            {ERA_PHOTOS[String(config.year)] ? (
              <img
                src={ERA_PHOTOS[String(config.year)]}
                alt={`A fase em ${config.year} (${config.name})${names ? `, com ${names}` : ''}`}
                className="block aspect-video w-full object-cover"
                loading="lazy"
              />
            ) : (
              <EraScreen config={config} />
            )}
          </div>
        </div>
      </div>

      {/* Placa de latão */}
      <div className="mt-3 w-full px-3 py-2 text-left" style={{ background: '#E9DDC0', color: '#2B2620', boxShadow: '0 2px 0 #9C8A5E' }}>
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-bold">{lore.title}</span>
          <span className="font-mono text-[12px]">{lore.year}</span>
        </div>
        <div className="text-[12px] italic opacity-80">{lore.paradigm}</div>
        <p className="mt-1 text-[13px] leading-snug">
          <b>O que você aprendeu:</b> {lore.mechanicExplanation}
        </p>
      </div>

      {/* Colecionável da era */}
      {ids.length ? (
        ids.map((id) => {
          const art = ARTIFACT_LORE[id];
          return (
            <button
              key={id}
              type="button"
              onClick={() => onOpen(id)}
              className="mt-2 flex w-full items-center gap-3 px-3 py-2 text-left outline-none transition hover:brightness-125 focus-visible:ring-2"
              style={{ background: '#0B0D14', boxShadow: `inset 0 0 0 1px ${art.brazilian ? '#FFDF00' : accent}` }}
              aria-label={`Ler a mensagem de ${art.name}`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center" style={{ background: `${accent}1F` }}>
                <ArtifactSprite id={id} size={32} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-slate-100">{art.name}</span>
                <span className="block text-[12px] text-slate-400">
                  {art.year} · {art.brazilian ? 'marco brasileiro · ' : ''}clique para ler
                </span>
              </span>
            </button>
          );
        })
      ) : (
        <div className="mt-2 w-full px-3 py-2 text-left text-[12px] text-slate-400" style={{ background: '#0B0D14' }}>
          Fim da jornada: aqui fica o Núcleo que restaura a linha do tempo.
        </div>
      )}
    </motion.article>
  );
}

// ---------------------------------------------------------------------------
// Ficha do colecionável (mensagem completa + fontes)
// ---------------------------------------------------------------------------

function ArtifactSheet({ id, onClose }: { id: ArtifactId; onClose: () => void }) {
  const lore = ARTIFACT_LORE[id];
  const refs = referencesFor(id);
  const accent = lore.brazilian ? '#FFDF00' : ERA_ACCENTS[lore.unlockedEras[0] ?? ARTIFACTS[id].era];
  return (
    <motion.div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={lore.name}
        className="max-h-[88vh] w-full max-w-xl overflow-y-auto bg-[#0E1018] p-5 text-left text-slate-200"
        style={{ boxShadow: `inset 0 0 0 2px ${accent}` }}
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <ArtifactSprite id={id} size={48} />
          <div className="min-w-0 flex-1">
            <h3 className="text-[18px] font-bold text-white">{lore.name}</h3>
            <div className="text-[13px]" style={{ color: accent }}>
              “{lore.popularNickname}” · {lore.year}
              {lore.brazilian ? ' · marco brasileiro' : ''}
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-white" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>
        <Section title="O que foi">{lore.realWorldReference}</Section>
        <Section title="Curiosidade">{lore.culturalFootnote}</Section>
        <Section title="No jogo">{lore.gameplayTranslation}</Section>
        <p className="mt-4 border-l-2 pl-3 text-[14px] italic text-slate-300" style={{ borderColor: accent }}>
          “{lore.impactQuote}”
        </p>
        {refs.length > 0 && (
          <Section title="Fontes">
            <ul className="space-y-1 text-[12px] text-slate-400">
              {refs.map((r) => (
                <li key={r.id}>{r.text}</li>
              ))}
            </ul>
          </Section>
        )}
      </motion.div>
    </motion.div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-4">
      <div className="mb-1 text-[11px] font-semibold uppercase tracking-widest text-slate-500">{title}</div>
      <div className="text-[14px] leading-relaxed">{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Referências
// ---------------------------------------------------------------------------

function ReferencesList() {
  const loreName = useMemo(() => {
    const m = new Map<string, string>();
    for (const era of ALL_ERAS) m.set(eraLoreId(era), `${ERA_LORE[era].year} — ${ERA_LORE[era].title}`);
    for (const a of Object.values(ARTIFACT_LORE)) m.set(a.id, a.name);
    return m;
  }, []);
  return (
    <div className="mx-auto max-w-3xl text-left text-slate-200">
      <p className="text-[14px] text-slate-400">
        Fontes usadas nos textos do museu e do jogo. As referências gerais cobrem a linha do tempo inteira; as demais indicam a ficha que fundamentam.
      </p>
      <ol className="mt-4 space-y-3">
        {[...REFERENCES]
          .sort((a, b) => a.text.localeCompare(b.text, 'pt-BR'))
          .map((r) => (
            <li key={r.id} className="bg-[#0E1018] p-3 text-[13px] leading-relaxed">
              <div>{r.text}</div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-500">
                <span>{r.about.length ? `Usada em: ${r.about.map((id) => loreName.get(id) ?? id).join(', ')}` : 'Referência geral'}</span>
                {r.url && (
                  <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sky-400 hover:underline">
                    abrir <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </li>
          ))}
      </ol>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tela principal
// ---------------------------------------------------------------------------

type View = 'gallery' | 'references';

export default function FinalMuseum({ initialView = 'gallery', onClose }: { initialView?: View; onClose: () => void }) {
  const [view, setView] = useState<View>(initialView);
  const [open, setOpen] = useState<ArtifactId | null>(null);

  useEffect(() => {
    // Captura no window: as teclas não chegam ao menu da vitória atrás (Enter lá reiniciaria o jogo)
    // nem às teclas de era. O comportamento padrão (Tab, Enter num botão focado) continua valendo.
    const onKey = (e: KeyboardEvent) => {
      e.stopImmediatePropagation();
      if (e.key !== 'Escape') return;
      if (open) setOpen(null);
      else onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose]);

  const openArtifact = (id: ArtifactId) => {
    setOpen(id);
    EventBus.emit('PLAY_SFX', { sound: 'click' });
    // Conta como ficha lida no museu (conquistas "Visita Guiada" / "RTFM").
    EventBus.emit('ARTIFACT_INSPECTED', { loreId: id });
  };

  return (
    <motion.div
      className="pointer-events-auto fixed inset-0 z-[60] overflow-y-auto"
      style={{ background: `radial-gradient(ellipse at top, #2A2318, ${WALL} 60%)` }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-3 bg-[#0B0906]/90 px-4 py-3 backdrop-blur" style={{ borderBottom: `1px solid ${GOLD}55`, top: 'env(safe-area-inset-top, 0px)' }}>
        <Landmark size={22} style={{ color: GOLD }} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[18px] font-bold" style={{ color: '#F1E4C0' }}>
            Galeria das Eras
          </h2>
          <p className="text-[12px] text-slate-400">Um quadro por era. Clique no colecionável para ler a mensagem de novo.</p>
        </div>
        <nav className="flex gap-1" aria-label="Seções do museu">
          {(['gallery', 'references'] as View[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              aria-pressed={view === v}
              className="flex items-center gap-1 px-3 py-1.5 text-[13px] outline-none focus-visible:ring-2"
              style={view === v ? { background: GOLD, color: '#1A140A' } : { color: '#E9DDC0', boxShadow: `inset 0 0 0 1px ${GOLD}66` }}
            >
              {v === 'gallery' ? <Landmark size={14} /> : <BookOpen size={14} />}
              {v === 'gallery' ? 'Galeria' : 'Referências'}
            </button>
          ))}
        </nav>
        <button type="button" onClick={onClose} className="p-1.5 text-slate-300 hover:text-white" aria-label="Fechar museu">
          <X size={22} />
        </button>
      </header>

      <main className="px-4 py-8 sm:px-8">
        {view === 'gallery' ? (
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {ALL_ERAS.map((era, i) => (
              <Frame key={era} era={era} index={i} onOpen={openArtifact} />
            ))}
          </div>
        ) : (
          <ReferencesList />
        )}
      </main>

      <AnimatePresence>{open && <ArtifactSheet id={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </motion.div>
  );
}
