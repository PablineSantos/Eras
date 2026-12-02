import Phaser from 'phaser';
import { ERA_CONFIGS, EraManager } from '../core/EraManager';
import { GAME_HEIGHT, GAME_WIDTH } from '../core/types';
import { MainLevelScene } from './scenes/MainLevelScene';

/**
 * Cria a instância Phaser dentro de `parent`.
 * A cena cancela todas as suas inscrições do EventBus em SHUTDOWN/DESTROY,
 * então `destroyPhaserGame` é seguro sob StrictMode (monta/desmonta/monta).
 */
/**
 * Celular deitado (toque + tela física baixa): a tela é bem mais larga que 16:9.
 * Em vez de faixas pretas, o jogo "expande" a largura e mostra mais da fase para os lados
 * (altura fixa em GAME_HEIGHT). No computador continua FIT 16:9, como a fase foi desenhada.
 */
export function useWideGameView(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  return coarse && Math.min(screen.width, screen.height) <= 520;
}

export function createPhaserGame(parent: HTMLElement): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    transparent: false,
    backgroundColor: ERA_CONFIGS[EraManager.getCurrentEra()].palette.background,
    scale: {
      mode: useWideGameView() ? Phaser.Scale.EXPAND : Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: ERA_CONFIGS[EraManager.getCurrentEra()].gravity },
        debug: false,
      },
    },
    render: { antialias: true, roundPixels: true },
    // panicMax 0: sem o "cooldown" de 120 frames em que o Phaser limita o delta a 16.7ms ao iniciar
    // ou voltar o foco — abaixo de 60fps isso deixava o jogo em câmera lenta por segundos.
    fps: { target: 60, panicMax: 0 },
    scene: [MainLevelScene],
  };
  return new Phaser.Game(config);
}

/** Destrói o jogo e remove o canvas (a cena limpa o EventBus no DESTROY). */
export function destroyPhaserGame(game: Phaser.Game): void {
  game.destroy(true);
}
