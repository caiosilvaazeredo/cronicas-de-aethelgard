# Modo Coop — "O Elo Partido": FASES (v1)

Documento do `coop-level-designer` (dezembro de 2026). Os dados estão em `src/game/coopLevels.ts`
(`COOP_LEVELS`, `COOP_LEVEL_META`, `COOP_BOSS`, `COOP_BOSS_ARENA`), no mesmo formato `LevelDef` de `level.ts`,
com ids `coop_1`, `coop_2`, `coop_3`, `coop_4`, `coop_boss` (a `coop_4` entrou na v1.4, §4b). O arquivo ainda não é importado por ninguém.
Segue `GDD-COOP.md` (pilares C1–C5) e `MECANICAS.md` (números). As falas estão em `src/data/coop.ts` (`COOP_BEATS`,
cenários 0–3), e cada fase põe o lugar certo embaixo de cada fala.

## 0. Régua e regras de desenho

Alturas em tiles (`h`) acima do chão base (`FLOOR_Y = 472`, `TILE = 64`):

Revisada com as medidas do testador (`TESTES-v1.md`): corpo de Pico e Bolota = **50 px**; degrau + pulo duplo no
topo do arco = **256–262 px** (2º pulo cedo: 183–235); pulo duplo solo ~199 px. O coop **não tem picareta** (o
`programador-jogo` tira do kit): paredão e portão só se passam por degrau, passe ou alternativa lenta.

| Altura que falta | Quem chega | Uso nas fases |
|---|---|---|
| ≤ 2 (≤ 128 px) | qualquer um | caminho normal, para o jogador mais fraco |
| 3 (192 px) | só quem é bom no pulo duplo (~199 px) | quase não uso |
| **3,5 (224 px)** | **só com degrau**, folga 32–38 px (solo fica 25 px abaixo) | galhos de presente, paredões de degrau, galho alto do chefe |
| 4,75 sobre o caixote na maré alta (222 px) | só com degrau, folga 34–40 px | paredão e galho do vau (`coop_2` cen. 1 e 2) |
| **5 (320 px)** | nem degrau: só aranha, escada ou mola | paredões de passe, portões |

- **Presentes de degrau**: 1 tile acima do galho (h4,5 do chão da dupla). O presente é pego com
  `|pés − 40 − y| ≤ 60` (`puzzle.updateGifts`), ou seja, pés a 232 px bastam: degrau direto com folga ≥ 24 px, do
  galho com um pulinho; solo fica 33 px abaixo. (Antes, h4 pedia pés a 200 px: o pulo duplo solo quase pegava.)
- **Galho longe da porta**: nenhum galho fica a menos de 8 tiles de um portão da dupla. Com o galho a 4 tiles
  (como era em `coop_1`/`coop_3` cen. 4), quem chegasse nele pularia de lá para cima do portão.
- **Cambalhota/parada de mão** (`flip`, ×1,34): se continuar no kit do coop, um sozinho sobe ~288 px. Isso alcança
  galhos e paredões h3,5 (o presente deixa de ser "só da dupla" e o degrau vira opcional, mas há sempre a escada
  lenta), e **não** passa portão h5 (32 px abaixo, mesmo sobre o chão h1 do vau). Recomendo tirar `flip` do kit do
  coop junto com a picareta; o desenho não depende dela.

- Portão de altura 5 não se pula nem com degrau. **Vão que exige a dupla: ≥ 10 tiles** (v1.2, FOR3-03). Conta do
  passo de 60 Hz (`JUMP_V` 580, `GRAVITY` 1500, pulo duplo ×0,88 no melhor quadro, 100 ms de coyote, corpo 30 px):
  o centro anda **364 px** andando (240 px/s) e **582 px** com pique (Bolota 384 px/s; Pico 368 px/s: 558); para
  pousar, o vão pode ter até centro + 30 px. Andando, 6 tiles (384 px) já passam do limite; com pique, 10 tiles
  (640 px, folga 28). Descer 62 px (margem h1 → caixote na maré baixa) soma ~40 px: margem → caixote pede 11 tiles.
  Degrau + pique + pulo duplo sobre o vão: ~540 px. No coop o Pico **não tem arrancada** (FOR4-02, `noDash`): o
  pique com pulo duplo é o teto dos dois (§6.10, MECANICAS §7).
- Passe por cima de parede alta **não funciona** (o arco do `aimPass` sobe pouco em distância curta e bate na
  parede). Por isso todo passe obrigatório é **de cima para baixo** ou **em linha sobre a água**, nunca por cima de
  portão ou paredão.
- Todo passe obrigatório tem uma **bacia**: se o passe errar, o item cai no chão do lado de quem ia receber.
- **Fonte de forma contra trava** (`formSources`): se a forma sumir do jogo (ninguém nela, nenhum item dela no chão,
  nenhum passe no ar), o item reaparece no ponto marcado depois de 180 f. Nunca aparece no começo: não dispensa o
  passe, só impede a trava.
- Fases 1–4 são quebra-cabeças (`puzzle`): terminam na porta com a chave; os três presentes ficam em lugares que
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
| Ten (segunda volta) | `coop_4` A Fenda sem Lua | torce o passe com formas novas: asas sobre o abismo e luz no escuro |
| Ketsu | `coop_boss` O Troll do Vau | conclui: tudo vira papel de dupla contra um chefe que diz "só passa um" |

Dentro de cada fase, o mesmo padrão: ki (cenário 0, seguro) → shō (1–2) → ten (3, ou 2 na mata) → ketsu (4).

## 2. `coop_1` — A Toca da Fronteira

`tiles_mine`, tema caverna, 5 cenários. Ensina: **passe de forma, degrau, reanimar**. Tempo de referência 120 s
(dupla forte), teto 240 s (forte+fraca).

| Cen. | Tempo | O que tem | Ponto de dupla | Alternativa lenta | Fala (COOP_BEATS) |
|---|---|---|---|---|---|
| 0 | Ki | Chão inteiro, degrauzinho h2, cobra. Casa de goblin à esquerda, de gnomo à direita. Placa "andem juntos". | — (presente 1 sobre o galho h3,5: só com degrau, opcional) | — | briga pelo elo |
| 1 | Shō | Paredão h5 (tiles 9–12, 4 de largura no alto). Aranha saltadora no tile 5. | **Passe obrigatório**: quem vira aranha sobe e, do alto, passa para baixo; o outro sobe. | Vale da esquerda é a bacia; teia reaparece no tile 4 se a aranha sumir. | "e se eu jogar isso pra tu?" |
| 2 | Shō | Paredão h3,5 a partir do tile 8. Alavanca no alto (tile 15). Escada azul fantasma nos tiles 5–7 (topos h1–h3). Placa do degrau no alto do paredão (tile 11; v1.2, VIS-18: no tile 3 a escada e o balão a tapavam). | **Degrau**: um sobe no outro, golpeia a alavanca, a escada azul acende para quem ficou. | Escada no tile 1 até galhos h4 e dois pulos curtos (descendo) até o paredão (+10–15 s). | "Sobe na minha cabeça. Uma vez." |
| 3 | Ten | Poço: pilares h1, vãos de 2 tiles, duas aranhas penduradas, aranha de teia no fim. | **Reanimar**: cair é quase certo; o balão ensina que errar não expulsa. Presente 2 sobre o galho h4,5 no vão do meio (degrau em cima de pilar h1: 224 px). | Vãos curtos; balão anda até o parceiro. | "Goblin não volta pra buscar ninguém." |
| 4 | Ketsu | Porta da dupla: portão h5 no tile 12; placas nos tiles 10 (sob aranha pendurada), 3 (segura) e 14 (do outro lado). Chave 16, porta 18. Presente 3 sobre o galho h3,5 dos tiles 1–2 (longe do portão). | **Botão duplo** | Placa segura no tile 3 (+3–6 s). | — |

## 3. `coop_2` — O Vau da Maré

`tiles_sand`, tema praia, maré automática (`high 80`, `hold 4500`, `move 2200`: a água cobre o chão h0 e deixa o h1
seco). 5 cenários. Ensina: **um segura o portão; caixotes; passe sobre a água**. Torce: **a maré cobre a placa**.
Referência 150 s, teto 300 s.

| Cen. | Tempo | O que tem | Ponto de dupla | Alternativa lenta | Fala |
|---|---|---|---|---|---|
| 0 | Ki | Tudo em h1 (a maré não chega). Portão h5 no tile 11; placas 9, 3 e 13. Presente 1 sobre o galho h4,5 depois do portão (degrau: 224 px acima do h1). | **Botão duplo** (ensino, sem perigo) | Placa no tile 3 (+3–5 s) | "Um segura o portão, o outro passa." |
| 1 | Shō | Margem h1 (0–5), água 6–13 com caixotes nos tiles 8 e 11, paredão h4,75 (14–19), alavanca no tile 17. Escada azul fantasma sobre a água (tiles 12–13). | **Degrau no caixote**: o caixote boia com o topo a 30 px sob a água (82 px do chão na maré alta, 2 px na baixa); só na maré alta o degrau alcança o paredão (222 px, folga 34–40); na baixa faltam 302 px. A escada azul também só serve na maré alta. | Escada no tile 1 até as tábuas h5 e quatro pulos curtos, sem esperar maré (+12–18 s). | "eu subo, tu sobe em mim" |
| 2 | Shō | Margens h1 (0–4 e 19, que segue no cenário 3), água no meio, caixotes nos tiles 5 e 17, cada um encostado numa margem (vão de **10 tiles** entre eles: nem o pique pula). Lagarto da maré no tile 2, a 160 px da borda. Presente 2 sobre o galho h4,75 do caixote 17 (degrau na maré alta; presente em h5,75 pega-se com folga 26; do h1 da margem, degrau com folga 16–22). | **Passe obrigatório**: o lagarto nada até o caixote 17 e passa o leque para quem está no caixote 5 (768 px de centro a centro: `T = 54`, o arco sobe ~130 px e não toca o galho); o outro nada. | O leque que cai na água boia 5 s; se sumir, reaparece no tile 1 (o caixote 5 encosta na margem: é só subir). | "Me passa a forma, eu estou do lado de lá!" |
| 3 | Ten | Fundo h0 (tiles 4–11) entre margens h1. Portão h5 no tile 14; placa rápida no fundo (tile 10), seca no tile 1, do outro lado no 16. | **Segurar sob a maré**: a placa rápida só segura na maré baixa — ou de lagarto, que fica na água (a forma do cenário 2 serve de novo). | Placa seca no tile 1; quem segurou atravessa o fundo na maré baixa (+6–12 s). | os dois reis querem o elo |
| 4 | Ketsu | Margem calma, chave 15, porta 18, presente 3 sobre o galho h4,5 (224 px acima do h1). | — | — | — |

**v1.2 (B2 e FOR3-03), cenário 2, antes → depois**: margem esquerda `[0, 4, 1]` → `[0, 5, 1]`; margem direita
`[16, 4, 1]` → `[19, 1, 1]`; 2º caixote tile 12 → 17 (o 1º fica no 5); galho e presente 2 tile 12 → 17; `exitLine`
16 → 19; cabana 18 → 19. Lagarto continua no tile 2, mas a água começa 2 tiles depois (era a 96 px da borda, agora
160 px, e caindo da margem na maré baixa ele para no caixote 5, que encosta nela). A saída do 2º caixote era 144 px
de vão + 69 px de subida (falhou 3 de 5); agora não tem vão: é subir 62 px na maré baixa (o pulo sobe 107) ou
descer 18 na alta. Vão entre os caixotes 5 → 10 tiles (320 → 640 px), pelo §0.

Nota para o roteirista (só leitura minha, não mudo o arquivo): o caixote do jogo **boia** (sobe e desce com a maré),
não é empurrado; a fala "Tu empurra o caixote" pode virar "Tu espera o caixote subir".

**v1.2, placas de texto (N23, VIS-19)**: a do cenário 2 mandava parar "no caixote do meio", que não existe mais;
agora diz que ninguém pula o vão e que o lagarto nada ao caixote de lá e passa a forma. As dos cenários 0 e 3 ligam a
placa de pressão ao portão ("a placa do chão abre o portão"; "a seca fica aqui, longe do portão"); a arte some na
areia e o destaque da laje fica para a estética. As placas de pressão não mudaram de tile: as rápidas já ficam a 2–3 tiles do portão e os
robôs de `scripts/coop/` pisam nesses tiles.

## 4. `coop_3` — A Mata das Teias

> **v1.3:** cen. 3 sem aranha, com mirante fixo no tile 12 (h2); cen. 4 com a CHAVE no galho do tile 7 (h3,5), que pede o
> degrau. Vale o que está em `coopLevels.ts`.

`tiles_forest`, tema caverna, tábuas de teia (`web_plank`) e casulos (`cocoon`). 5 cenários. Ensina: **passe sob
pressão** (a aranha troca de lado três vezes). Torce: **quem vai na frente precisa voltar** (paga "goblin volta").
Referência 160 s, teto 320 s.

| Cen. | Tempo | O que tem | Ponto de dupla | Alternativa lenta | Fala |
|---|---|---|---|---|---|
| 0 | Ki | Orla: aranha no tile 9, uma pendurada, presente 1 sobre o galho h3,5 (degrau). | — | — | "O elo esfriou aqui." |
| 1 | Shō | **Três paredões h5** (tiles 4–5, 9–10, 14–15) com vales de 3 tiles e aranhas penduradas nos vales 7 e 12. | **Passe em série**: em cada paredão quem é aranha sobe e passa para baixo; a forma vai A→B, B→A, A→B. As penduradas apressam quem espera. | Cada vale é a bacia; teia reaparece no vale onde a dupla está (tiles 1, 7, 12). | "Passou, voltou, passou. Três vezes." |
| 2 | Ten | **O casulo**: chão h0 até o tile 12 e paredão h3,5 no 13. Alavanca num galho atrás (tile 9, h4), escada azul fantasma nos tiles 10–12, casulos balançando nos tiles 6 e 10. | **Abre para o outro**: degrau no paredão; quem subiu **volta** pelos galhos até a alavanca e acende a escada de quem ficou. Se a aranha chegou até aqui, subir e passar para baixo também resolve (C2). | Escada no tile 1 + galhos h4, que levam à alavanca (+12–18 s). | "Fiquei presa no casulo!" / "goblin volta" |
| 3 | respiro | **A colina**: pontes de teia que afundam logo depois de pisadas (não parem os dois juntos), presente 2 sobre o galho h4,5 (degrau em cima de tábua h1 que afunda: pisar e subir logo). Visão de longe no tile 14 (`vision`). | — | — | figura roxa e caveira pequena, bem pequenas, "do outro lado da ilha" (a oeste; ver HISTORIA §6) |
| 4 | Ketsu | Porta da dupla: portão h5 no tile 12; placa rápida no 10 sob um casulo que balança, segura no 4, outra no 14. Presente 3 sobre o galho h3,5 dos tiles 2–3 (longe do portão). | **Botão duplo** | Placa no tile 4 (+3–6 s) | — |

A visão (cenário 3) não tem perigo de propósito: a dupla anda devagar pelas teias e olha para o horizonte.

## 4b. `coop_4` — A Fenda sem Lua (v1.4, FOR5-10)

`tiles_mine`, tema caverna. Uma fenda com restos de mina velha de goblin entre a Mata das Teias e o Vau Fundo. Ensina: **asas
sobre o abismo** (quem voa pousa e devolve a forma) e **tocha no escuro** (a luz troca de mão). Torce: a grade separa a
dupla, mas a luz passa. Paga a "tocha só minha" do Pico (`coop_2` e capítulo da `coop_3`). Referência 160 s, teto 320 s.

Liberação: `coop_3` libera a `coop_4` **e** o troll (quem já tinha o troll aberto não o perde); PRÓXIMA FASE segue a
ordem dos ids (`coop_3` → `coop_4` → `coop_boss`). Saves antigos valem sem mudança.

| Cen. | Tempo | O que tem | Ponto de dupla | Alternativa lenta |
|---|---|---|---|---|
| 0 | Ki | Morcego no tile 10, vão de 4 tiles que também se pula. Presente 1 sobre o galho h3,5. | — | — |
| 1 | Shō | **Abismo de 10 tiles** (5–14). Morcego no tile 4. Presente 2 no ar (tile 10, h4,5), só para quem voa. | **Passe obrigatório**: um voa, pousa e joga as asas de volta. Passar no ar derruba quem passa: a placa e a fala avisam antes. | Alavanca do lado de lá (tile 18) acende três pedras azuis (7, 10 e 13; vãos de 2 tiles). Asas perdidas voltam no tile 2. |
| 2 | Shō | Começa o **escuro**. Goblin da tocha no tile 9 (a mais de 520 px da divisa: mais perto, ele ia atrás de quem ainda estava no cenário 1). Vãos em 11–12 e 15–16. Presente 3 sobre o galho h3,5 do tile 13. | **Luz**: quem tem a tocha ilumina 300 px, o outro atravessa e recebe a tocha. | Cada um vê 140 px em volta; tochas de parede (6, 13, 18) acendem ao encostar. |
| 3 | Ten | Portão h5 no tile 10; placas 8 (rápida), 3 (lenta) e 16 (do outro lado, depois do vão 13–14). Aranha saltadora no 18. | **Segura a porta + luz**: quem segura a placa joga a tocha pela grade. | Placa do tile 3 e tochas de parede (1, 12, 17), sem passe. |
| 4 | Ketsu | Tocha e asas no chão (2 e 3). Chave num pilar no meio do abismo (tile 8). Outro lado em **h3,5** (12–19), portão h5 no 15, placas 13 e 16, porta 18. | **Os dois passes**: a tocha mostra a chave, as asas a levam ao alto e voltam. Depois, **porta da dupla**. | Tocha de parede no tile 4; asas perdidas voltam nos tiles 3 e 14. |

- O passe da luz (cen. 2 e 3) **não é obrigatório pela regra**: o escuro só esconde, e quem for devagar passa sem ele. O
  passe obrigatório da fase é o das asas.
- O escuro usa o `haunt` das cavernas da história só com `dark`, `darkFrom: 2`, `torches` e `candles`: é desenho, não
  entra na regra nem no resumo do online. Não usar `doors`, `levers`, `ghostFloors` nem `crumbles` no coop.
- Há **uma só alavanca** na fase: a cor dos blocos é da fase inteira, e uma segunda desfaria a primeira.
- O morcego perde a forma no portão fechado em qualquer altura (`gateDrop`), senão um sozinho passaria a porta.

Medidas (`scripts/coop/volta6-fase4.cjs`, física real, dois robôs, uma volta de cada):

| Medida | Resultado |
|---|---|
| Fase completa, Pico voa primeiro / Bolota voa primeiro | 53 s / 54 s de jogo, 4 passes, nenhuma queda |
| Alternativa lenta (cen. 1–3 sem nenhum passe) | 46 s, 1 passe (o das asas no cen. 4) |
| Pique + pulo duplo sobre o abismo de 640 px | 460 px (Pico), 483 px (Bolota): não passa |
| Do pilar ao alto (224 px), sozinho | sobe 190 px: não passa. Com h3 (192 px) o pique passava raspando |
| Morcego sozinho por cima do portão do fim | perde a forma e não passa |
| Presentes 1, 2 e 3 | os três se pegam voando de morcego |

## 5. `coop_boss` — O Troll do Vau (arena da v1)

`tiles_swamp`, pântano, 2 cenários. Não usa `boss` do `LevelDef` (o tipo só aceita os chefes da história); o
`coopboss.ts` lê `COOP_BOSS` (`troll_swamp`, cenário 1, tile 14, olhando para a esquerda; dupla nos tiles 3 e 5).

| Cen. | O que tem |
|---|---|
| 0 | A ponte caída: conversa da dupla, um gnoll caçador (dá a forma do osso, arremesso em arco), placa "o troll defende a frente". |
| 1 | **Arena** (`COOP_BOSS_ARENA`): chão inteiro (a investida atravessa tudo), galhos baixos h2 nas pontas (tiles 2–4 e 15–17, fáceis para qualquer um, bons para fugir da pancada e da pedra), galho alto h3,5 no meio (tiles 8–11, só com degrau: cair de cima do troll dá dano de qualquer lado). Osso no galho da direita (fonte reaparece se a forma sumir). |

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
7. ~~Altura da cabeça ~64 px~~: o corpo tem 50 px e o degrau sobe 256–262 px. Feito: galhos de presente e
   paredões de degrau baixaram para h3,5 (vau: h4,75 sobre o caixote na maré alta), presentes 1 tile acima do
   galho (§0). Se o degrau ganhar a janela maior de S2-2, as alturas continuam valendo.
8. **Aranha escala o portão da dupla** (pedido novo, S1-3 sem picareta): `updateClimb` gruda em qualquer parede
   bloqueada, e o portão é um corpo sólido. Quem chega à porta de aranha (`coop_1` cen. 4: forma do cen. 1 ou das
   penduradas/aranha de teia do cen. 3; `coop_3` cen. 4: aranha a fase inteira) sobe o portão **sozinho** e quebra
   o "sozinho não conclui" (C1). Não dá para resolver com dados (não há teto; a escalada não tem limite).
   Sugestão: portões de `puzzle.gates` não contam como parede para a escalada (`wallProbe`/`blocked` ignoram o
   corpo do portão), ou a forma cai ao encostar no portão fechado. Dono: **programador-jogo**.
9. **Degrau aéreo + parada de mão**: com `flip` no kit, quem cai da parada de mão (~288 px) na cabeça do parceiro
   no alto do pulo dele (cabeça a ~251 px) ganha o degrau aéreo e passa de 400 px: sobe paredão de passe h5 sem a
   aranha (o testador viu a Bolota subir assim). Precisa dos dois e quem ficou embaixo ainda depende do passe, então
   não quebra C1; mas é mais um motivo para tirar `flip` do coop (ou negar o degrau aéreo a quem veio de truque).
10. **Pique e arrancada no vau** (FOR3-03): o vão do `coop_2` cen. 2 subiu para 10 tiles e o pique com pulo duplo
    não passa mais (582 px de centro contra 610). A **arrancada do Pico** (goblin, `dash`: 900 px/s por 200 ms sem
    gravidade, e zera a queda) leva o pulo a 793 px com uma e 955 px com duas: nenhum vão de um cenário de 20
    tiles segura isso. Sugestão: no coop, Pico sem `dash` (cópia do `goblin` com `dash: false` no `spawnPlayer`),
    como o FOR3-03 (a) e o FOR3-08 pedem. Dono: **coop-mecanicas / programador-jogo**. **Feito** (FOR4-02): no coop os
    dois nascem sem a arrancada (`noDash`), e o vau de 10 tiles pede o passe para todos.
11. **Degrau só em metade dos pulos** (SEN3-01) é regra, não fase: o teste do degrau (`coop.ts`, janela
    `[cabeça − 6, cabeça + max(10, vy/60 + 4)]`) olha os pés só no quadro em que o coop amostra, e a amostra
    (`coopscene.ts`, 0–4 passos por quadro) corre num relógio diferente do da física. Com pés a 20–30 px por
    quadro, a faixa de ~16 px é pulada. Nenhuma altura de fase muda isso (os galhos h3,5 e h4,75 já têm folga de
    32–40 px **depois** do degrau acionar). Sugestão: teste varrido com os pés da amostra anterior
    (`feetPrev <= cabeça + 4 && feet >= cabeça − 6 && vy > 0`) e teste unitário de queda a 900 px/s com uma
    amostra pulada. Dono: **coop-mecanicas / programador-jogo**. **Feito** (SEN4-01): teste varrido com `feetPrev`
    (MECANICAS §4).

## 7. Checagem rápida (para o testador e o revisor)

| Critério | `coop_1` | `coop_2` | `coop_3` | `coop_boss` |
|---|---|---|---|---|
| Passe obrigatório | paredão (cen. 1) | vau (cen. 2) | três paredões (cen. 1) | troca de lados (P2) |
| Ponto de dupla com alternativa lenta | degrau, porta | margem, caixote, comporta | casulo, porta | frente/costas |
| Sozinho não conclui | porta da dupla (cen. 4) | margem (0) e comporta (3) | porta da dupla (4) | ~4× mais lento (MECANICAS) |
| Presentes só da dupla | 3 (degrau, galho h3,5) | 3 (degrau, galho h3,5 do h1 / h4,75 no caixote) | 3 (degrau, galho h3,5) | — |
| Peças usadas | placas, portão, alavanca, blocos, escada, penduradas | maré, caixotes, placas, portões, alavanca, blocos, escada | tábuas de teia, casulos, alavanca, blocos, escada, placas, portão | arena + `troll_swamp` |

## 8. Conferência sem picareta (revisão depois de `TESTES-v1.md`)

Réguas: degrau 256 px (pior medida), solo 199 px, parada de mão 288 px (só se `flip` ficar no kit).

| Trecho | Como a dupla passa | Alternativa lenta | Um sozinho |
|---|---|---|---|
| `coop_1` cen. 1, paredão h5 (320) | passe da aranha de cima para baixo | bacia + teia no tile 4 | não passa (degrau 256, parada 288) |
| `coop_1` cen. 2, paredão h3,5 (224) | degrau (folga 32) + alavanca | escada tile 1 + galhos h4 | só pela escada (ou parada de mão) |
| `coop_1` cen. 4, portão h5 | placa + placa | placa segura tile 3 | não passa (galho a 9 tiles); **exceto de aranha** (§6.8) |
| `coop_2` cen. 0, portão h5 sobre h1 | placa + placa | placa tile 3 | não passa (parada 288 < 320) |
| `coop_2` cen. 1, paredão h4,75 | degrau no caixote na maré alta (222, folga 34) + alavanca | escada tile 1 + tábuas h5 | só pela escada (do caixote faltam 23 px) |
| `coop_2` cen. 2, vau | passe do lagarto entre os caixotes | leque boia + fonte no tile 1 | não (vão de 10 tiles: pique + pulo duplo 582 < 610; no coop ninguém tem arrancada, §6.10) |
| `coop_2` cen. 3, portão h5 sobre h1 | placa do fundo (maré baixa/lagarto) + placa 16 | placa seca tile 1 | não passa (sem galho, sem aranha na fase) |
| `coop_3` cen. 1, três paredões h5 | passe em série | vales-bacia + teias | não passa |
| `coop_3` cen. 2, paredão h3,5 | degrau (folga 32) + volta à alavanca | escada tile 1 + galhos h4 | só pela escada |
| `coop_3` cen. 4, portão h5 | placa + placa | placa tile 4 | não passa (galho a 9 tiles); **exceto de aranha** (§6.8) |
| `coop_boss`, galho h3,5 | degrau → queda em cima do troll | galhos h2 nas pontas | — |
