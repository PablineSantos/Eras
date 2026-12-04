/**
 * Escala da página no iPhone/iPad feita pelo próprio Safari (meta viewport).
 *
 * Por quê: no Safari iOS, CSS `zoom` não reduz o conteúdo (aumenta a caixa) e `transform: scale`
 * obriga a desenhar a interface em ~2× o tamanho da tela — com densidade 3×, cada camada passa de
 * 50 MB e o Safari derruba a página por falta de memória (tela preta, "um problema ocorreu").
 *
 * Como: dizemos ao Safari que a página tem uma altura "virtual" de VIRTUAL_HEIGHT pontos e a largura
 * proporcional à tela. Ele faz o layout nesse tamanho e reduz tudo para caber, desenhando já na
 * resolução final (é como ele mostra sites de computador no celular) — sem camadas extras.
 * Proporcional à tela, como pedido ("porcentagem").
 */

/** Altura lógica da página no iPhone deitado: 720, o tamanho para o qual a interface foi desenhada. */
const VIRTUAL_HEIGHT = 720;

export const IS_IOS =
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

/** Escala para o meta viewport ficar ativa (?escala=nativa força, ?escala=zoom|transform desliga). */
export function useNativeViewportScale(): boolean {
  if (typeof window === 'undefined') return false;
  const forced = new URLSearchParams(window.location.search).get('escala');
  if (forced) return forced === 'nativa';
  return IS_IOS;
}

const DEFAULT_CONTENT =
  'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover';

function apply(meta: HTMLMetaElement): void {
  // Tamanho físico da tela em pontos (não muda quando trocamos o meta, ao contrário de innerWidth).
  const long = Math.max(screen.width, screen.height);
  const short = Math.min(screen.width, screen.height);
  const landscape = window.matchMedia('(orientation: landscape)').matches;
  const w = landscape ? long : short;
  const h = landscape ? short : long;
  if (h >= VIRTUAL_HEIGHT) {
    meta.content = DEFAULT_CONTENT; // tela grande (iPad): sem redução
    return;
  }
  const virtualWidth = Math.round((w / h) * VIRTUAL_HEIGHT);
  meta.content = `width=${virtualWidth}, user-scalable=no, viewport-fit=cover`;
  // O Safari refaz o layout depois de alguns quadros: avisa quem mede a tela (Phaser, HUD) mais de uma vez.
  for (const ms of [50, 300, 1000]) window.setTimeout(() => window.dispatchEvent(new Event('resize')), ms);
}

/** Liga a escala nativa (idempotente). Retorna cleanup. */
export function bindNativeViewportScale(): () => void {
  if (!useNativeViewportScale()) return () => {};
  const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  if (!meta) return () => {};
  const on = () => apply(meta);
  on();
  const mq = window.matchMedia('(orientation: landscape)');
  mq.addEventListener('change', on);
  window.addEventListener('orientationchange', on);
  return () => {
    mq.removeEventListener('change', on);
    window.removeEventListener('orientationchange', on);
    meta.content = DEFAULT_CONTENT;
  };
}
