# Modo Coop — "O Elo Partido": FASES (v1)

Documento do `coop-level-designer` (dezembro de 2026). Os dados estão em `src/game/coopLevels.ts`
(`COOP_LEVELS`, `COOP_LEVEL_META`, `COOP_BOSS`, `COOP_BOSS_ARENA`), no mesmo formato `LevelDef` de `level.ts`,
com ids `coop_1`, `coop_2`, `coop_3`, `coop_boss`. O arquivo ainda não é importado por ninguém.
Segue `GDD-COOP.md` (pilares C1–C5) e `MECANICAS.md` (números). As falas estão em `src/data/coop.ts` (`COOP_BEATS`,
cenários 0–3), e cada fase põe o lugar certo embaixo de cada fala.

## 0. Régua e regras de desenho

Alturas em tiles (`h`) acima do chão base (`FLOOR_Y = 472`, `TILE = 64`):

| Altura que falta | Quem chega | Uso nas fases |
|---|---|---|
| ≤ 2 (≤ 128 px) | qualquer um | caminho normal, para o jogador mais fraco |
| 3 (192 px) | só quem é bom no pulo duplo (~199 px) | quase não uso |
| **4 (256 px)** | **só com degrau** (~287 px a partir do chão do parceiro) | presentes, paredões de degrau |
| **5 (320 px)** | nem degrau: só aranha, escada ou mola | paredões de passe, portões |

- Portão de altura 5 não se pula nem com degrau. Vão de 5 tiles não se pula (o pulo duplo cobre ~3,7 tiles).
- Passe por cima de parede alta **não funciona** (o arco do `aimPass` sobe pouco em distância curta e bate na
  parede). Por isso todo passe obrigatório é **de cima para baixo** ou **em linha sobre a água**, nunca por cima de
  portão ou paredão.
- Todo passe obrigatório tem uma **bacia**: se o passe errar, o item cai no chão do lado de quem ia receber.
- **Fonte de forma contra trava** (`formSources`): se a forma sumir do jogo (ninguém nela, nenhum item dela no chão,
  nenhum passe no ar), o item reaparece no ponto marcado depois de 180 f. Nunca aparece no começo: não dispensa o
  passe, só impede a trava.
- Fases 1–3 são quebra-cabeças (`puzzle`): terminam na porta com a chave; os três presentes ficam em lugares que
  **só a dupla alcança** (degrau). O chefe é luta, sem porta.
- Cada fase termina (ketsu) ou tem no meio uma **porta da dupla**: portão alto com placa dos dois lados. Um sozinho
  não passa nunca (a placa só segura enquanto alguém pisa), o que garante "robô sozinho não conclui" (C1).

### Alternativa mais lenta (C4) — como está em todo ponto de dupla

| Ponto | Caminho rápido | Alternativa mais lenta (sempre presente) |
|---|---|---|
| Degrau obrigatório | degrau na cabeça do parceiro | **escada + galhos** no fundo do cenário (+10–18 s), que os dois podem usar |
| Quem ficou embaixo | alavanca lá em cima acende a escada azul | a mesma escada lenta |
| Segurar placa | placa perto do portão, com perigo (aranha pendurada, casulo, maré) | **placa segura** do mesmo portão, longe do perigo (+3–12 s) |
| Passe obrigatório | passe no ar | bacia (o item cai do lado certo) + fonte de forma (+3–15 s) |
| Reanimar | segurar ATACAR perto do balão | o balão anda até o parceiro; se estourar, volta ao lado dele (regra 5) |
| Chefe | um prende a atenção, o outro bate nas costas | sem forma e sem aparar também fecha; sozinho, ~4× mais lento |

A alternativa reduz a **habilidade** exigida, não a presença do outro: quem é fraco sempre tem algo que só precisa
de "ficar parado num lugar seguro" ou "subir uma escada".

### Linha de saída

`exitLine` (em `COOP_LEVEL_META[id].points`): a borda de saída do cenário só conta para a câmera da dupla quando
**os dois** já passaram daquele tile. Assim o puxão de 4 s (MECANICAS §5) não pula o ponto de dupla; quem ficou para
trás tem a alternativa lenta.

## 1. Campanha em kishōtenketsu

| Tempo | Fase | Papel |
|---|---|---|
| Ki | `coop_1` A Toca da Fronteira | apresenta passe, degrau, reanimar, porta da dupla |
| Shō | `coop_2` O Vau da Maré | desenvolve: segurar o portão, caixote na maré, passe sobre a água |
| Ten | `coop_3` A Mata das Teias | torce: passe em série sob pressão; quem vai na frente tem de **voltar** |
| Ketsu | `coop_boss` O Troll do Vau | conclui: tudo vira papel de dupla contra um chefe que diz "só passa um" |

Dentro de cada fase, o mesmo padrão: ki (cenário 0, seguro) → shō (1–2) → ten (3, ou 2 na mata) → ketsu (4).

## 2. `coop_1` — A Toca da Fronteira

`tiles_mine`, tema caverna, 5 cenários. Ensina: **passe de forma, degrau, reanimar**. Tempo de referência 120 s
(dupla forte), teto 240 s (forte+fraca).

| Cen. | Tempo | O que tem | Ponto de dupla | Alternativa lenta | Fala (COOP_BEATS) |
|---|---|---|---|---|---|
| 0 | Ki | Chão inteiro, degrauzinho h2, cobra. Casa de goblin à esquerda, de gnomo à direita. Placa "andem juntos". | — (presente 1 no galho h4: só com degrau, opcional) | — | briga pelo elo |
| 1 | Shō | Paredão h5 (tiles 9–12, 4 de largura no alto). Aranha saltadora no tile 5. | **Passe obrigatório**: quem vira aranha sobe e, do alto, passa para baixo; o outro sobe. | Vale da esquerda é a bacia; teia reaparece no tile 4 se a aranha sumir. | "e se eu jogar isso pra tu?" |
| 2 | Shō | Paredão h4 a partir do tile 8. Alavanca no alto (tile 15). Escada azul fantasma nos tiles 5–7. | **Degrau**: um sobe no outro, golpeia a alavanca, a escada azul acende para quem ficou. | Escada no tile 1 até galhos h4 e dois pulos curtos até o paredão (+10–15 s). | "Sobe na minha cabeça. Uma vez." |
| 3 | Ten | Poço: pilares h1, vãos de 2 tiles, duas aranhas penduradas, aranha de teia no fim. | **Reanimar**: cair é quase certo; o balão ensina que errar não expulsa. Presente 2 no galho h5 sobre o vão do meio (degrau em cima de pilar). | Vãos curtos; balão anda até o parceiro. | "Goblin não volta pra buscar ninguém." |
| 4 | Ketsu | Porta da dupla: portão h5 no tile 12; placas nos tiles 10 (sob aranha pendurada), 3 (segura) e 14 (do outro lado). Chave 16, porta 18. Presente 3 no galho h4. | **Botão duplo** | Placa segura no tile 3 (+3–6 s). | — |

## 3. `coop_2` — O Vau da Maré

`tiles_sand`, tema praia, maré automática (`high 80`, `hold 4500`, `move 2200`: a água cobre o chão h0 e deixa o h1
seco). 5 cenários. Ensina: **um segura o portão; caixotes; passe sobre a água**. Torce: **a maré cobre a placa**.
Referência 150 s, teto 300 s.

| Cen. | Tempo | O que tem | Ponto de dupla | Alternativa lenta | Fala |
|---|---|---|---|---|---|
| 0 | Ki | Tudo em h1 (a maré não chega). Portão h5 no tile 11; placas 9, 3 e 13. Presente 1 no galho h5 depois do portão (degrau). | **Botão duplo** (ensino, sem perigo) | Placa no tile 3 (+3–5 s) | "Um segura o portão, o outro passa." |
| 1 | Shō | Margem h1 (0–5), água 6–13 com caixotes nos tiles 8 e 11, paredão h5 (14–19), alavanca no tile 17. Escada azul fantasma sobre a água (tiles 12–13). | **Degrau no caixote**: só na maré alta o caixote sobe o bastante para o degrau alcançar o h5; a escada azul também só serve na maré alta. | Escada no tile 1 até as tábuas h5 e quatro pulos curtos, sem esperar maré (+12–18 s). | "eu subo, tu sobe em mim" |
| 2 | Shō | Margens h1 (0–3 e 16–19), água no meio, caixotes nos tiles 5 e 12 (vão de 5 tiles entre eles). Lagarto da maré no tile 2. Presente 2 no galho h5 sobre o caixote 12 (degrau na maré alta). | **Passe obrigatório**: o lagarto nada até o caixote 12 e passa o leque para quem está no caixote 5 (7 tiles, dentro do alcance de 480 px); o outro nada. | O leque que cai na água boia 5 s; se sumir, reaparece no tile 1 (quem está no caixote 5 volta com 1 pulo). | "Me passa a forma, eu estou do lado de lá!" |
| 3 | Ten | Fundo h0 (tiles 4–11) entre margens h1. Portão h5 no tile 14; placa rápida no fundo (tile 10), seca no tile 1, do outro lado no 16. | **Segurar sob a maré**: a placa rápida só segura na maré baixa — ou de lagarto, que fica na água (a forma do cenário 2 serve de novo). | Placa seca no tile 1; quem segurou atravessa o fundo na maré baixa (+6–12 s). | os dois reis querem o elo |
| 4 | Ketsu | Margem calma, chave 15, porta 18, presente 3 no galho h5. | — | — | — |

Nota para o roteirista (só leitura minha, não mudo o arquivo): o caixote do jogo **boia** (sobe e desce com a maré),
não é empurrado; a fala "Tu empurra o caixote" pode virar "Tu espera o caixote subir".

## 4. `coop_3` — A Mata das Teias

`tiles_forest`, tema caverna, tábuas de teia (`web_plank`) e casulos (`cocoon`). 5 cenários. Ensina: **passe sob
pressão** (a aranha troca de lado três vezes). Torce: **quem vai na frente precisa voltar** (paga "goblin volta").
Referência 160 s, teto 320 s.

| Cen. | Tempo | O que tem | Ponto de dupla | Alternativa lenta | Fala |
|---|---|---|---|---|---|
| 0 | Ki | Orla: aranha no tile 9, uma pendurada, presente 1 no galho h4 (degrau). | — | — | "O elo esfriou aqui." |
| 1 | Shō | **Três paredões h5** (tiles 4–5, 9–10, 14–15) com vales de 3 tiles e aranhas penduradas nos vales 7 e 12. | **Passe em série**: em cada paredão quem é aranha sobe e passa para baixo; a forma vai A→B, B→A, A→B. As penduradas apressam quem espera. | Cada vale é a bacia; teia reaparece no vale onde a dupla está (tiles 1, 7, 12). | "Passou, voltou, passou. Três vezes." |
| 2 | Ten | **O casulo**: chão h0 até o tile 12 e paredão h4 no 13. Alavanca num galho atrás (tile 9, h4), escada azul fantasma nos tiles 10–12, casulos balançando nos tiles 6 e 10. | **Abre para o outro**: degrau no paredão; quem subiu **volta** pelos galhos até a alavanca e acende a escada de quem ficou. Se a aranha chegou até aqui, subir e passar para baixo também resolve (C2). | Escada no tile 1 + galhos h4, que levam à alavanca (+12–18 s). | "Fiquei presa no casulo!" / "goblin volta" |
| 3 | respiro | **A colina**: pontes de teia que afundam logo depois de pisadas (não parem os dois juntos), presente 2 no galho h5 (degrau em cima de tábua que afunda). Visão de longe no tile 14 (`vision`). | — | — | figura roxa e caveira pequena |
| 4 | Ketsu | Porta da dupla: portão h5 no tile 12; placa rápida no 10 sob um casulo que balança, segura no 4, outra no 14. Presente 3 no galho h4. | **Botão duplo** | Placa no tile 4 (+3–6 s) | — |

A visão (cenário 3) não tem perigo de propósito: a dupla anda devagar pelas teias e olha para o horizonte.

## 5. `coop_boss` — O Troll do Vau (arena da v1)

`tiles_swamp`, pântano, 2 cenários. Não usa `boss` do `LevelDef` (o tipo só aceita os chefes da história); o
`coopboss.ts` lê `COOP_BOSS` (`troll_swamp`, cenário 1, tile 14, olhando para a esquerda; dupla nos tiles 3 e 5).

| Cen. | O que tem |
|---|---|
| 0 | A ponte caída: conversa da dupla, um gnoll caçador (dá a forma do osso, arremesso em arco), placa "o troll defende a frente". |
| 1 | **Arena** (`COOP_BOSS_ARENA`): chão inteiro (a investida atravessa tudo), galhos baixos h2 nas pontas (tiles 2–4 e 15–17, fáceis para qualquer um, bons para fugir da pancada e da pedra), galho alto h4 no meio (tiles 8–11, só com degrau: cair de cima do troll dá dano de qualquer lado). Osso no galho da direita (fonte reaparece se a forma sumir). |

Kishōtenketsu da luta (partes da barra, MECANICAS §6): **P1** ensina frente x costas (pancada frontal);
**P2** desenvolve e torce: a investida atravessa a arena e **troca os lados**, então quem estava nas costas vira a
frente e a forma do osso precisa mudar de mão (passe, C2); **P3** pressiona os dois (pedra sobre cada um); fim com a
fala do troll. O galho alto é a ferramenta de dupla da arena (degrau → queda em cima). Sem forma e sem aparar a luta
também fecha, só mais lenta (C4).

## 6. Pedidos para os donos de outros arquivos

Para o `coop-programador-jogo` / `coop-arquiteto` (não alterei nada fora dos meus arquivos):

1. **Placas pesam os dois**: `PuzzleSystem.updatePlates` hoje só olha `host.player()`. No coop, os dois jogadores
   vivos (e o balão não) precisam contar como peso. Idem molas e alavancas (qualquer um aciona).
2. **Porta e chave**: o coop precisa de PEGAR para a chave (perk `carry` emprestado em toda fase do coop, como
   `levelNeeds` já faz). A fase termina quando a chave abre a porta e os **dois** estão a ≤ 3 tiles dela.
3. **`formSources`** (anti-trava): criar o item 180 f depois que a forma sumiu do jogo; nunca no começo.
4. **`exitLine`**: a borda de saída só conta para `edgeReached` quando os dois já passaram do tile.
5. **Passe na água**: quem nada (lagarto) e passa a forma vira base dentro d'água e afunda. Sugestão: negar o passe
   (`denied`) enquanto quem passa está na água e a forma-base não nada. No vau a fase já pede para passar **de cima do
   caixote**, então a regra só evita um erro bobo.
6. **Início**: `COOP_LEVEL_META[id].starts` dá os tiles de Pico (P1) e Bolota (P2) no cenário 0 (o `storyStart` de
   `LevelDef` tem um só tile).
7. Os galhos h4/h5 dos presentes e os paredões de degrau supõem a altura da cabeça de Pico/Bolota ~64 px (degrau
   alcança ~287 px). Se o corpo for bem menor, o testador avisa e eu baixo os galhos de presente em meio tile.

## 7. Checagem rápida (para o testador e o revisor)

| Critério | `coop_1` | `coop_2` | `coop_3` | `coop_boss` |
|---|---|---|---|---|
| Passe obrigatório | paredão (cen. 1) | vau (cen. 2) | três paredões (cen. 1) | troca de lados (P2) |
| Ponto de dupla com alternativa lenta | degrau, porta | margem, caixote, comporta | casulo, porta | frente/costas |
| Sozinho não conclui | porta da dupla (cen. 4) | margem (0) e comporta (3) | porta da dupla (4) | ~4× mais lento (MECANICAS) |
| Presentes só da dupla | 3 (degrau) | 3 (degrau) | 3 (degrau) | — |
| Peças usadas | placas, portão, alavanca, blocos, escada, penduradas | maré, caixotes, placas, portões, alavanca, blocos, escada | tábuas de teia, casulos, alavanca, blocos, escada, placas, portão | arena + `troll_swamp` |
