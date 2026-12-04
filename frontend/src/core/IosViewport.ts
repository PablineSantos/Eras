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

/** Conteúdo do meta para a tela atual (mesma conta do script inline do index.html; manter iguais). */
function nativeContent(): { content: string; virtualWidth: number } | null {
  // Tamanho físico da tela em pontos (não muda quando trocamos o meta, ao contrário de innerWidth).
  const long = Math.max(screen.width, screen.height);
  const short = Math.min(screen.width, screen.height);
  const landscape = window.matchMedia('(orientation: landscape)').matches;
  const w = landscape ? long : short;
  const h = landscape ? short : long;
  if (h >= VIRTUAL_HEIGHT) return null; // tela grande (iPad): sem redução
  const virtualWidth = Math.round((w / h) * VIRTUAL_HEIGHT);
  // Sem initial/minimum/maximum-scale: travar a escala deixou o Safari preso em 1:1 (página gigante).
  // O Safari encaixa a largura sozinho; o vigia abaixo garante que ele encaixou.
  return { content: `width=${virtualWidth}, user-scalable=no, viewport-fit=cover`, virtualWidth };
}

let watchdog: number[] = [];

function apply(meta: HTMLMetaElement): void {
  watchdog.forEach((id) => window.clearTimeout(id));
  watchdog = [];
  const target = nativeContent();
  if (!target) {
    meta.content = DEFAULT_CONTENT;
    return;
  }
  if (meta.content !== target.content) meta.content = target.content;
  // O Safari refaz o layout depois de alguns quadros: avisa quem mede a tela (Phaser, HUD) mais de uma vez.
  for (const ms of [50, 300, 1000]) watchdog.push(window.setTimeout(() => window.dispatchEvent(new Event('resize')), ms));
  // Vigia: às vezes (principalmente ao recarregar) o Safari aceita a largura mas NÃO reduz a página
  // e fica em 1:1 — interface gigante e cortada. Se a área visível ficou bem menor que a largura
  // virtual, força o Safari a reavaliar o meta (largura +1 e de volta). Até 3 tentativas.
  let tries = 0;
  const check = () => {
    const vv = window.visualViewport;
    const visible = vv?.width ?? window.innerWidth;
    if (visible >= target.virtualWidth * 0.9 || tries >= 3) return;
    tries++;
    meta.content = target.content.replace(`width=${target.virtualWidth}`, `width=${target.virtualWidth + 1}`);
    requestAnimationFrame(() => {
      meta.content = target.content;
      window.dispatchEvent(new Event('resize'));
      watchdog.push(window.setTimeout(check, 400));
    });
  };
  watchdog.push(window.setTimeout(check, 400));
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
  // Voltando para a aba (o Safari pode restaurar outro zoom): confere de novo.
  const onShow = () => {
    if (document.visibilityState === 'visible') on();
  };
  document.addEventListener('visibilitychange', onShow);
  window.addEventListener('pageshow', on);
  return () => {
    watchdog.forEach((id) => window.clearTimeout(id));
    document.removeEventListener('visibilitychange', onShow);
    window.removeEventListener('pageshow', on);
    mq.removeEventListener('change', on);
    window.removeEventListener('orientationchange', on);
    meta.content = DEFAULT_CONTENT;
  };
}
