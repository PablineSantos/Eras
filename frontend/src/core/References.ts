/**
 * Referências e fontes do conteúdo histórico (PI 2026/2 — 3.1.4 e 3.4.7).
 *
 * Cada referência aponta para as fichas do museu que ela fundamenta (`about`).
 * Formato inspirado na ABNT (NBR 6023). Ao acrescentar um texto no HistoricalCodex,
 * acrescente aqui a fonte usada. Datas de acesso: data da revisão do conteúdo.
 */
import { ArtifactId, EraId, eraLoreId, type LoreId } from './types';

export interface Reference {
  id: string;
  /** Texto da referência no estilo ABNT. */
  text: string;
  url?: string;
  /** Fichas (artefatos/eras) que usam esta fonte. Vazio = referência geral. */
  about: LoreId[];
}

const ACCESSED = 'Acesso em: 1 dez. 2026.';

export const REFERENCES: readonly Reference[] = [
  // --- Gerais -------------------------------------------------------------
  {
    id: 'ceruzzi',
    text: 'CERUZZI, Paul E. A history of modern computing. 2. ed. Cambridge: MIT Press, 2003.',
    about: [],
  },
  {
    id: 'campbell-kelly',
    text: 'CAMPBELL-KELLY, Martin et al. Computer: a history of the information machine. 3. ed. Boulder: Westview Press, 2014.',
    about: [],
  },
  {
    id: 'isaacson',
    text: 'ISAACSON, Walter. Os inovadores: uma biografia da revolução digital. São Paulo: Companhia das Letras, 2014.',
    about: [],
  },
  // --- Eras ---------------------------------------------------------------
  {
    id: 'hollerith',
    text: 'U.S. CENSUS BUREAU. The Hollerith machine. Washington, DC. Disponível em: https://www.census.gov/about/history/bureau-history/census-innovations/technology/hollerith-tabulator.html. ' + ACCESSED,
    url: 'https://www.census.gov/about/history/bureau-history/census-innovations/technology/hollerith-tabulator.html',
    about: [eraLoreId(EraId.PUNCH_1890)],
  },
  {
    id: 'eniac',
    text: 'PENN ENGINEERING. ENIAC. Philadelphia: University of Pennsylvania. Disponível em: https://www.seas.upenn.edu/about/history-heritage/eniac/. ' + ACCESSED,
    url: 'https://www.seas.upenn.edu/about/history-heritage/eniac/',
    about: [ArtifactId.VALVE],
  },
  {
    id: 'tennis-for-two',
    text: 'BROOKHAVEN NATIONAL LABORATORY. The first video game? Upton, NY. Disponível em: https://www.bnl.gov/about/history/firstvideo.php. ' + ACCESSED,
    url: 'https://www.bnl.gov/about/history/firstvideo.php',
    about: [eraLoreId(EraId.VECTOR_1958)],
  },
  {
    id: 'chm',
    text: 'COMPUTER HISTORY MUSEUM. Timeline of computer history. Mountain View, CA. Disponível em: https://www.computerhistory.org/timeline/. ' + ACCESSED,
    url: 'https://www.computerhistory.org/timeline/',
    about: [
      eraLoreId(EraId.ASCII_1977),
      eraLoreId(EraId.MAC_1984),
      ArtifactId.FLOPPY,
      ArtifactId.BALL_MOUSE,
      ArtifactId.CARTRIDGE,
      ArtifactId.CHIP_16BIT,
      ArtifactId.CD_ROM,
      ArtifactId.GPU_NEON,
      ArtifactId.SMARTPHONE,
    ],
  },
  {
    id: 'master-system',
    text: 'MASTER SYSTEM. In: WIKIPÉDIA: a enciclopédia livre. Disponível em: https://pt.wikipedia.org/wiki/Master_System. ' + ACCESSED,
    url: 'https://pt.wikipedia.org/wiki/Master_System',
    about: [ArtifactId.CARTRIDGE],
  },
  {
    id: 'mega-drive',
    text: 'MEGA DRIVE. In: WIKIPÉDIA: a enciclopédia livre. Disponível em: https://pt.wikipedia.org/wiki/Mega_Drive. ' + ACCESSED,
    url: 'https://pt.wikipedia.org/wiki/Mega_Drive',
    about: [ArtifactId.CHIP_16BIT],
  },
  {
    id: 'cd-rom',
    text: 'CD-ROM. In: WIKIPÉDIA: a enciclopédia livre. Disponível em: https://pt.wikipedia.org/wiki/CD-ROM. ' + ACCESSED,
    url: 'https://pt.wikipedia.org/wiki/CD-ROM',
    about: [ArtifactId.CD_ROM],
  },
  {
    id: 'internet-brasil',
    text: 'INTERNET NO BRASIL. In: WIKIPÉDIA: a enciclopédia livre. Disponível em: https://pt.wikipedia.org/wiki/Internet_no_Brasil. ' + ACCESSED,
    url: 'https://pt.wikipedia.org/wiki/Internet_no_Brasil',
    about: [ArtifactId.MODEM],
  },
  {
    id: 'modem',
    text: 'MODEM. In: WIKIPÉDIA: a enciclopédia livre. Disponível em: https://pt.wikipedia.org/wiki/Modem. ' + ACCESSED,
    url: 'https://pt.wikipedia.org/wiki/Modem',
    about: [ArtifactId.MODEM],
  },
  {
    id: 'dartmouth',
    text: 'MCCARTHY, John et al. A proposal for the Dartmouth summer research project on artificial intelligence. 1955. Disponível em: http://jmc.stanford.edu/articles/dartmouth/dartmouth.pdf. ' + ACCESSED,
    url: 'http://jmc.stanford.edu/articles/dartmouth/dartmouth.pdf',
    about: [ArtifactId.AI],
  },
  {
    id: 'openai-chatgpt',
    text: 'OPENAI. Introducing ChatGPT. San Francisco, 30 nov. 2022. Disponível em: https://openai.com/index/chatgpt/. ' + ACCESSED,
    url: 'https://openai.com/index/chatgpt/',
    about: [ArtifactId.AI],
  },
  // --- Marcos brasileiros ------------------------------------------------
  {
    id: 'patinho-feio',
    text: 'PATINHO FEIO (computador). In: WIKIPÉDIA: a enciclopédia livre. Disponível em: https://pt.wikipedia.org/wiki/Patinho_Feio_(computador). ' + ACCESSED,
    url: 'https://pt.wikipedia.org/wiki/Patinho_Feio_(computador)',
    about: [ArtifactId.PATINHO_FEIO],
  },
  {
    id: 'lua-hopl',
    text: 'IERUSALIMSCHY, Roberto; FIGUEIREDO, Luiz Henrique de; CELES, Waldemar. The evolution of Lua. In: HISTORY OF PROGRAMMING LANGUAGES CONFERENCE (HOPL III), 3., 2007, San Diego. Proceedings [...]. New York: ACM, 2007.',
    about: [ArtifactId.LUA],
  },
  {
    id: 'lua-org',
    text: 'LUA. About Lua. Rio de Janeiro: PUC-Rio. Disponível em: https://www.lua.org/about.html. ' + ACCESSED,
    url: 'https://www.lua.org/about.html',
    about: [ArtifactId.LUA],
  },
  {
    id: 'tse-urna',
    text: 'TRIBUNAL SUPERIOR ELEITORAL. Urna eletrônica. Brasília, DF. Disponível em: https://www.tse.jus.br/eleicoes/urna-eletronica. ' + ACCESSED,
    url: 'https://www.tse.jus.br/eleicoes/urna-eletronica',
    about: [ArtifactId.URNA],
  },
  {
    id: 'bcb-pix',
    text: 'BANCO CENTRAL DO BRASIL. Pix. Brasília, DF. Disponível em: https://www.bcb.gov.br/estabilidadefinanceira/pix. ' + ACCESSED,
    url: 'https://www.bcb.gov.br/estabilidadefinanceira/pix',
    about: [ArtifactId.PIX],
  },
];

/** Referências que fundamentam uma ficha (artefato ou era). */
export function referencesFor(id: LoreId): Reference[] {
  return REFERENCES.filter((r) => r.about.includes(id));
}
