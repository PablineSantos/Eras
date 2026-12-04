/**
 * Conquistas do jogador, mostradas depois de informar o nome:
 * "BOAS-VINDAS DE VOLTA, FULANO — 9/17 CONQUISTAS" + um cartão por conquista
 * (ícone, nome e como conseguir). As conquistas são do JOGADOR: o servidor soma
 * todas as partidas dele. Sem servidor (ou sem o endpoint) não mostra nada.
 */
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CONQUISTA_CODIGO, fetchPlayerAchievements } from '../../core/api';
import type { ConquistaJogador, Jogador } from '../../core/api';
import { ACHIEVEMENT_DEFINITIONS } from '../../core/AchievementSystem';
import { AchievementsGallery } from '../MuseumModal';
import type { Achievement } from '../../core/types';
import { PixelPanel } from './screenKit';

const GOLD = '#FACC15';

export default function PlayerAchievementsBadge({ player, accent = '#E9D8A6' }: { player: Jogador; accent?: string }) {
  const [list, setList] = useState<ConquistaJogador[] | null>(null);

  useEffect(() => {
    let alive = true;
    fetchPlayerAchievements(player.id)
      .then((l) => alive && setList(l))
      .catch(() => alive && setList([]));
    return () => {
      alive = false;
    };
  }, [player.id]);

  // Textos e ícones do próprio jogo; o servidor diz quais o jogador já tem.
  const achievements = useMemo<Achievement[]>(() => {
    if (!list?.length) return [];
    const got = new Set(list.filter((c) => c.conquistada).map((c) => c.codigo));
    return ACHIEVEMENT_DEFINITIONS.map((d) => {
      const done = got.has(CONQUISTA_CODIGO[d.id]);
      return { ...d, unlocked: done, progress: done ? d.maxProgress : 0 };
    });
  }, [list]);

  if (!achievements.length) {
    return (
      <PixelPanel accent={GOLD} className="w-full">
        <p className="font-terminal text-[20px] text-slate-400">
          {list === null ? 'Carregando suas conquistas…' : 'Não foi possível carregar suas conquistas agora.'}
        </p>
      </PixelPanel>
    );
  }
  const got = achievements.filter((a) => a.unlocked).length;
  const total = achievements.length;

  return (
    <motion.div className="flex min-h-0 w-full flex-col" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
      <PixelPanel accent={accent} className="w-full" fit>
        <div className="flex shrink-0 flex-wrap items-end justify-between gap-2 text-left">
          <div>
            <div className="font-pixel text-[11px] text-cyan-300 sm:text-[13px]">
              {got === 0 ? 'BOAS-VINDAS' : 'BOAS-VINDAS DE VOLTA'}, {player.nome.toUpperCase()}!
            </div>
            <div className="mt-1 font-terminal text-[20px] leading-tight text-slate-300">
              {got === 0
                ? 'Você ainda não tem conquistas. Veja abaixo como ganhar cada uma.'
                : got === total
                  ? 'Você já conseguiu todas as conquistas!'
                  : 'Somando todas as suas partidas: as que você já ganhou e as que ainda faltam.'}
            </div>
          </div>
          <div className="font-pixel text-[18px] leading-none sm:text-[22px]" style={{ color: GOLD, textShadow: '2px 2px 0 #000' }}>
            {got}/{total}
          </div>
        </div>
        {/* Igual à aba Conquistas do museu; quem rola é a área do meio da tela inicial. */}
        <div className="eras-scroll min-h-0 overflow-y-auto overscroll-contain pr-1">
          <AchievementsGallery achievements={achievements} accent={accent} />
        </div>
      </PixelPanel>
    </motion.div>
  );
}
