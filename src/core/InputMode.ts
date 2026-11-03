/**
 * Último dispositivo usado pelo jogador: troca as dicas de controle na tela.
 * Teclado/mouse reais (isTrusted) → 'keyboard'; GamepadBridge → 'gamepad'.
 */
export type InputMode = 'keyboard' | 'gamepad';

let mode: InputMode = 'keyboard';
const listeners = new Set<(m: InputMode) => void>();

export function getInputMode(): InputMode {
  return mode;
}

export function setInputMode(next: InputMode): void {
  if (next === mode) return;
  mode = next;
  listeners.forEach((fn) => fn(mode));
}

export function onInputModeChange(fn: (m: InputMode) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Rótulos dos botões (layout padrão Xbox). */
export const PAD = {
  move: 'Analógico/D-pad',
  jump: 'A',
  dash: 'B/X/RT',
  bullet: 'LT',
  eras: 'LB/RB',
  pause: 'START',
  museum: 'SELECT',
  confirm: 'A',
  nav: 'D-pad',
} as const;

/** Escuta teclado/mouse físicos para voltar ao modo teclado. Retorna cleanup. */
export function bindInputModeTracking(): () => void {
  const onKey = (e: KeyboardEvent) => e.isTrusted && setInputMode('keyboard');
  const onPointer = (e: PointerEvent) => e.isTrusted && e.pointerType === 'mouse' && setInputMode('keyboard');
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('pointerdown', onPointer, true);
  return () => {
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('pointerdown', onPointer, true);
  };
}
