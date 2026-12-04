/**
 * HistoricalCodex — the museum's content (artifact + era lore).
 *
 * Every entry bridges 3 points so a player with zero computing-history background
 * gets the joke instantly:
 *   1. real world  — what it was, who made it, how people used it day to day;
 *   2. the problem — why it annoyed or amazed people at the time;
 *   3. the game    — how that trait literally became an obstacle or a power.
 *
 * Import graph (no cycles at module-evaluation time):
 *   types.ts  <-  HistoricalCodex.ts  <-  EraManager.ts  <-  AchievementSystem.ts
 * This module is a leaf: it imports ONLY from './types'. The unlock map's single source
 * of truth is `ARTIFACTS` in EraManager.ts; the `unlockedEras` literals below are only a
 * seed, and EraManager calls `syncArtifactUnlocks(ARTIFACTS)` right after declaring
 * ARTIFACTS, so `ARTIFACT_LORE[id].unlockedEras` always mirrors `ARTIFACTS[id].unlocks`
 * (a dev warning is printed if the seed drifted).
 *
 * All player-facing strings are PT-BR.
 */
import {
  ALL_ERAS,
  ArtifactId,
  EraId,
  eraLoreId,
  type ArtifactDef,
  type ArtifactLore,
  type EraLore,
  type LoreId,
} from './types';

// ---------------------------------------------------------------------------
// Artifacts
// ---------------------------------------------------------------------------

export const ARTIFACT_LORE: Record<ArtifactId, ArtifactLore> = {
  [ArtifactId.VALVE]: {
    id: ArtifactId.VALVE,
    name: 'Válvula Termiônica',
    popularNickname: 'A Lâmpada que Pensava',
    year: 1946,
    unlockedEras: [EraId.VECTOR_1958],
    realWorldReference:
      'Antes dos chips de silício, computador era feito de válvulas: tubos de vidro parecidos com lâmpadas, que ligavam e desligavam a corrente elétrica. ' +
      'Elas foram inventadas em 1904 (John Ambrose Fleming), mas viraram cérebro de computador com o ENIAC, apresentado em 1946 na Universidade da Pensilvânia: ' +
      '17.468 válvulas, cerca de 27 toneladas, ocupando uma sala inteira e esquentando como um forno.',
    culturalFootnote:
      'Válvula queimava igual lâmpada — e, com milhares delas, alguma sempre estava queimando. Parte do trabalho era caçar a válvula morta e trocá-la. ' +
      'Curiosidade: a tela redonda do osciloscópio de 1958 também é um tubo de vácuo, primo da válvula.',
    gameplayTranslation:
      'Com a válvula, a máquina deixa de ser engrenagem e cartão e vira eletricidade: ela responde na hora. Coletá-la libera 1958, a era do osciloscópio — ' +
      'pela primeira vez você pode pular, numa parábola fixa como a bola do Tennis for Two (também desenhada por um tubo de vácuo).',
    impactQuote: 'Uma sala inteira de vidro quente… para fazer contas que hoje o seu relógio faz dormindo.',
    discoveryHint:
      'Ela espera logo depois da ponte de cartão, ao pé de um bloco alto demais para quem não sabe pular.',
  },
  [ArtifactId.FLOPPY]: {
    id: ArtifactId.FLOPPY,
    name: 'Disquete 5¼"',
    popularNickname: 'O Avô do Ícone de Salvar',
    year: 1976,
    unlockedEras: [EraId.ASCII_1977],
    realWorldReference:
      'Em 1976, a Shugart Associates lançou o disquete de 5¼ polegadas: um disco magnético fininho e mole ("floppy" quer dizer molenga) dentro de uma capa de papelão. ' +
      'Pela primeira vez dava para levar programas e trabalhos para casa no bolso do casaco. Apple II e os primeiros PCs da IBM usavam esse formato, guardando entre uns 100 e 360 KB por disco.',
    culturalFootnote:
      'Sejamos honestos: o ícone de "Salvar" que você vê até hoje desenha o disquete de 3½" (o de plástico duro, com a portinha de metal, que veio depois). ' +
      'Mas foi o 5¼" que inventou o hábito de "salvar no disquete". E sim: ele morria se você dobrasse, encostasse num ímã ou esquecesse no sol.',
    gameplayTranslation:
      'Disquete = programas que você leva para casa, num computador que cabe na mesa. Ele libera 1977, o ano do Apple II, do TRS-80 e do Commodore PET: ' +
      'o computador pessoal de linha de comando, em que você digita ordens em texto — e descobre que "//" é um comentário que a máquina ignora.',
    impactQuote: 'Não dobre. Não molhe. Não chegue perto de ímã. E, por favor, salve antes de desligar.',
    discoveryHint:
      'Ele espera no chão, logo antes de uma muralha marcada com "//" que nenhum pulo atravessa.',
  },
  [ArtifactId.BALL_MOUSE]: {
    id: ArtifactId.BALL_MOUSE,
    name: 'Mouse de Bola',
    popularNickname: 'O Rato da Xerox PARC e do Macintosh',
    year: 1984,
    unlockedEras: [EraId.MAC_1984],
    realWorldReference:
      'O primeiro mouse foi feito nos anos 1960 por Douglas Engelbart e Bill English: uma caixinha de madeira com duas rodinhas de metal. O fio parecia um rabo — daí o nome "rato". ' +
      'Nos anos 1970, a Xerox PARC trocou as rodinhas por uma bola; em 1984 o Macintosh colocou o mouse na mesa de gente comum. ' +
      'Dentro, uma bola de borracha girava dois roletes: um media o movimento para os lados, o outro para cima e para baixo.',
    culturalFootnote:
      'A bola recolhia poeira, pelo de gato e migalha de biscoito. Os roletes criavam um anel de sujeira, o cursor começava a travar, ' +
      'e todo mundo aprendeu o ritual: abrir a tampinha, tirar a bola e raspar os roletes com a unha. Nos anos 2000, os mouses ópticos (de luz) aposentaram a bola.',
    gameplayTranslation:
      'Sem mouse não há interface gráfica: é ele que faz o "apontar e clicar". Ele libera 1984, quando o Macintosh pôs pastas, ícones e lixeira numa mesa na tela ' +
      'e as janelas viraram objetos que você agarra e arrasta — no jogo, uma janela vira ponte sobre o abismo.',
    impactQuote: 'Apontar e clicar mudou tudo. Limpar a bola, nem tanto.',
    discoveryHint:
      'Ele espera do outro lado da muralha marcada com "//". Para o computador, um comentário é invisível — só quem fala a língua de 1977 passa.',
  },
  [ArtifactId.CARTRIDGE]: {
    id: ArtifactId.CARTRIDGE,
    name: 'Cartucho de 8 bits',
    popularNickname: 'Assopra que Funciona!',
    year: 1985,
    unlockedEras: [EraId.NES_1986],
    realWorldReference:
      'Um cartucho é uma plaquinha com chips de memória ROM ("memória só de leitura") dentro de uma caixa de plástico. O jogo já está gravado no chip: ' +
      'encaixou, ligou, jogou — sem tela de carregamento. Em 1985 chegaram os consoles de 8 bits que dominaram a década: o NES, da Nintendo, nos Estados Unidos, ' +
      'e o Master System, da Sega, no Japão. No Brasil, a Tectoy lançou o Master System em 1989 e o fabricou aqui, com jogos traduzidos e até criados para o público brasileiro.',
    culturalFootnote:
      'Todo mundo assoprava o cartucho quando o jogo não ligava. Spoiler: quase sempre o que resolvia era só tirar e encaixar de novo — ' +
      'a umidade do sopro ainda ajudava a oxidar os contatos. E o Master System fez tanto sucesso por aqui que continuou sendo vendido no Brasil por décadas.',
    gameplayTranslation:
      'Os consoles de cartucho deram ao jogador controle total do personagem, com direcional e botões. O cartucho libera 1986, a era 8-bit: ' +
      'dá para corrigir o pulo no ar e escolher a altura pelo tempo do botão — um toque curto vira um pulinho.',
    impactQuote: 'Fffffff… pronto, agora funciona. (Não funciona. Mas a gente acreditava.)',
    discoveryHint:
      'Ele espera do outro lado do abismo, na entrada de um túnel com espinhos no teto — baixo demais para um pulo cheio.',
  },
  [ArtifactId.CHIP_16BIT]: {
    id: ArtifactId.CHIP_16BIT,
    name: 'Chip de 16 bits',
    popularNickname: 'O Dobro de Bits na Caixa',
    year: 1988,
    unlockedEras: [EraId.SNES_1991],
    realWorldReference:
      'Bits são quantos zeros e uns o processador trata de uma vez. Em 1988 a Sega lançou no Japão o Mega Drive, com o processador Motorola 68000, ' +
      'e em 1990 a Nintendo lançou o Super Famicom (Super Nintendo). No Brasil, a Tectoy trouxe o Mega Drive em 1990. ' +
      'Com chips mais potentes, cabiam mais cores na tela, sprites maiores e várias camadas de cenário.',
    culturalFootnote:
      'Começou a "guerra dos consoles": "16-BIT" estampado na caixa virou argumento de venda, e cada fã defendia o seu nas revistas e no recreio. ' +
      'Nos Estados Unidos, a Sega chegou a inventar o termo "Blast Processing" para dizer que o Mega Drive era mais rápido.',
    gameplayTranslation:
      'Mais processamento permitiu física mais rica nos jogos. O chip libera 1991, a era 16-bit: ' +
      'inércia de verdade (você embala e demora a parar) e pulo na parede para subir a chaminé.',
    impactQuote: 'Se na caixa estava escrito 16-BIT, era melhor. Ponto final.',
    discoveryHint: 'Fica no fim do túnel de 8 bits, ao pé de uma chaminé estreita demais para subir pulando normalmente.',
  },
  [ArtifactId.CD_ROM]: {
    id: ArtifactId.CD_ROM,
    name: 'CD-ROM',
    popularNickname: 'A Enciclopédia num Disco',
    year: 1993,
    unlockedEras: [EraId.WIN95_1995],
    realWorldReference:
      'O CD-ROM foi padronizado em 1985 pela Sony e pela Philips, mas virou febre no começo dos anos 1990, com os "kits multimídia" (drive de CD, placa de som e caixinhas) para o PC. ' +
      'Em 1993 chegaram a enciclopédia Encarta, da Microsoft, e o jogo Myst, que só cabiam em CD: cerca de 650 MB por disco, o mesmo que uns 450 disquetes.',
    culturalFootnote:
      'Revistas de informática vinham com CD-ROM de brinde, cheio de demos e programas. E a piada da época era o colega que usava a gaveta do drive como porta-copo.',
    gameplayTranslation:
      'Com som, vídeo e programas enormes, o PC virou máquina de multimídia para a família inteira — e precisava de uma interface para todo mundo. ' +
      'O CD-ROM libera 1995, o Windows 95: botão Iniciar, janelas, cliques e pop-ups de erro que você fecha no [X].',
    impactQuote: '650 megabytes! Quem é que vai precisar de tanto espaço?',
    discoveryHint: 'Ele espera no alto da chaminé, encostado num pop-up de erro que ninguém consegue fechar sem clicar.',
  },
  [ArtifactId.MODEM]: {
    id: ArtifactId.MODEM,
    name: 'Modem de Internet Discada',
    popularNickname: 'O Barulho que Conectava o Mundo',
    year: 1995,
    unlockedEras: [EraId.Y2K_1999],
    realWorldReference:
      'O modem (modulador-demodulador) transforma os dados do computador em sons que viajam pela linha de telefone. Em meados dos anos 1990 ele levou a internet para dentro das casas: ' +
      'em 1995 a internet comercial foi liberada no Brasil e os provedores começaram a vender acesso discado. Os modems mais rápidos chegavam a 56 kbps (padrão V.90, de 1998).',
    culturalFootnote:
      'Enquanto você navegava, o telefone de casa ficava ocupado — e quem tirava o fone do gancho ouvia só chiado. ' +
      'Muita gente esperava a meia-noite ou o fim de semana para conectar, quando a ligação era mais barata.',
    gameplayTranslation:
      'Com o mundo inteiro conectado, um erro de data podia derrubar sistemas em todo lugar ao mesmo tempo: era o medo do bug do milênio. ' +
      'O modem libera 1999 — e o Bullet Time, que desacelera os lasers para você passar com calma.',
    impactQuote: 'Piii… krrrr… tchhhh… CONECTADO. (A 56k, em dia bom.)',
    discoveryHint: 'Ele espera logo depois do pop-up 404, antes de um corredor de lasers rápidos demais para atravessar no tempo normal.',
  },
  [ArtifactId.GPU_NEON]: {
    id: ArtifactId.GPU_NEON,
    name: 'GPU',
    popularNickname: 'A Máquina de Desenhar Pixels',
    year: 1999,
    unlockedEras: [EraId.FLASH_2005],
    realWorldReference:
      'GPU é a placa de vídeo: um processador só para desenhar imagens, calculando milhões de pixels de uma vez. Em 1999 a NVIDIA lançou a GeForce 256 e a anunciou como "a primeira GPU" — ' +
      'ela própria calculava a geometria e a iluminação 3D, trabalho que antes sobrava para o processador principal. Pouco depois as GPUs passaram a rodar "shaders": ' +
      'pequenos programas que decidem a cor de cada pixel — sombra, brilho, reflexo.',
    culturalFootnote:
      'No mesmo ano, 1999, Matrix estreou com o "bullet time" — que, aliás, foi feito com dezenas de câmeras fotográficas enfileiradas, não com placa de vídeo. ' +
      'Hoje as GPUs desenham jogos, interfaces inteiras e também treinam inteligências artificiais.',
    gameplayTranslation:
      'Com a GPU sobrando poder, as interfaces ganharam brilho, reflexo e transparência — o visual "Aero" do Windows Vista só funcionava com placa de vídeo. ' +
      'Ela libera 2005, a Web 2.0 dos botões de gel, e um salto a mais de capacidade: o pulo duplo.',
    impactQuote: 'Milhões de pixels por segundo, e você ainda reclama do brilho da tela.',
    discoveryHint: 'Ela brilha na base de uma torre alta demais para um pulo só. Repare na mola ali perto.',
  },
  [ArtifactId.SMARTPHONE]: {
    id: ArtifactId.SMARTPHONE,
    name: 'Smartphone Touch',
    popularNickname: 'O Computador que Cabe no Bolso',
    year: 2007,
    unlockedEras: [EraId.FLAT_2013],
    realWorldReference:
      'Em 2007 a Apple apresentou o iPhone: um celular quase todo de tela, comandado com os dedos (tela "multitoque"), sem teclado físico. ' +
      'Em 2008 vieram as lojas de aplicativos e os primeiros celulares com Android. Em poucos anos o smartphone virou o computador principal de muita gente.',
    culturalFootnote:
      'Gestos que hoje parecem naturais — arrastar para rolar, fazer pinça para dar zoom — tiveram de ser ensinados nas propagandas. ' +
      'Os primeiros apps ainda imitavam objetos reais, como o bloco de notas amarelo e a estante de madeira dos livros.',
    gameplayTranslation:
      'Telas pequenas e tocadas com o dedo pediam botões simples, grandes e legíveis — o relevo e os reflexos começaram a sobrar. ' +
      'O smartphone libera 2013, o Flat Design que nasceu no celular (iOS 7), com o Dash para atravessar o túnel baixo.',
    impactQuote: 'Um telefone, um iPod e um navegador — e, no fim, o computador inteiro no bolso.',
    discoveryHint:
      'Ele brilha no alto da torre, onde só quem pula duas vezes chega — bem diante de um botão gordo e brilhante que tapa um túnel.',
  },
  [ArtifactId.AI]: {
    id: ArtifactId.AI,
    name: 'Inteligência Artificial',
    popularNickname: 'A Interface que Conversa',
    year: 2022,
    unlockedEras: [EraId.NEON_2026],
    realWorldReference:
      'A ideia de inteligência artificial é antiga (o termo nasceu em 1956, numa conferência em Dartmouth, nos EUA), mas em 2022 os modelos de linguagem chegaram ao público: ' +
      'em novembro, o ChatGPT, da OpenAI, permitiu conversar com uma IA em linguagem comum. Em pouco tempo, assistentes assim estavam em celulares, buscadores e editores de texto.',
    culturalFootnote:
      'Esses modelos aprendem com enormes quantidades de texto e imagem, treinados em milhares de GPUs — a mesma peça que você pegou em 1999. ' +
      'E erram com muita confiança: conferir a resposta virou parte do trabalho.',
    gameplayTranslation:
      'Quando a interface vira conversa, a tela fica em segundo plano: painéis translúcidos flutuando sobre o conteúdo. ' +
      'A IA libera 2026, a era do vidro — painéis que só existem agora e viram chão sobre o abismo.',
    impactQuote: 'Antes você aprendia a usar o computador. Agora ele tenta aprender com você.',
    discoveryHint: 'Ela espera na borda do abismo de vidro, logo depois do túnel do dash.',
  },
  // --- Marcos brasileiros (bônus: não abrem era, mas contam para a nota S/A) ---
  [ArtifactId.PATINHO_FEIO]: {
    id: ArtifactId.PATINHO_FEIO,
    name: 'Patinho Feio',
    popularNickname: 'O Primeiro Computador Feito no Brasil',
    year: 1972,
    unlockedEras: [],
    brazilian: true,
    realWorldReference:
      'Em 1972, professores e alunos do Laboratório de Sistemas Digitais da Escola Politécnica da USP apresentaram o Patinho Feio: ' +
      'o primeiro computador projetado e construído no Brasil. Era um minicomputador de 8 bits, montado peça por peça no laboratório, ' +
      'para provar que o país sabia fazer — e não só comprar — computadores.',
    culturalFootnote:
      'O nome era uma brincadeira de quem o construiu: um projeto pequeno e sem glamour perto das máquinas importadas. ' +
      'A experiência formou engenheiros que depois trabalharam nos computadores nacionais seguintes, como o G-10 e os da estatal Cobra.',
    gameplayTranslation:
      'Marco brasileiro: não abre era, mas conta para a nota final. Na mesma época dos grandes computadores importados, ' +
      'o Brasil já programava a própria máquina, instrução por instrução.',
    impactQuote: 'Feio para quem via de fora. Para quem construiu, era o começo da computação brasileira.',
    discoveryHint:
      'Algo verde e amarelo espera num desvio no alto, acima do caminho, antes da muralha de comentários. Suba no degrau e pule para trás — em 1958 não dá para corrigir o pulo no ar: mire antes de saltar.',
  },
  [ArtifactId.URNA]: {
    id: ArtifactId.URNA,
    name: 'Urna Eletrônica',
    popularNickname: 'O Voto que Virou Software',
    year: 1996,
    unlockedEras: [],
    brazilian: true,
    realWorldReference:
      'Em 1996, nas eleições municipais, o Tribunal Superior Eleitoral (TSE) estreou a urna eletrônica em parte das cidades brasileiras; ' +
      'em 2000 a eleição já foi toda eletrônica, em todo o país. O eleitor digita o número do candidato, confere a foto na tela e aperta CONFIRMA. ' +
      'O software da urna é assinado digitalmente e passa por testes públicos de segurança.',
    culturalFootnote:
      'Com o voto em papel, a apuração podia levar dias. Com a urna, o resultado de uma eleição nacional sai em poucas horas — ' +
      'e o bipe do CONFIRMA virou um dos sons mais conhecidos do país.',
    gameplayTranslation:
      'Marco brasileiro: não abre era, mas conta para a nota final. A urna une software e segurança: ' +
      'um sistema que precisa funcionar certo, na hora certa, sem falhar.',
    impactQuote: 'Digite. Confira. CONFIRMA. Um país inteiro apurado em horas.',
    discoveryHint:
      'Ela espera bem no meio do corredor de lasers, num vão entre dois feixes. Desacelere o tempo e vá de vão em vão.',
  },
  [ArtifactId.LUA]: {
    id: ArtifactId.LUA,
    name: 'Linguagem Lua',
    popularNickname: 'A Linguagem Brasileira que Roda no Mundo Todo',
    year: 1993,
    unlockedEras: [],
    brazilian: true,
    realWorldReference:
      'Lua é uma linguagem de programação criada em 1993 no Tecgraf, da PUC-Rio, por Roberto Ierusalimschy, Luiz Henrique de Figueiredo e Waldemar Celes. ' +
      'É pequena, rápida e feita para ser "embutida" dentro de outros programas, que passam a ser estendidos com scripts sem precisar ser reescritos.',
    culturalFootnote:
      'O nome é uma brincadeira: Lua veio depois de uma linguagem anterior do mesmo grupo, chamada SOL. ' +
      'Ela foi parar em World of Warcraft (2004), em que os jogadores reescreviam a própria interface do jogo com addons em Lua, no Adobe Lightroom e no Roblox.',
    gameplayTranslation:
      'Marco brasileiro: não abre era, mas conta para a nota final. Lua nasceu para estender programas com scripts, sem reescrevê-los — ' +
      'a mesma ideia que, anos depois, deixou jogadores refazerem a interface de jogos inteiros.',
    impactQuote: 'Feita no Rio, rodando no mundo: da interface do World of Warcraft aos jogos do Roblox.',
    discoveryHint: 'Ela flutua no meio da chaminé: quem sobe pulando de parede em parede passa por ela.',
  },
  [ArtifactId.PIX]: {
    id: ArtifactId.PIX,
    name: 'Pix',
    popularNickname: 'O Dinheiro que Virou Interface',
    year: 2020,
    unlockedEras: [],
    brazilian: true,
    realWorldReference:
      'O Pix é o sistema de pagamentos instantâneos criado pelo Banco Central do Brasil e lançado em novembro de 2020. ' +
      'Funciona 24 horas por dia, todos os dias: a transferência cai em segundos, usando uma chave (CPF, telefone, e-mail) ou um QR Code na tela.',
    culturalFootnote:
      'Em pouco tempo o Pix virou verbo ("me faz um Pix") e foi do banco grande à barraca da feira. ' +
      'Outros países passaram a estudar o modelo brasileiro de pagamento instantâneo.',
    gameplayTranslation:
      'Marco brasileiro: não abre era, mas conta para a nota final. Com o Pix, o dinheiro vira interface: um QR Code, um toque, pronto.',
    impactQuote: 'Aponta a câmera, confirma, caiu. Sem fila, sem horário, sem boleto.',
    discoveryHint: 'Ele espera na plataforma entre os dois poços do túnel do dash.',
  },
};

// ---------------------------------------------------------------------------
// Eras
// ---------------------------------------------------------------------------

export const ERA_LORE: Record<EraId, EraLore> = {
  [EraId.PUNCH_1890]: {
    era: EraId.PUNCH_1890,
    year: 1890,
    title: 'Cartão Perfurado',
    subtitle: 'Antes da tela: furos no papel guardavam os dados.',
    paradigm: 'Processamento em lote com cartões perfurados',
    realWorldReference:
      'Muito antes das telas, a "interface" com a máquina era um cartão de papel com furos. A ideia veio do tear de Jacquard (1804), ' +
      'que tecia desenhos lendo cartões furados. Em 1890 Herman Hollerith usou cartões e máquinas tabuladoras elétricas para apurar o censo dos EUA ' +
      'em muito menos tempo que o censo anterior. A empresa de Hollerith deu origem à IBM, e cartões perfurados alimentaram computadores até os anos 1970.',
    everydayExperience:
      'Não havia conversa com a máquina: você perfurava os cartões, entregava a pilha ao operador e voltava depois para buscar o resultado. ' +
      'Um furo errado — ou uma pilha que caía no chão e se embaralhava — significava recomeçar.',
    mechanicExplanation:
      'Sem interação em tempo real, aqui você não pula: só anda, como o cartão que avança na leitora. ' +
      'A ponte de cartão perfurado só existe nesta era — é ela que leva você até a Válvula.',
    quickTipToast: 'Cartão perfurado (1890): sem pulo e sem resposta em tempo real — ande pela ponte de cartão até a Válvula!',
    discoveryHint: 'O começo de tudo: furos no papel.',
  },
  [EraId.VECTOR_1958]: {
    era: EraId.VECTOR_1958,
    year: 1958,
    title: 'Tennis for Two',
    subtitle: 'O primeiro "videogame" foi uma bolinha verde num aparelho de laboratório.',
    paradigm: 'Computação analógica com tela de osciloscópio',
    realWorldReference:
      'Em outubro de 1958, o físico William Higinbotham montou um jogo de tênis para o dia de visitas do Brookhaven National Laboratory, nos EUA. ' +
      'A "tela" era um osciloscópio redondo — um aparelho de medir sinais elétricos — e um computador analógico (sem software, só circuitos) calculava a trajetória da bola em tempo real, com gravidade de verdade.',
    everydayExperience:
      'Os visitantes faziam fila para jogar. Cada jogador tinha uma caixinha com um botão giratório para escolher o ângulo e um botão para rebater. ' +
      'Depois de rebater, não dava para mudar nada: a bola seguia a curva que os circuitos calculavam.',
    mechanicExplanation:
      'Aqui você é aquela bolinha. O pulo segue uma parábola fixa: decidiu, pulou, acabou — não dá para corrigir no ar. ' +
      'O traço verde que fica para trás é o rastro do fósforo do osciloscópio, que demora um pouco para apagar.',
    quickTipToast: '1958 (Tennis for Two): o pulo é uma parábola fixa, como a bola do osciloscópio — mire antes de pular!',
    discoveryHint: 'Uma bolinha verde num laboratório de física. Algo feito de vidro e calor a acende.',
  },
  [EraId.ASCII_1977]: {
    era: EraId.ASCII_1977,
    year: 1977,
    title: 'Linha de Comando',
    subtitle: 'Sem janelas, sem mouse: você conversa com o computador digitando.',
    paradigm: 'Interface de linha de comando (CLI)',
    realWorldReference:
      'Em 1977 chegaram os primeiros computadores pessoais vendidos prontos: Apple II, Commodore PET e TRS-80. ' +
      'Não havia janelas nem ícones — era a "linha de comando" (CLI): uma tela preta, um cursor piscando, e você digitava ordens como "RUN" ou "LOAD".',
    everydayExperience:
      'Ligar o computador era encarar um cursor esperando instruções. Errou uma letra? "SYNTAX ERROR". ' +
      'Muita gente aprendeu a programar copiando, linha por linha, programas impressos em revistas.',
    mechanicExplanation:
      'Em código, "//" transforma a linha em comentário: um bilhete para humanos que o computador ignora por completo (o truque vem da linguagem BCPL, de 1967, e ficou famoso no C++). ' +
      'No jogo, paredes marcadas com "//" são comentários — em 1977 o mundo as ignora e você atravessa como se não existissem.',
    quickTipToast: "1977 (linha de comando): em código, '//' vira comentário ignorado — atravesse os blocos comentados!",
    discoveryHint: 'Um cursor pisca no escuro. Um disco que leva programas no bolso pode acordá-lo.',
  },
  [EraId.MAC_1984]: {
    era: EraId.MAC_1984,
    year: 1984,
    title: 'Macintosh e a Mesa de Trabalho',
    subtitle: 'A tela vira uma mesa: pastas, lixeira e janelas que você pega com o mouse.',
    paradigm: 'Interface gráfica (GUI) e metáfora da mesa de trabalho',
    realWorldReference:
      'Interface gráfica (GUI) é apontar e clicar em desenhos — ícones, menus, janelas — em vez de digitar comandos. ' +
      'A ideia nasceu nos anos 1970 na Xerox PARC, com o computador Alto. Em janeiro de 1984 a Apple lançou o Macintosh e levou isso para o público: ' +
      'tela de 9 polegadas, 512×342 pontos, só preto e branco (1 bit por ponto: aceso ou apagado).',
    everydayExperience:
      'Pela primeira vez muita gente usou um computador sem decorar comando nenhum: arquivo era uma folhinha, pasta era uma pasta, apagar era arrastar para a lixeira. ' +
      'As janelas se empilhavam como papéis numa mesa, e dava para arrastá-las com o mouse.',
    mechanicExplanation:
      'Se a tela é uma mesa, as janelas são objetos de verdade. Em 1984 uma janela vira plataforma sólida: arraste-a pela barra de título até o meio do abismo e use-a como ponte.',
    quickTipToast: '1984 (Macintosh): janelas viraram objetos na mesa — arraste a janela pelo título e faça uma ponte sobre o abismo!',
    discoveryHint: 'Uma mesa de trabalho em preto e branco te espera. Para chegar lá, você precisa de algo para apontar e clicar.',
  },
  [EraId.NES_1986]: {
    era: EraId.NES_1986,
    year: 1986,
    title: 'Consoles 8-Bit',
    subtitle: 'O videogame entra na sala — e o pulo ganha controle.',
    paradigm: 'Jogos de plataforma 8-bit',
    realWorldReference:
      'Em meados dos anos 1980 o Nintendo (NES/Famicom) espalhou o videogame pelas salas de estar. "8 bits" quer dizer que o processador lidava com números pequenos, de 0 a 255, de cada vez — ' +
      'por isso gráficos de quadradinhos e poucas cores. Super Mario Bros. (1985) virou o modelo de jogo de plataforma.',
    everydayExperience:
      'Controle com direcional em cruz e dois botões, cartucho encaixado, a família inteira disputando a vez. Ficar horas tentando passar de fase era normal.',
    mechanicExplanation:
      'O Mario trouxe dois truques que hoje parecem óbvios: dá para mudar a direção no meio do pulo (controle aéreo) ' +
      'e a altura depende de quanto tempo você segura o botão — toque curto, pulinho; segurar, pulo alto. No túnel com espinhos no teto, só o pulinho passa.',
    quickTipToast: '1986 (8-bit, estilo Mario): segurar o pulo = pulo alto; toque curto = pulinho — use o pulinho no túnel de espinhos!',
    discoveryHint: 'Cores vibrantes e pulos controláveis. Um cartucho encaixado abre essa porta.',
  },
  [EraId.SNES_1991]: {
    era: EraId.SNES_1991,
    year: 1991,
    title: '16-Bit e Parallax',
    subtitle: 'Cenários em camadas, velocidade e embalo.',
    paradigm: 'Jogos 16-bit: parallax e física com embalo',
    realWorldReference:
      'Super Nintendo e Mega Drive (no Brasil, pela Tectoy) dominaram o começo dos anos 1990. Com 16 bits, cabiam mais cores e várias camadas de cenário. ' +
      'O "parallax" é o truque de mover o fundo mais devagar que a frente, como a paisagem vista da janela do carro, criando profundidade. ' +
      'Sonic (1991) fez sucesso com velocidade e embalo.',
    everydayExperience:
      'Revistas de videogame, locadoras, a briga "Nintendo ou Sega?". Os personagens deixaram de parar seco: ganhavam velocidade aos poucos e derrapavam para frear.',
    mechanicExplanation:
      'Em 1991 o corpo tem inércia: acelera e desacelera em vez de parar seco. E vale o pulo na parede (wall-jump), que jogos 16-bit como Mega Man X e Super Metroid popularizaram: ' +
      'encoste na parede e aperte pulo para quicar de um lado para o outro e subir a chaminé estreita.',
    quickTipToast: '1991 (16-bit): agora tem embalo e pulo na parede — quique entre as paredes para subir a chaminé!',
    discoveryHint: 'Camadas de cenário deslizando em velocidades diferentes. Um chip de 16 bits abre essa porta.',
  },
  [EraId.WIN95_1995]: {
    era: EraId.WIN95_1995,
    year: 1995,
    title: 'Windows 95',
    subtitle: 'Botão Iniciar, cinza em relevo e caixas de erro por todo lado.',
    paradigm: 'Desktop do PC doméstico e a web nascente',
    realWorldReference:
      'Em agosto de 1995 a Microsoft lançou o Windows 95, com botão Iniciar, barra de tarefas e botões cinza "em relevo". O PC virou eletrodoméstico, ' +
      'e a internet começava a chegar às casas — junto com o "404", o erro de página não encontrada.',
    everydayExperience:
      'Internet discada apitando, programa travando, e janelinhas de erro brotando na frente do que você queria fazer. A reação virou reflexo: mirar no [X] e fechar.',
    mechanicExplanation:
      'Em 1995 quem manda é o mouse. O pop-up "Erro 404" é uma parede sólida no corredor dos lasers (em qualquer era) até ser fechado — e só aparece de verdade em 1995: ' +
      'clique no [X] ou no OK para tirá-lo da frente. Em troca, o sistema não deixa pular na parede.',
    quickTipToast: '1995 (Windows 95): o pop-up 404 tapa o caminho — {CLIQUE} no [X] para fechá-lo (aqui não tem pulo na parede)!',
    discoveryHint: 'Um botão Iniciar e uma caixa de erro irritante. Um disco prateado cheio de multimídia abre essa porta.',
  },
  [EraId.Y2K_1999]: {
    era: EraId.Y2K_1999,
    year: 1999,
    title: 'Bug do Milênio e Matrix',
    subtitle: 'O mundo com medo do ano 2000 — e o tempo em câmera lenta.',
    paradigm: 'Estética Y2K: verde de terminal, metal cromado e skins',
    realWorldReference:
      'O "bug do milênio" (Y2K): para economizar memória, muitos sistemas antigos guardavam o ano só com dois dígitos — 1999 virava "99". ' +
      'Na virada, "00" poderia ser lido como 1900, bagunçando bancos, contas e agendas. O mundo gastou centenas de bilhões de dólares corrigindo, e quase nada quebrou. ' +
      'No mesmo ano, Matrix popularizou o "bullet time": a ação congela em câmera lenta enquanto a câmera gira.',
    everydayExperience:
      'Notícias sobre aviões caindo e bancos zerando à meia-noite, gente sacando dinheiro por precaução, Winamp tocando MP3 com skins cromadas e chuva de letras verdes como protetor de tela.',
    mechanicExplanation:
      'Em 1999 você ganha o Bullet Time: toque em Shift (liga/desliga) e os obstáculos passam a andar a 40% da velocidade. Os lasers do corredor piscam rápido demais para atravessar normalmente — ' +
      'em câmera lenta, a brecha entre um disparo e outro fica grande o bastante.',
    quickTipToast: '1999 (Matrix): toque {BT} para ligar o Bullet Time — os lasers ficam lentos e dá para passar entre os disparos!',
    discoveryHint: 'Números verdes chovendo e um relógio prestes a virar para 2000. Um modem chiando na linha de telefone destrava esse tempo.',
  },
  [EraId.FLASH_2005]: {
    era: EraId.FLASH_2005,
    year: 2005,
    title: 'Web 2.0 e Skeuomorfismo',
    subtitle: 'Botões tão brilhantes que dava vontade de lamber.',
    paradigm: 'Skeuomorfismo: telas imitando objetos reais',
    realWorldReference:
      'Skeuomorfismo é quando a tela imita objetos de verdade: couro costurado, madeira, metal escovado, botões de vidro com reflexo. ' +
      'Na metade dos anos 2000, a "Web 2.0" era feita de botões brilhantes, cantos arredondados e animações em Flash; depois vieram o Aero do Windows Vista ' +
      'e o iPhone (2007), com o app de notas imitando bloco de papel amarelo.',
    everydayExperience:
      'Orkut, MSN, vídeos em Flash e sites com selo "beta". O botão tinha sombra, reflexo e degradê — parecia que dava para apertar com o dedo.',
    mechanicExplanation:
      'Se o botão parece um objeto de verdade, ele tem volume de verdade: no jogo os botões brilhantes de 2005 são paredes sólidas. ' +
      'E 2005 te dá um salto a mais — o pulo duplo — para subir a torre depois da mola.',
    quickTipToast: '2005 (Web 2.0): botões brilhantes têm "volume físico" e são sólidos — use o pulo duplo para subir a torre!',
    discoveryHint: 'Tudo brilha, tudo tem reflexo. Uma placa de vídeo mostra o caminho.',
  },
  [EraId.FLAT_2013]: {
    era: EraId.FLAT_2013,
    year: 2013,
    title: 'Flat Design',
    subtitle: 'Da noite para o dia, todo o relevo sumiu.',
    paradigm: 'Design plano: cores lisas, sem textura nem sombra',
    realWorldReference:
      'O Flat Design ("design plano") jogou fora couro, madeira e reflexos: só cores lisas, ícones simples e muito espaço em branco. ' +
      'A Microsoft já vinha nessa linha com o estilo Metro (Windows Phone 7, em 2010, e Windows 8, em 2012). Em 2013 a Apple lançou o iOS 7 e achatou o iPhone inteiro de uma vez.',
    everydayExperience:
      'Você atualizou o celular e todos os ícones mudaram. Uns amaram, outros reclamaram que não sabiam mais o que era botão e o que era texto.',
    mechanicExplanation:
      'Ao trocar de 2005 para 2013, o botão brilhante perde todo o volume e vira um desenho chapado — e desenho chapado não segura ninguém: você passa através dele. ' +
      '2013 também te dá o Dash, uma arrancada curta para atravessar o túnel baixo.',
    quickTipToast: '2013 (Flat Design): o relevo sumiu — o botão brilhante fica chapado e atravessável; use o Dash no túnel!',
    discoveryHint: 'Um mundo sem sombras, sem texturas, sem relevo. Um celular de tela de toque abre essa porta.',
  },
  [EraId.NEON_2026]: {
    era: EraId.NEON_2026,
    year: 2026,
    title: 'Vidro Espacial',
    subtitle: 'Painéis de vidro fosco flutuando no ar.',
    paradigm: 'Interfaces espaciais e Glassmorphism',
    realWorldReference:
      'Glassmorphism é o estilo de "vidro fosco": painéis translúcidos que desfocam o que está atrás, com bordas que pegam luz. O termo viralizou por volta de 2020, ' +
      'e o estilo explodiu com os óculos de realidade mista (Apple Vision Pro, Meta Quest), em que as janelas flutuam no seu quarto, e com o "Liquid Glass" que a Apple apresentou em 2025.',
    everydayExperience:
      'Menus que deixam ver o fundo borrado, janelas flutuando no ar à sua frente, controles que reagem à luz. Bonito — e às vezes difícil de ler.',
    mechanicExplanation:
      'Em 2026 os painéis de vidro existem de verdade e viram chão sobre o abismo — em qualquer outra era eles somem. ' +
      'O teto baixo não deixa pular: corra e use o Dash de painel em painel.',
    quickTipToast: '2026 (vidro fosco): os painéis de vidro só existem nesta era — use-os de chão e dê Dash entre eles!',
    discoveryHint: 'Vidro flutuando no escuro, brilhando em neon. Uma inteligência que conversa abre essa porta.',
  },
};

// ---------------------------------------------------------------------------
// Ids & getters
// ---------------------------------------------------------------------------

/** 10 artifact ids + 11 era ids (`era-<year>`), in museum order. */
export const ALL_LORE_IDS: readonly LoreId[] = [
  ...(Object.values(ArtifactId) as ArtifactId[]),
  ...ALL_ERAS.map((era) => eraLoreId(era)),
];

export function getArtifactLore(id: ArtifactId): ArtifactLore {
  return ARTIFACT_LORE[id];
}

export function getEraLore(id: EraId): EraLore {
  return ERA_LORE[id];
}

/** True if `id` is a known lore id (artifact or era). */
export function isLoreId(id: unknown): id is LoreId {
  return typeof id === 'string' && (ALL_LORE_IDS as readonly string[]).includes(id);
}

/**
 * Makes `ARTIFACT_LORE[id].unlockedEras` mirror the game's real unlock map.
 * Called once by EraManager.ts right after `ARTIFACTS` is declared (so no circular import).
 */
export function syncArtifactUnlocks(defs: Record<ArtifactId, ArtifactDef>): void {
  for (const id of Object.values(ArtifactId) as ArtifactId[]) {
    const def = defs[id];
    if (!def) continue;
    const lore = ARTIFACT_LORE[id];
    const seed = lore.unlockedEras;
    const drifted = seed.length !== def.unlocks.length || seed.some((era, i) => era !== def.unlocks[i]);
    if (drifted && import.meta.env?.DEV) {
      console.warn(`[HistoricalCodex] unlockedEras of "${id}" drifted from ARTIFACTS; using ARTIFACTS.`);
    }
    lore.unlockedEras = [...def.unlocks];
  }
}
