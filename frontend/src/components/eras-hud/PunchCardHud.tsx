/** 1890 — cartão perfurado de tabuladora Hollerith (papel bege, colunas numeradas, furos). */
import { ARTIFACT_ORDER, controlHints, hasArtifact, pad } from './shared';
import { useInputMode } from './hooks';
import type { HudProps } from './shared';

const PAPER = '#EFE4C8';
const INK = '#2B2620';
const RED = '#B0402C';
const FONT = '"Courier Prime", "Courier New", monospace';

/** Uma coluna do cartão: 1 furo (preenchido) ou 0 (só o número impresso). */
function Hole({ on }: { on: boolean }) {
  return (
    <span
      className="inline-block h-[14px] w-[7px] rounded-[1px] align-middle"
      style={{ background: on ? INK : 'transparent', border: `1px solid ${on ? INK : 'rgba(43,38,32,.35)'}` }}
    />
  );
}

/** Cartão com canto cortado (como o cartão IBM de 80 colunas). */
function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`px-3 py-2 shadow-[2px_3px_0_rgba(0,0,0,.25)] ${className}`}
      style={{ background: PAPER, color: INK, clipPath: 'polygon(14px 0, 100% 0, 100% 100%, 0 100%, 0 14px)' }}
    >
      {children}
    </div>
  );
}

export default function PunchCardHud({ config, stats }: HudProps) {
  const hints = controlHints(config, useInputMode());
  return (
    <div className="absolute inset-0 text-[14px] leading-tight" style={{ fontFamily: FONT, color: INK }}>
      <Card className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)]">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="text-[22px] font-bold" style={{ color: RED }}>
            {config.year}
          </span>
          <span className="font-bold uppercase tracking-wider">{config.name}</span>
          <span className="opacity-70">{stats.sectorName}</span>
        </div>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
          <span>MOEDAS {pad(stats.coins, 4)}</span>
          <span>MORTES {pad(stats.deaths, 4)}</span>
          <span className="flex items-center gap-[3px]" aria-label={`${stats.artifacts.length} artefatos`}>
            ARTEFATOS
            {ARTIFACT_ORDER.map((id) => (
              <Hole key={id} on={hasArtifact(stats, id)} />
            ))}
          </span>
        </div>
      </Card>

      <Card className="absolute bottom-3 left-3 right-3 text-[12px] uppercase">
        {hints.map((h) => (
          <span key={h.keys + h.action} className="mr-4 inline-block">
            <b style={{ color: RED }}>{h.keys}</b> {h.action}
          </span>
        ))}
      </Card>
    </div>
  );
}
