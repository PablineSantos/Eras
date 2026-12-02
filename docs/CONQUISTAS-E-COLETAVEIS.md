# Conquistas e colecionáveis

Lista de tudo o que o jogador pode conquistar e coletar em *Eras: Crônicas da Interface*.
Fonte: `src/core/AchievementSystem.ts` (conquistas), `src/core/EraManager.ts` e `src/game/level/LevelLayout.ts` (artefatos e moedas), `src/core/HistoricalCodex.ts` (fichas do museu).

**Resumo:** 17 conquistas · 10 artefatos (4 brasileiros) · 34 moedas · 21 fichas do museu.

As conquistas ficam salvas no navegador entre uma partida e outra e podem ser vistas no museu (tecla `M` ou botão **Museu**), na aba **Conquistas**.

---

## Conquistas (17)

### Coleção

| Conquista | Como ganhar | Raridade |
|---|---|:---:|
| Hello, World! | Pegar o primeiro artefato | Comum |
| Curador do Silício | Pegar os 10 artefatos (incluindo os 4 marcos brasileiros) | Épica |
| Visita Guiada | Ler a primeira ficha do museu | Comum |
| RTFM: Leu o Manual Inteiro | Ler as 21 fichas do museu (artefatos e eras) | Rara |

### Desafio

| Conquista | Como ganhar | Raridade |
|---|---|:---:|
| Uptime 99.9% | Atravessar um setor inteiro sem morrer | Rara |
| Kernel Panic Zero | Terminar o jogo sem morrer nenhuma vez | Épica |
| Ctrl+Alt+Del | Morrer 10 vezes numa mesma partida | Comum |

### Domínio

| Conquista | Como ganhar | Raridade |
|---|---|:---:|
| Overclock Extremo | Terminar o jogo em menos de 8 minutos | Épica |
| Migração de Sistema em Produção | Passar por 4 eras diferentes durante um único pulo | Rara |
| Incompatibilidade Retroativa | Pegar um artefato estando numa era mais antiga que a invenção dele | Rara |

### História (uma por mecânica de era)

| Conquista | Como ganhar | Raridade |
|---|---|:---:|
| Física de Osciloscópio (1958) | Fazer um salto longo na parábola fixa de 1958 | Comum |
| Isto É Só um Comentário // (1977) | Atravessar uma parede de comentário `//` em 1977 | Comum |
| Subindo nas Janelas de Palo Alto (1984) | Ficar em pé sobre a janela da interface gráfica de 1984 | Comum |
| Reflexo Anti-Pop-up (1995) | Fechar o pop-up de 1995 em menos de 0,8 segundo | Rara |
| Escolhido da Matrix (1999) | Atravessar os lasers usando o Bullet Time | Rara |
| Onde Foi Parar o Relevo? (2005 → 2013) | Trocar para 2013 e passar através do botão brilhante da Web 2.0 | Rara |
| Caminhando no Vidro Espacial (2026) | Atravessar o abismo dos painéis de vidro de 2026 sem cair | Comum |

Cada conquista de história mostra, ao ser desbloqueada, a referência real por trás da mecânica.

---

## Colecionáveis

### Artefatos (10)

Regra: na era em que está, o jogador pega uma invenção daquele período, e ela abre a era seguinte. Cada artefato fica logo antes do obstáculo da era que libera. Ao pegar, um cartão conta a história dele, e a ficha completa fica no museu. 🇧🇷 = marco da computação brasileira.

| Pega em | Artefato | Ano | Libera |
|:---:|---|:---:|:---:|
| 1890 | Válvula Termiônica | 1946 | 1958 |
| 1958 | 🇧🇷 Patinho Feio — primeiro computador feito no Brasil (Poli-USP) | 1972 | 1977 |
| 1977 | Disquete 5¼" | 1976 | 1984 |
| 1984 | Mouse de Bola | 1984 | 1986 |
| 1986 | Cartucho do Master System (Tectoy) | 1989 | 1991 |
| 1991 | 🇧🇷 Linguagem Lua (PUC-Rio) | 1993 | 1995 |
| 1995 | 🇧🇷 Urna Eletrônica (TSE) | 1996 | 1999 |
| 1999 | GPU | 1999 | 2005 |
| 2005 | Smartphone Touch | 2007 | 2013 |
| 2013 | 🇧🇷 Pix (Banco Central) | 2020 | 2026 |

### Moedas (34)

Espalhadas pelos cinco setores da fase; o total coletado aparece no HUD e na tela de vitória.

### Fichas do museu (21)

Uma por artefato (10) e uma por era (11: 1890, 1958, 1977, 1984, 1986, 1991, 1995, 1999, 2005, 2013 e 2026). Cada ficha é liberada quando o item ou a era é descoberto jogando, e traz o que foi, curiosidades, como virou mecânica no jogo e as fontes. Ler todas dá a conquista **RTFM: Leu o Manual Inteiro**.

---

## Nota final

Na tela de vitória, a nota depende dos artefatos coletados e das mortes:

| Nota | Condição | Título |
|:---:|---|---|
| **S** | Todos os artefatos e até 3 mortes | Lenda da Interface |
| **A** | Todos os artefatos e até 10 mortes | Arqueólogo Digital |
| **B** | Pelo menos 4 artefatos | Viajante do Tempo |
| **C** | Menos que isso | Turista Temporal |
