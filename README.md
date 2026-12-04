# Eras: Crônicas da Interface

> Um jogo de plataforma em que **a história das interfaces é a mecânica**. Atravesse mais de 130 anos de computação, do cartão perfurado de 1890 a uma interface "neon glass" de 2026, e a cada era mudam os gráficos, a física e as regras do jogo.

Projeto Integrador 2026/2 — Engenharia de Software, 6º período, Faculdade SENAI FATESG.
Tema: *Museu Interativo da Computação*, abordagem **Museu Gamificado**, eixo **Software**.

📖 **Documento de conceito completo: [docs/CONCEITO.md](docs/CONCEITO.md)** — visão, premissa, fantasia do jogador, o significado de cada era e a filosofia de design.

---

## O conceito

A linha do tempo das interfaces se partiu. Para restaurá-la, o jogador percorre uma única fase contínua e viaja entre **11 eras da computação**. Trocar de era não muda só a aparência: muda **o que o personagem consegue fazer**.

- Em **1890**, com o cartão perfurado, não há interação em tempo real: o personagem não pula, só anda.
- Em **1958** o pulo é uma parábola fixa, sem controle no ar, como a bola do *Tennis for Two* no osciloscópio.
- Em **1977**, no terminal, paredes de `// comentário` deixam de existir: o código comentado não é executado.
- Em **1984** as janelas viram objetos físicos: dá para arrastá-las e usá-las como ponte. Em **1995** o mouse fecha o pop-up de erro que bloqueia o caminho.
- Em **1999** o *Bullet Time* desacelera o mundo para passar pelos lasers.
- De **2005** a **2026** chegam o pulo duplo, o dash, o *coyote time* e os painéis de vidro.

Cada obstáculo da fase foi desenhado para ser resolvido por **uma era específica**. O jogador aprende a história da interface **usando-a**.

### Pilares de design

1. **A era é a ferramenta.** Toda mecânica nasce de uma característica real da época (cartões, vetores, texto, janelas, 8/16 bits, Flash, flat design).
2. **Uma fase, muitas leituras.** O mesmo mapa é redesenhado em cada era: texturas, fundo, HUD, fontes e sons.
3. **O sistema operacional faz parte do jogo.** Janelas e pop-ups em HTML ficam sobre o canvas e interagem com a física do Phaser.
4. **Progressão cronológica.** Em cada era o jogador coleta uma invenção daquele período, e ela abre a era seguinte.

---

## As 11 eras

| Tecla | Ano | Era | Mecânica destaque |
|:---:|:---:|---|---|
| `1` | 1890 | Cartão Perfurado | Sem pulo; a ponte de cartão só existe aqui |
| `2` | 1958 | Tennis for Two | Pulo sem controle no ar; o osciloscópio desenha a trajetória |
| `3` | 1977 | Terminal ASCII | Atravessa paredes `// comentário` |
| `4` | 1984 | Macintosh 1-bit | Arrastar janelas (a janela-ponte só existe aqui) |
| `5` | 1986 | 8-Bit Arcade | Controle aéreo + pulo variável (toque curto = pulinho) |
| `6` | 1991 | 16-Bit Parallax | Inércia + wall-jump |
| `7` | 1995 | Windows 95 | Fechar pop-ups (o SO troca o wall-jump pelo mouse) |
| `8` | 1999 | Cyber Y2K | Bullet Time (obstáculos a 40%) |
| `9` | 2005 | Flash & Aero | Pulo duplo |
| `0` | 2013 | Flat Design | Dash + coyote time; botões skeuomórficos somem |
| `-` | 2026 | Neon Glass | Painéis de vidro sólidos + dash |

As mecânicas se acumulam a partir de 1991 (exceto em 1995). Mesmo assim, **cada era tem um obstáculo que só ela resolve**.

---

## A fase

Uma única fase horizontal de 6900 × 2400 px, dividida em cinco setores. Os obstáculos seguem a ordem histórica:

| Setor | Desafio | Era para resolver |
|---|---|---|
| **1. Início** | Poço de espinhos com ponte de cartão, bloco alto, saltos de trajetória fixa e um *firewall* de comentários | 1890 → 1958 → 1977 |
| **2. Abismo e túnel** | Um vão largo demais para pular; depois, um túnel com espinhos no teto | 1984 (janela-ponte) → 1986 (pulinho) |
| **3. Chaminé, pop-up e lasers** | Subida vertical estreita; um pop-up "Erro Fatal 404" tapa o corredor; depois, 6 lasers pulsantes | 1991 (wall-jump) → 1995 (fechar o pop-up) → 1999 (Bullet Time) |
| **4. Torre** | Mola elástica, plataformas altas e um túnel baixo tapado por um botão de gel da Web 2.0 | 2005 (pulo duplo) → 2013 (o flat apaga o botão; dash) |
| **5. Vidro e Núcleo** | Um abismo sob teto baixo, atravessável só pelos painéis de vidro, e o Núcleo | 2026 (painéis + dash) |

Checkpoints (bandeiras) definem onde o jogador renasce ao morrer.

### Artefatos (progressão cronológica)

Regra: **na era em que está, o jogador pega uma invenção daquele período, e ela abre a era seguinte.** Cada artefato fica logo antes do obstáculo da era que libera. 🇧🇷 = marco da computação brasileira.

| Pega em | Artefato | Ano | Libera |
|:---:|---|:---:|:---:|
| 1890 | Válvula Termiônica | 1946 | 1958 |
| 1958 | 🇧🇷 Patinho Feio (primeiro computador feito no Brasil, Poli-USP) | 1972 | 1977 |
| 1977 | Disquete 5¼" | 1976 | 1984 |
| 1984 | Mouse de Bola | 1984 | 1986 |
| 1986 | Cartucho do Master System (Tectoy) | 1989 | 1991 |
| 1991 | 🇧🇷 Linguagem Lua (PUC-Rio) | 1993 | 1995 |
| 1995 | 🇧🇷 Urna Eletrônica (TSE) | 1996 | 1999 |
| 1999 | GPU | 1999 | 2005 |
| 2005 | Smartphone Touch | 2007 | 2013 |
| 2013 | 🇧🇷 Pix (Banco Central) | 2020 | 2026 |

Ao pegar um artefato, um cartão conta a história dele. Tentar viajar para uma era ainda bloqueada mostra qual artefato falta.

---

## Conteúdo educativo

- **Como jogar:** antes de começar (e no menu de pausa), uma tela explica o objetivo, os artefatos, as eras, o progresso e os controles do dispositivo em uso.
- **Tutorial na fase:** na primeira chegada a cada obstáculo, uma dica diz qual era resolve o trecho. No celular a dica é curta e o cartão da era certa pisca na barra de eras.
- **Referências no jogo:** depois de usar uma mecânica, aparece a referência histórica real por trás dela.
- **Museu (tecla `M`):** fichas de cada era e artefato — o que foi, curiosidades, como virou mecânica — e conquistas.
- **Galeria das Eras:** ao vencer, um museu com um quadro por era (captura real da fase), o que o jogador aprendeu e o colecionável daquela era, que reabre a mensagem completa ao clicar.
- **Conquistas e colecionáveis:** lista completa em [docs/CONQUISTAS-E-COLETAVEIS.md](docs/CONQUISTAS-E-COLETAVEIS.md).
- **Referências:** todas as fontes em estilo ABNT, em [src/core/References.ts](frontend/src/core/References.ts) e na aba *Referências* da galeria.

---

## Controles

### Teclado

| Tecla | Ação |
|---|---|
| `←` `→` | mover |
| `Espaço` | pular (a partir de 1958; pulo duplo a partir de 2005) |
| `1` … `0`, `-` | viajar entre eras desbloqueadas |
| `Parede + Espaço` | wall-jump (1991+) |
| `Shift` | liga/desliga o Bullet Time (1999) |
| `X` / `K` / `Shift` | dash (2013+) |
| Mouse | arrastar janelas (1984) e fechar pop-ups (1995) |
| `M` | museu |
| `Esc` / `P` | pausar / continuar |

A barra da linha do tempo, embaixo, também troca de era com um clique e tem os botões **Pausar** e **Reiniciar**.

### Controle (gamepad)

Analógico/D-pad move, `A` pula, `B`/`X`/`RT` dash, `LT` Bullet Time, `LB`/`RB` trocam de era, `START` pausa, `SELECT` abre o museu.

### Celular (na horizontal)

Direcional à esquerda e botões `A` (pulo), `B` (dash) e `BT` (Bullet Time) à direita, dimensionados pelo tamanho físico da tela. Entre eles fica a **barra de eras** com `◀` `▶` e os anos — tocar num ano vai direto para a era. A faixa do topo mostra ano, moedas, artefatos, mortes e tempo, com os botões **Museu** e **Pausa**.

No iPhone a página inteira é reduzida pelo próprio Safari (meta viewport, altura virtual de 720), o que evita o consumo de memória de escalas por CSS ([src/core/IosViewport.ts](frontend/src/core/IosViewport.ts)).

---

## Arquitetura

O jogo combina **Phaser 3** (mundo, física, renderização) com **React** (HUDs temáticos, janelas do SO, telas). As duas camadas conversam só por um barramento de eventos tipado.

```
                 ┌──────────────────────┐
  teclas/toque ─▶│     EraManager       │──▶ ERA_CHANGED / ERAS_UNLOCKED
                 │ era atual, desbloqueio│
                 └──────────┬───────────┘
                            │
                    ┌───────▼────────┐
                    │    EventBus    │  (contrato em frontend/src/core/types.ts)
                    └───┬────────┬───┘
                        │        │
     ┌──────────────────▼─┐    ┌─▼─────────────────────────┐
     │  Phaser (canvas)   │    │  React (DOM sobre o canvas)│
     │  MainLevelScene    │    │  HUD temático por era      │
     │  Player, lasers,   │◀──▶│  Janelas arrastáveis (SO)  │
     │  texturas por era  │    │  Título, pausa, museu      │
     └────────────────────┘    └────────────────────────────┘
```

- **Janelas DOM viram colisores.** O React converte a posição de tela da janela em coordenadas do mundo e emite `WINDOWS_UPDATED`; a cena cria ou move um corpo físico estático no mesmo lugar.
- **Gráficos procedurais.** As texturas de todas as eras e os sprites dos artefatos são gerados em código (`frontend/src/game/pipelines/`). As únicas imagens em arquivo são as capturas da Galeria das Eras (`frontend/src/assets/gallery/`).
- **Som sintetizado.** Cada era tem seu timbre, gerado com Web Audio (`SoundSynthesizer.ts`).

### Estrutura

```
frontend/      o jogo (Vite + React + Phaser)
  src/
    core/       contrato (types), EventBus, EraManager, HistoricalCodex (textos do museu),
                References (fontes), conquistas, som, entrada (teclado/controle/toque)
    game/       Phaser: cena, jogador, layout da fase, renderização por era
    components/ React: HUDs por era, janelas do SO, linha do tempo, telas, museu, Galeria das Eras
    assets/     capturas da fase usadas na Galeria das Eras
backend/       API — repositório separado, não versionado aqui
docs/          conceito, conquistas e colecionáveis
```

O layout da fase inteira (plataformas, perigos, lasers, artefatos, checkpoints, placas e dicas do tutorial) está em `frontend/src/game/level/LevelLayout.ts`.

---

## Como rodar

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173 (também exposto na rede local para testar no celular)
npm run build      # typecheck + build de produção em dist/
```

Na raiz também funcionam `npm run dev`, `npm run build` e `npm run typecheck`: são atalhos que rodam dentro de `frontend/`.

O backend fica num repositório próprio. Para tê-lo ao lado do jogo:

```bash
git clone https://github.com/hatusgts/backend_pi_2026_2 backend
```

A pasta `backend/` está no `.gitignore`: commits e pulls dela são feitos dentro dela, no repositório do backend.

### Modo de teste

Em `npm run dev` ou com `?teste` na URL:

- **F2** (ou o botão **[F2] TESTE · FASES** no canto superior esquerdo, no celular) abre um painel para pular direto a qualquer obstáculo, com as eras anteriores já liberadas.
- No celular, o console **Eruda** mostra erros na própria tela (só no modo de desenvolvimento).

**Stack:** Phaser 3 · React 18 · TypeScript · Vite · Tailwind CSS · Framer Motion · Lucide.
