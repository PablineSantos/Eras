/**
 * Layout declarativo da fase (coordenadas de mundo, px, canto superior esquerdo).
 *
 * Física de referência (ERA_CONFIGS):
 *  - cartão perfurado (1890): sem pulo, só anda (160px/s)
 *  - retro (1958–1984): v=560, g=1100 → altura ≈142px, alcance ≈183px
 *  - 1986: v=580 → pulo cheio ≈153px; toque curto (pulo variável) ≈40–100px
 *  - moderno (1991+):   v=600, g=1150 → altura ≈156px, alcance ≈250px
 *  - 2005 pulo duplo: ≈316px de altura total
 *  - mola: bounce(-900) → ≈352px de altura
 *  - dash: 720px/s × 160ms ≈ 115px
 *
 * Cada obstáculo exige UMA era, na ordem histórica:
 *  1890 ponte de cartão → 1958 bloco alto (primeiro pulo) → 1977 firewall → 1984 janela-ponte → 1986 túnel do
 *  pulinho → 1991 chaminé → 1995 pop-up → 1999 lasers → 2005 torre → 2013 botão
 *  skeuomórfico → 2026 painéis de vidro.
 */
import { ArtifactId, CHASM_LEFT_X, CHASM_RIGHT_X, EraId, GROUND_Y, WORLD_WIDTH } from '../../core/types';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Direção para onde apontam as pontas dos espinhos. */
export type SpikeDir = 'up' | 'down' | 'left' | 'right';
export interface HazardDef extends Rect {
  dir: SpikeDir;
}

export interface PointDef {
  x: number;
  y: number;
}

export interface ArtifactPlacement extends PointDef {
  id: ArtifactId;
}

export interface LaserDef {
  /** Centro X do feixe vertical. */
  x: number;
  y1: number;
  y2: number;
  /** Período total do ciclo (s) e tempo desligado (s). */
  period: number;
  offTime: number;
  /** Defasagem (s). */
  phase: number;
}

export interface SignDef extends PointDef {
  text: string;
  /** Celular: mesmos dizeres com os botões da tela (sem teclas [N]/Shift/Espaço). Ausente = igual ao `text`. */
  touch?: string;
  /**
   * Passo a passo do obstáculo, embaixo da descrição:
   *   linha da era  ("aperte [2] 1958") pula de leve enquanto o jogador não está nela;
   *   linha da ação ("[␣] PULO")        pula de leve quando ele já está na era certa.
   */
  step?: { era: EraId; act?: string; actTouch?: string; /** Ação já conhecida: acende, mas não pula. */ calm?: boolean };
}

/**
 * Bloco cuja solidez depende da era:
 *  - 'skeuo': botão brilhante da Web 2.0, sólido em todas as eras menos 2013 (o flat design o "achata").
 *  - 'glass': painel de vidro, só existe em 2026 (glassmorphism).
 *  - 'punch': cartão perfurado, só existe na era do cartão (1890) — ponte sobre o poço do início.
 */
export type EraBlockKind = 'skeuo' | 'glass' | 'punch';
export interface EraBlockDef extends Rect {
  kind: EraBlockKind;
}

export function isEraBlockSolid(kind: EraBlockKind, era: EraId): boolean {
  if (kind === 'skeuo') return era !== EraId.FLAT_2013;
  if (kind === 'punch') return era === EraId.PUNCH_1890;
  return era === EraId.NEON_2026;
}

export interface SectorDef {
  id: number;
  name: string;
  /** Limite X (exclusivo) do setor. */
  maxX: number;
}

// ---------------------------------------------------------------------------
// Setores
// ---------------------------------------------------------------------------

export const SECTORS: readonly SectorDef[] = [
  { id: 1, name: 'Início 1890 → 1958 → 1977', maxX: 1700 },
  { id: 2, name: 'Abismo 1984 + Túnel 1986', maxX: 3400 },
  { id: 3, name: 'Chaminé 1991 → Pop-up 1995 → Lasers 1999', maxX: 4900 },
  { id: 4, name: 'Torre 2005 → Túnel 2013', maxX: 6040 },
  { id: 5, name: 'Vidro 2026 → Núcleo', maxX: Number.POSITIVE_INFINITY },
];

export function sectorAt(x: number): SectorDef {
  return SECTORS.find((s) => x < s.maxX) ?? SECTORS[SECTORS.length - 1];
}

export const SPAWN: PointDef = { x: 120, y: GROUND_Y - 60 };

// ---------------------------------------------------------------------------
// Geometria-chave
// ---------------------------------------------------------------------------

/** Setor 3: chaminé (vão interno 3524..3624 = 100px) e corredor dos lasers (y 800..1000). */
export const CHIMNEY = { innerLeft: 3524, innerRight: 3624, top: 1000 } as const;
export const LASER_CORRIDOR = { x1: 3624, x2: 4900, ceilingY: 800, floorY: 1000 } as const;
/** Setor 2: túnel do pulinho de 1986 (teto com espinhos 150px acima do chão). */
export const TUNNEL_1986 = { x1: 2960, x2: 3300, ceilingY: GROUND_Y - 150 } as const;
/** Setor 4: torre. */
export const TOWER = { x1: 4900, x2: 6040, floorY: 1000 } as const;
/** Setor 5: abismo de vidro (2026) sob o teto baixo, entre a borda e a câmara do núcleo (chão em y=430). */
export const GLASS_GAP = { x1: 6120, x2: 6660, floorY: 430 } as const;
export const CORE_POS: PointDef = { x: 6790, y: 430 - 58 };

/**
 * Setor 1: poço de espinhos do cartão perfurado. Na era 1890 (sem pulo) a ponte de cartão é o único caminho;
 * nas outras eras ela some — e com pulo (alcance ≈183px) o poço de 160px é saltável.
 */
export const PUNCH_PIT = { x1: 300, x2: 460 } as const;

/** Firewall: parede de comentário do chão ao teto (atravessável só em 1977). */
export const FIREWALL: Rect = { x: 1400, y: 0, w: 64, h: GROUND_Y };

// ---------------------------------------------------------------------------
// Plataformas sólidas
// ---------------------------------------------------------------------------

export const PLATFORMS: readonly Rect[] = [
  // --- Chão principal (abismo entre CHASM_LEFT_X e CHASM_RIGHT_X) ---
  { x: 0, y: GROUND_Y, w: PUNCH_PIT.x1, h: 200 },
  { x: PUNCH_PIT.x2, y: GROUND_Y, w: CHASM_LEFT_X - PUNCH_PIT.x2, h: 200 },
  { x: CHASM_RIGHT_X, y: GROUND_Y, w: WORLD_WIDTH - CHASM_RIGHT_X, h: 200 },

  // --- Setor 1: saltos básicos (todos ≤ 120px de subida, ≤ 80px de vão) ---
  { x: 640, y: 2080, w: 64, h: 120 }, // bloco de 120px: exige pular → em 1890 (sem pulo) só passa quem foi para 1958
  { x: 940, y: 2090, w: 160, h: 32 }, // 110px acima do chão; decolagem segura logo após os espinhos
  { x: 1120, y: 1990, w: 128, h: 32 }, // degrau (100px acima da anterior)
  { x: 960, y: 1880, w: 80, h: 24 }, // desvio do Patinho Feio (bônus): +110px, pulando para a esquerda a partir do degrau

  // --- Setor 2: teto do túnel de 1986 ---
  // Vai até o topo do mundo: impossível passar por cima do túnel.
  { x: TUNNEL_1986.x1, y: 0, w: TUNNEL_1986.x2 - TUNNEL_1986.x1, h: TUNNEL_1986.ceilingY },

  // --- Setor 3: chaminé + corredor ---
  { x: 3400, y: 800, w: 124, h: 1340 }, // parede esquerda da chaminé (vão de 60px embaixo p/ entrar sem escapar no wall-jump)
  { x: 3400, y: 0, w: 1500, h: 800 }, // massa superior = teto do corredor dos lasers
  { x: 3624, y: 1000, w: TOWER.x2 - 3624, h: GROUND_Y - 1000 }, // massa inferior = parede dir. da chaminé + chão do corredor/torre

  // --- Setor 4: torre ---
  { x: 5040, y: 976, w: 96, h: 24 }, // pedestal da mola
  { x: 5180, y: 660, w: 160, h: 32 }, // P1: só alcançável pela mola (pulo duplo do chão chega a ~684)
  { x: 5420, y: 430, w: 200, h: 32 }, // P2: +230px acima de P1 → exige Pulo Duplo
  // Teto do túnel do dash (72px de vão sobre y=430): segue até o fim do abismo de vidro, então ali não dá para pular.
  { x: 5560, y: 0, w: GLASS_GAP.x2 - 5560, h: 358 },
  { x: 5780, y: 430, w: 100, h: 32 }, // T2 entre os dois poços de 160px

  // --- Setor 5: borda, abismo de vidro e câmara do núcleo ---
  { x: TOWER.x2, y: 430, w: GLASS_GAP.x1 - TOWER.x2, h: GROUND_Y - 430 },
  { x: GLASS_GAP.x2, y: 430, w: WORLD_WIDTH - GLASS_GAP.x2, h: GROUND_Y - 430 },
];

/**
 * 2013: o botão skeuomórfico tapa a boca do túnel do dash (em 2026 a profundidade volta e ele é sólido).
 * 2026: três vãos de 100px no abismo de 540px. Sem os painéis, um dash (≈115px) não atravessa.
 * Painéis de 120px: andando por eles dá tempo de o dash recarregar (cooldown 350ms) antes da borda.
 */
export const ERA_BLOCKS: readonly EraBlockDef[] = [
  { x: PUNCH_PIT.x1, y: GROUND_Y, w: PUNCH_PIT.x2 - PUNCH_PIT.x1, h: 16, kind: 'punch' },
  { x: 5584, y: 358, w: 32, h: 72, kind: 'skeuo' },
  { x: 6220, y: GLASS_GAP.floorY, w: 120, h: 16, kind: 'glass' },
  { x: 6440, y: GLASS_GAP.floorY, w: 120, h: 16, kind: 'glass' },
];

/** Plataformas elásticas (topo é onde o jogador quica). */
export const BOUNCY: readonly Rect[] = [{ x: 5040, y: 960, w: 96, h: 16 }];

// ---------------------------------------------------------------------------
// Perigos
// ---------------------------------------------------------------------------

export const HAZARDS: readonly HazardDef[] = [
  // Fundo do poço do cartão perfurado.
  { x: PUNCH_PIT.x1, y: GROUND_Y + 184, w: PUNCH_PIT.x2 - PUNCH_PIT.x1, h: 16, dir: 'up' },
  { x: 780, y: GROUND_Y - 16, w: 96, h: 16, dir: 'up' },
  { x: 1776, y: GROUND_Y - 16, w: 64, h: 16, dir: 'up' },
  // Túnel de 1986: o pulo cheio (≈153px) bate no teto; só o pulinho (soltar cedo) passa as duas valas.
  { x: TUNNEL_1986.x1, y: TUNNEL_1986.ceilingY, w: TUNNEL_1986.x2 - TUNNEL_1986.x1, h: 16, dir: 'down' },
  { x: 3040, y: GROUND_Y - 16, w: 64, h: 16, dir: 'up' },
  { x: 3180, y: GROUND_Y - 16, w: 64, h: 16, dir: 'up' },
  // Torre: espinhos no chão sob P1/P2 (punem quedas)
  { x: 5360, y: TOWER.floorY - 16, w: 160, h: 16, dir: 'up' },
  // Faces verticais da torre: impedem escalar com wall-jump em parede única
  { x: 4900, y: 100, w: 16, h: 680, dir: 'right' },
  { x: TOWER.x2 - 16, y: 480, w: 16, h: TOWER.floorY - 480, dir: 'left' },
  // Face esquerda da câmara do núcleo: impede contornar o abismo de vidro com wall-jump por baixo.
  { x: GLASS_GAP.x2 - 16, y: GLASS_GAP.floorY + 16, w: 16, h: GROUND_Y - GLASS_GAP.floorY - 16, dir: 'left' },
  // Abismo de vidro fechado por espinhos: face direita da borda e o fundo. Cair ali volta ao checkpoint da borda.
  { x: GLASS_GAP.x1, y: GLASS_GAP.floorY + 16, w: 16, h: GROUND_Y - GLASS_GAP.floorY - 32, dir: 'right' },
  { x: GLASS_GAP.x1 + 16, y: GROUND_Y - 16, w: GLASS_GAP.x2 - GLASS_GAP.x1 - 32, h: 16, dir: 'up' },
];

/** Lasers verticais (piso→teto do corredor). Desligado 0.14s: passar exige ≥0.15s a 240px/s. Com Bullet Time (0.4x) → 0.35s. */
export const LASERS: readonly LaserDef[] = [4080, 4220, 4360, 4500, 4640, 4780].map((x, i) => ({
  x,
  y1: LASER_CORRIDOR.ceilingY,
  y2: LASER_CORRIDOR.floorY,
  period: i % 2 === 0 ? 0.64 : 0.7,
  offTime: 0.14,
  phase: i * 0.21,
}));

// ---------------------------------------------------------------------------
// Coletáveis / pontos
// ---------------------------------------------------------------------------

/** y = superfície do chão onde o checkpoint fica de pé. */
export const CHECKPOINTS: readonly PointDef[] = [
  { x: 1530, y: GROUND_Y }, // após o firewall
  { x: 2150, y: GROUND_Y }, // antes do abismo
  { x: 2880, y: GROUND_Y }, // após o abismo / antes do túnel de 1986
  { x: 3574, y: GROUND_Y }, // base da chaminé
  { x: 3640, y: LASER_CORRIDOR.floorY }, // topo da chaminé, diante do pop-up (afastado do CD-ROM em 3676)
  { x: 4850, y: LASER_CORRIDOR.floorY }, // fim dos lasers / base da torre
  { x: 5470, y: 430 }, // P2 (antes do túnel do dash)
  { x: 6080, y: GLASS_GAP.floorY }, // borda do abismo de vidro
];

/**
 * Regra cronológica: quem abre uma era é a invenção que causou aquela interface. O jogador a pega na era
 * anterior (ano entre as duas), logo antes do obstáculo da era que ela libera, e só a alcança com as eras
 * já liberadas. 🇧🇷 = marco brasileiro: bônus no meio do trecho da era em que nasceu (não abre era, mas
 * conta para a nota S/A).
 */
export const ARTIFACT_PLACEMENTS: readonly ArtifactPlacement[] = [
  { id: ArtifactId.VALVE, x: 570, y: GROUND_Y - 34 }, // 1946, pega em 1890 → 1958 (bloco alto)
  { id: ArtifactId.PATINHO_FEIO, x: 1000, y: 1846 }, // 🇧🇷 1972, bônus em 1958 (desvio no alto)
  { id: ArtifactId.FLOPPY, x: 1330, y: GROUND_Y - 34 }, // 1976, pega em 1958 → 1977 (firewall)
  { id: ArtifactId.BALL_MOUSE, x: 1610, y: GROUND_Y - 34 }, // 1984, pega em 1977 → 1984 (janela-ponte)
  { id: ArtifactId.CARTRIDGE, x: 2840, y: GROUND_Y - 34 }, // 1985, pega em 1984 → 1986 (túnel)
  { id: ArtifactId.CHIP_16BIT, x: 3350, y: GROUND_Y - 34 }, // 1988, pega em 1986 → 1991 (chaminé)
  { id: ArtifactId.LUA, x: 3574, y: 1640 }, // 🇧🇷 1993, bônus em 1991 (meio da chaminé, entre as moedas)
  { id: ArtifactId.CD_ROM, x: 3676, y: LASER_CORRIDOR.floorY - 34 }, // 1993, pega em 1991 → 1995 (pop-up)
  { id: ArtifactId.MODEM, x: 3965, y: LASER_CORRIDOR.floorY - 34 }, // 1995, pega em 1995 → 1999 (no vão entre o pop-up e os lasers)
  { id: ArtifactId.URNA, x: 4430, y: LASER_CORRIDOR.floorY - 34 }, // 🇧🇷 1996, bônus no meio dos lasers (entre o 3º e o 4º)
  { id: ArtifactId.GPU_NEON, x: 4990, y: TOWER.floorY - 40 }, // 1999, pega em 1999 → 2005 (pulo duplo)
  { id: ArtifactId.SMARTPHONE, x: 5540, y: 395 }, // 2007, pega em 2005 → 2013 (botão skeuomórfico)
  { id: ArtifactId.PIX, x: 5830, y: 395 }, // 🇧🇷 2020, bônus em 2013 (plataforma entre os poços do dash)
  { id: ArtifactId.AI, x: 6070, y: GLASS_GAP.floorY - 34 }, // 2022, pega em 2013 → 2026
];

export const COINS: readonly PointDef[] = [
  // Setor 1
  { x: 250, y: 2160 }, { x: 380, y: 2160 }, { x: 672, y: 2040 }, { x: 828, y: 2060 },
  { x: 1020, y: 2050 },
  // Setor 2: arco sobre os espinhos depois do firewall, trilha até o abismo
  { x: 1700, y: 2160 }, { x: 1808, y: 2110 }, { x: 1900, y: 2160 }, { x: 1990, y: 2160 },
  { x: 2400, y: 2110 }, { x: 2520, y: 2090 }, { x: 2640, y: 2110 },
  // Túnel de 1986: uma moeda em cada pulinho sobre as valas, outra entre elas
  { x: 3072, y: 2125 }, { x: 3142, y: 2160 }, { x: 3212, y: 2125 },
  // Setor 3: chaminé em zigue-zague (segue o pulo de parede), Lua no meio
  { x: 3600, y: 2010 }, { x: 3548, y: 1830 }, { x: 3600, y: 1460 }, { x: 3548, y: 1290 },
  { x: 3600, y: 1130 },
  // Lasers: uma moeda por vão (a Urna ocupa o do meio)
  { x: 4150, y: 960 }, { x: 4290, y: 960 }, { x: 4570, y: 960 }, { x: 4710, y: 960 },
  // Setor 4: torre (subida da mola e pulo duplo)
  { x: 5088, y: 820 }, { x: 5088, y: 660 }, { x: 5260, y: 620 }, { x: 5380, y: 520 },
  // Setor 5: trilha do dash sobre o abismo de vidro
  { x: 6280, y: 400 }, { x: 6390, y: 400 }, { x: 6500, y: 400 }, { x: 6610, y: 400 },
  { x: 6700, y: 400 },
];

/**
 * Modo de teste: um ponto de partida por obstáculo. `era` é a era do obstáculo; ao pular para cá,
 * todas as eras até ela são liberadas e os artefatos que as liberam somem do mapa.
 */
export interface DevWarpDef extends PointDef {
  era: EraId;
  label: string;
}

export const DEV_WARPS: readonly DevWarpDef[] = [
  { era: EraId.PUNCH_1890, label: 'Início (ponte de cartão)', x: SPAWN.x, y: SPAWN.y },
  { era: EraId.VECTOR_1958, label: 'Bloco alto (primeiro pulo)', x: 540, y: GROUND_Y - 30 },
  { era: EraId.ASCII_1977, label: 'Firewall de comentários', x: 1320, y: GROUND_Y - 30 },
  { era: EraId.MAC_1984, label: 'Abismo (janela-ponte)', x: 2150, y: GROUND_Y - 30 },
  { era: EraId.NES_1986, label: 'Túnel 8-bit', x: 2880, y: GROUND_Y - 30 },
  { era: EraId.SNES_1991, label: 'Chaminé', x: 3574, y: GROUND_Y - 30 },
  { era: EraId.WIN95_1995, label: 'Pop-up 404', x: 3650, y: LASER_CORRIDOR.floorY - 30 },
  { era: EraId.Y2K_1999, label: 'Lasers', x: 3975, y: LASER_CORRIDOR.floorY - 30 },
  { era: EraId.FLASH_2005, label: 'Torre (pulo duplo)', x: 4960, y: TOWER.floorY - 30 },
  { era: EraId.FLAT_2013, label: 'Túnel do dash', x: 5470, y: 430 - 30 },
  { era: EraId.NEON_2026, label: 'Abismo de vidro', x: 6080, y: GLASS_GAP.floorY - 30 },
];

/** Placas de dica (origem embaixo/centro). */
export const SIGNS: readonly SignDef[] = [
  { x: 150, y: 2110, text: '// 1890: SEM PULO\n// Ande pela ponte de cartão' },
  { x: 560, y: 2110, text: '', step: { era: EraId.VECTOR_1958, act: '[␣] PULO', actTouch: '(A) PULO' } },
  { x: 1240, y: 2140, text: '// FIREWALL_COMMENT', touch: '// MURO "//" À FRENTE', step: { era: EraId.ASCII_1977, act: '→ atravesse o //', calm: true } },
  { x: 2280, y: 2140, text: '// ABISMO À FRENTE', step: { era: EraId.MAC_1984, act: 'arraste a janela\naté o meio do vão', actTouch: 'arraste a janela com\no dedo até o meio do vão', calm: true } },
  // Placas do túnel e da chaminé ficam separadas na horizontal E na vertical (a fonte 8/16-bit é larga).
  { x: 2810, y: 2120, text: '// TÚNEL 8-BIT', step: { era: EraId.NES_1986, act: '[␣] curto = pulinho', actTouch: '(A) curto = pulinho' } },
  { x: 3380, y: 2030, text: '// CHAMINÉ', step: { era: EraId.SNES_1991, act: '→ na parede + [␣]', actTouch: '→ na parede + (A)' } },
  // O corredor do pop-up (y 800..1000) não tem espaço livre: o próprio pop-up já explica o 1995
  // ("Erro 404" + OK / "visite 1995 [7]"), então a placa dos lasers fica DEPOIS dele, curta, à esquerda do 1º laser.
  { x: 4008, y: 990, text: '', step: { era: EraId.Y2K_1999, act: '[SHIFT]\n= lento', actTouch: '(BT)\n= lento' } },
  { x: 5010, y: 900, text: '// TORRE 2005\n// Pule na mola elástica' },
  { x: 5260, y: 600, text: '', step: { era: EraId.FLASH_2005, act: '[␣] no ar = pulo duplo', actTouch: '(A) no ar = pulo duplo' } },
  { x: 5420, y: 340, text: '// BOTÃO WEB 2.0 tapa o túnel', step: { era: EraId.FLAT_2013, act: '[X] DASH', actTouch: '(B) DASH' } },
  { x: 6080, y: 340, text: '// VIDRO', step: { era: EraId.NEON_2026, act: 'painéis + [X] DASH', actTouch: 'painéis + (B) DASH', calm: true } },
  { x: CORE_POS.x, y: 250, text: '// NÚCLEO 2026' },
];

/**
 * Tutorial na fase: na 1ª vez (por partida) que o jogador entra na área, o HUD mostra a dica.
 * Tokens trocados pelo React conforme o dispositivo: {PULO} {DASH} {BT} {ERAS} {MOUSE} e {ERA:<ano>}.
 */
export interface TutorialTipDef extends Rect {
  id: string;
  era: EraId;
  title: string;
  text: string;
  /** Versão curta (celular): o cartão da era certa pisca na barra, então basta dizer o que fazer. */
  short: string;
}

export const TUTORIAL_TIPS: readonly TutorialTipDef[] = [
  { id: 'start', era: EraId.PUNCH_1890, x: 0, y: 1800, w: 280, h: 600, title: 'Objetivo', text: 'pegue as invenções: cada uma libera uma era nova, com regras novas. Os marcos brasileiros são bônus. Em 1890 não há pulo — ande pela ponte de cartão.', short: 'pegue os artefatos para liberar eras. Em 1890 não há pulo: ande pela ponte.' },
  { id: 'block', era: EraId.VECTOR_1958, x: 500, y: 1800, w: 140, h: 600, title: 'Bloco alto', text: 'em 1890 não dá para pular. Troque para 1958 ({ERA:1958}) e use {PULO}.', short: 'use 1958 e pule com A.' },
  { id: 'firewall', era: EraId.ASCII_1977, x: 1260, y: 1800, w: 140, h: 600, title: 'Muralha de //', text: 'comentários são ignorados pelo computador. Em 1977 ({ERA:1977}) você atravessa.', short: 'use 1977 e atravesse o //.' },
  { id: 'chasm', era: EraId.MAC_1984, x: 2000, y: 1800, w: 240, h: 600, title: 'Abismo', text: 'em 1984 ({ERA:1984}) arraste a janela com {MOUSE} até o meio do vão e use-a de ponte.', short: 'use 1984 e arraste a janela até o vão.' },
  { id: 'tunnel', era: EraId.NES_1986, x: 2880, y: 1900, w: 80, h: 500, title: 'Espinhos no teto', text: 'em 1986 ({ERA:1986}) um toque curto em {PULO} dá um pulinho que não bate no teto.', short: 'use 1986: toque curto em A.' },
  { id: 'chimney', era: EraId.SNES_1991, x: 3380, y: 1900, w: 140, h: 500, title: 'Chaminé estreita', text: 'em 1991 ({ERA:1991}) encoste na parede e aperte {PULO} para quicar até o topo.', short: 'use 1991 e pule de parede em parede.' },
  { id: 'popup', era: EraId.WIN95_1995, x: 3524, y: 800, w: 176, h: 200, title: 'Pop-up 404', text: 'ele tapa o caminho. Em 1995 ({ERA:1995}) feche no [X] com {MOUSE}.', short: 'use 1995 e feche o pop-up no X.' },
  { id: 'lasers', era: EraId.Y2K_1999, x: 3940, y: 800, w: 140, h: 200, title: 'Lasers rápidos', text: 'em 1999 ({ERA:1999}) {BT} liga o Bullet Time: tudo fica lento e dá para passar.', short: 'use 1999 e toque BT (câmera lenta).' },
  { id: 'tower', era: EraId.FLASH_2005, x: 4900, y: 800, w: 140, h: 200, title: 'Torre', text: 'em 2005 ({ERA:2005}) quique na mola e use o pulo duplo ({PULO} no ar).', short: 'use 2005: mola + pulo duplo.' },
  { id: 'dash', era: EraId.FLAT_2013, x: 5420, y: 300, w: 140, h: 160, title: 'Túnel tapado', text: 'em 2013 ({ERA:2013}) o botão brilhante fica chapado e atravessável. Use {DASH} nos poços.', short: 'use 2013 e dê dash (B).' },
  { id: 'glass', era: EraId.NEON_2026, x: 6040, y: 300, w: 80, h: 160, title: 'Abismo de vidro', text: 'em 2026 ({ERA:2026}) os painéis existem e viram chão. Ande e use {DASH} nos vãos.', short: 'use 2026: ande nos painéis e dê dash.' },
];
