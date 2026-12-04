/**
 * Painel "Como jogar" (PI 2026/2 — 3.3.5: instruções claras e acompanhamento do progresso).
 * Usado antes de começar (tela de título) e no menu de pausa. Só conteúdo: o menu fica com quem abre.
 */
import { Flag, Landmark, Layers, Package, Target } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { InputMode } from '../../core/InputMode';
import { ARTIFACT_TOTAL } from './shared';
import { KeyCap, PixelPanel } from './screenKit';

export const KEYBOARD_CONTROLS: [string, string][] = [
  ['← →', 'mover'],
  ['Espaço', 'pular (a partir de 1958)'],
  ['1 … 0, -', 'viajar entre eras (- = 2026)'],
  ['X / K / Shift', 'dash (2013+)'],
  ['Shift', 'bullet time (1999)'],
  ['Mouse', 'arrastar janelas (1984) / fechar pop-ups (1995)'],
  ['M', 'museu'],
  ['Esc / P', 'pausar'],
];

export const TOUCH_CONTROLS: [string, string][] = [
  ['Direcional', 'mover'],
  ['A', 'pular (a partir de 1958)'],
  ['B', 'dash (2013+)'],
  ['BT', 'bullet time (1999)'],
  ['◀ ▶', 'era anterior / próxima'],
  ['Ano na barra', 'ir direto para a era'],
  ['Toque', 'arrastar janelas (1984) / fechar pop-ups (1995)'],
  ['⏸', 'pausar'],
  ['📖', 'museu'],
];

export const PAD_CONTROLS: [string, string][] = [
  ['Analógico / D-pad', 'mover'],
  ['A', 'pular / confirmar'],
  ['LB / RB', 'viajar entre eras'],
  ['B / X / RT', 'dash (2013+)'],
  ['LT', 'bullet time (1999)'],
  ['Mouse', 'arrastar janelas (1984) / fechar pop-ups (1995)'],
  ['START', 'pausar'],
  ['SELECT', 'museu'],
];

export function controlsFor(mode: InputMode): [string, string][] {
  return mode === 'touch' ? TOUCH_CONTROLS : mode === 'gamepad' ? PAD_CONTROLS : KEYBOARD_CONTROLS;
}

function Step({ icon: Icon, title, children, accent }: { icon: LucideIcon; title: string; children: ReactNode; accent: string }) {
  return (
    <li className="flex items-start gap-3 text-left">
      <span className="mt-[2px] flex h-8 w-8 shrink-0 items-center justify-center" style={{ background: `${accent}22`, boxShadow: `inset 0 0 0 1px ${accent}88` }}>
        <Icon size={17} style={{ color: accent }} />
      </span>
      <span className="min-w-0">
        <span className="block font-pixel text-[10px] leading-snug" style={{ color: accent }}>
          {title}
        </span>
        <span className="block font-terminal text-[19px] leading-tight text-slate-200">{children}</span>
      </span>
    </li>
  );
}

export function HowToPlayPanel({ mode, accent = '#10B981', fit = false }: { mode: InputMode; accent?: string; fit?: boolean }) {
  const eraKey = mode === 'keyboard' ? 'as teclas 1…0 e -' : mode === 'touch' ? 'os botões ◀ ▶ embaixo da tela' : 'LB / RB';
  return (
    <PixelPanel accent={accent} className="w-full" fit={fit}>
      <div className="mb-3 shrink-0 font-pixel text-[11px]" style={{ color: accent }}>
        COMO JOGAR
      </div>
      {/* Telas largas: passos à esquerda, controles à direita (cabe sem rolar). */}
      {/* fit: o título fica e só o conteúdo rola, dentro da moldura. */}
      <div className={`grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-[1.25fr_1fr] ${fit ? 'eras-scroll min-h-0 overflow-y-auto overscroll-contain pr-1' : ''}`}>
        <ol className="flex flex-col gap-2.5">
          <Step icon={Target} title="OBJETIVO" accent={accent}>
            Chegue ao Núcleo, no fim da fase, atravessando as eras de 1890 a 2026.
          </Step>
          <Step icon={Package} title={`ARTEFATOS (${ARTIFACT_TOTAL}, 4 BRASILEIROS)`} accent={accent}>
            Cada invenção libera a próxima era. Os 4 marcos brasileiros são bônus: não abrem era, mas contam para a nota.
          </Step>
          <Step icon={Layers} title="ERAS = REGRAS" accent={accent}>
            Troque de era com {eraKey}. Cada obstáculo só passa em uma era — as placas dizem qual.
          </Step>
          <Step icon={Flag} title="PROGRESSO" accent={accent}>
            O HUD mostra artefatos, moedas e mortes. Bandeiras são checkpoints.
          </Step>
          <Step icon={Landmark} title="MUSEU" accent={accent}>
            Fichas e fontes de cada item. No final, a Galeria das Eras.
          </Step>
        </ol>
        <div className="border-t border-white/10 pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
          <div className="mb-2 text-left font-pixel text-[10px] text-indigo-200">CONTROLES</div>
          <ul className="flex flex-col gap-1.5 text-left font-terminal text-[18px] leading-tight">
            {controlsFor(mode).map(([k, a]) => (
              <li key={k} className="flex items-center gap-3 text-slate-300">
                <KeyCap>{k}</KeyCap>
                {a}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </PixelPanel>
  );
}
