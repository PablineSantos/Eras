/**
 * Dicas escritas conforme o aparelho: textos guardam marcadores e aqui viram os controles
 * certos de teclado, controle (gamepad) ou toque (celular).
 *
 *   {PULO} {DASH} {BT}   botões de ação
 *   {MOUSE}              "o mouse" / "o dedo"
 *   {CLIQUE} {Clique}    "clique" / "toque"
 *   {ERA:<ano>}          como ir para a era (tecla, LB/RB ou barra de eras)
 *   {TROCAR_ERA}         como trocar de era, em geral
 *   {MUSEU}              como abrir o museu
 */
import { ERA_CONFIGS } from './EraManager';
import { PAD, TOUCH, type InputMode } from './InputMode';
import { ALL_ERAS, eraHotkey } from './types';

export function formatTip(text: string, mode: InputMode): string {
  const L = mode === 'touch' ? TOUCH : PAD;
  const kb = mode === 'keyboard';
  const touch = mode === 'touch';
  return text
    .replace(/\{PULO\}/g, kb ? 'Espaço' : L.jump)
    .replace(/\{DASH\}/g, kb ? 'X' : L.dash)
    .replace(/\{BT\}/g, kb ? 'Shift' : L.bullet)
    .replace(/\{MOUSE\}/g, touch ? 'o dedo' : 'o mouse')
    .replace(/\{CLIQUE\}/g, touch ? 'toque' : 'clique')
    .replace(/\{Clique\}/g, touch ? 'Toque' : 'Clique')
    .replace(/\{TROCAR_ERA\}/g, kb ? 'teclas 1 a 0 e -, ou a linha do tempo' : touch ? 'barra de eras embaixo: ◀ ▶ ou toque no ano' : `${PAD.eras} ou a barra de eras`)
    .replace(/\{MUSEU\}/g, kb ? 'tecla M ou o botão Museu' : touch ? 'botão Museu no topo da tela' : `${PAD.museum} ou o botão Museu`)
    .replace(/\{ERA:(\d+)\}/g, (_, year: string) => {
      const era = ALL_ERAS.find((e) => ERA_CONFIGS[e].year === Number(year));
      const key = era === undefined ? null : eraHotkey(era);
      if (kb) return key ? `tecla ${key}` : 'clique na barra de eras';
      return touch ? 'toque em ◀ ▶ embaixo' : `${PAD.eras} ou barra de eras`;
    });
}
