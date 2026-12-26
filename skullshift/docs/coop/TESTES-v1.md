# Modo Coop "O Elo Partido" — TESTES da v1 (commit af02230)

Documento do `coop-testador` (dezembro de 2026). Jogo testado em http://localhost:5176 (cópia congelada do
commit af02230), Chromium headless (Playwright), 1280×720 e iPhone 13 (em pé 390×844 e deitado 844×390), locale
pt-BR. Dois jogadores dirigidos por script no teclado (P1 = WASD+F+E+R, P2 = setas+Enter+.+,). Nenhum arquivo do
jogo foi alterado.

- Scripts (novos, `scripts/coop/`): `lib.cjs` (navegador, estado, robôs), `e2e-coop.cjs` (joga uma fase),
  `mecanicas.cjs` (degrau, reanimar, câmera), `degrau3.cjs` (altura do degrau), `passe.cjs`, `trace.cjs` /
  `trace-nopick.cjs` (rastreio de eventos), `chefe-fim.cjs` (vitória do troll e volta), `telas.cjs` (menu, dupla,
  mapa, celular, história, versus). Uso: `NODE_PATH=<playwright> BASE=http://localhost:5176 node scripts/coop/e2e-coop.cjs coop_1`.
- Capturas e registros: `validacao/coop/v1/` (fora do git): `pc-*`, `cel-em-pe-*`, `cel-deitado-*`, `coop_N-cK-*`,
  `coop_boss-*`, `10-degrau-no-galho-h4.png`, `11-balao-reanimar.png`, `12/13-camera-*`, `14-passe-pego.png`,
  `historia-fase1.png`, `versus-partida.png`, `coop_N-log.txt`.
- Observação para o orquestrador: a cópia congelada não tinha `vendor/phaser-lite.js` (arquivo fora do git; o Vite
  não resolvia `phaser` e a página não abria). Copiei o arquivo do repositório para `frozen2/vendor/`, sem reiniciar
  o servidor.

## Contornos usados pelo testador (para conseguir testar o resto)

1. **Gnomo e troll sem textura** (bug S1-1): o script injeta `__testChars: ['gnome']` (e `'troll'` no chefe) nas
   definições `coop_*` de `LEVELS` antes de abrir a fase, para o preload baixar as folhas. Sem isso a Bolota nasce
   como balão e o troll é um quadrado verde.
2. **Ajudas anotadas** nos registros: teleporte quando os robôs travam (portões), forma de aranha dada por
   `transform` no teste de passe, e vida do troll baixada para 1 no teste de vitória (`chefe-fim.cjs`).

## Resumo

| Item | Resultado |
|---|---|
| Menu → COOP → abertura → dupla → mapa → capítulo → fase | OK no PC (teclado) e no celular (toque); `coop:intro` → `coop:team` → `coop:map` → `game`. 0 erros de página. |
| `coop_1` (5 cenários) | Vencida em 47 s (referência 120 s) **sem nenhum passe nem degrau obrigatório**; volta ao mapa e save `done:["coop_1"]`. |
| `coop_2` (5 cenários) | Não concluída: queda da dupla em série no cenário 2 (água) → fim de jogo → recomeça a fase (2×). |
| `coop_3` (5 cenários) | Vencida em 65 s (referência 160 s), sem passe; save marcado. |
| `coop_boss` | Robôs ingênuos tiram 28 → 9 de vida em ~30 s (Fácil), mas não fecham sozinhos; com ajuda (vida 1) vence, volta ao mapa e marca `coop_boss`. **O final (COOP_ENDING) não aparece.** |
| Passe de forma | OK: 3/3 pegos a 120, 300 e 460 px, forma vai e volta, quem lança volta à base. |
| Degrau | Funciona (vy −638), mas é difícil de acionar e alcança só 256–262 px (ver alturas). |
| Osso-balão / reanimar | Balão nasce e estoura certo (−1 vida, volta ao lado do parceiro), mas **reanimar de pé é impossível**. |
| Câmera da dupla | OK: um na borda → "Esperando…" + contagem → puxão em ~4 s (`pulls` 0/1); `exitLine` impede o puxão antes do ponto de dupla. |
| Placas / chave para os dois | OK: placa segura com P2 enquanto P1 passa e vice-versa; qualquer um pega a chave (PEGAR) e a porta fecha a fase. |
| Save | `skullshift.coop.v1` separado da história; `done`, `diff`, `best` gravados; mapa mostra os selos. |
| História (fase 1) e Versus | Sem mudança visível: história 1 jogador, `coop` indefinido, caixa de reserva ligada; versus 2 caveiras, caos ligado, `coop` indefinido. 0 erros. |

## Alturas do level designer (FASES.md §6.7)

- Corpo de Pico e de Bolota no jogo: **50 px de altura** (BODY_H, igual para todos), não ~64 px. A cabeça da base
  fica em pés − 50 = 422 no chão h0.
- Degrau medido (P2 parado no chão, P1 cai na cabeça e dá o 2º pulo): subida máxima **256–262 px** com o 2º pulo
  no topo do arco (380–420 ms depois do degrau); com o 2º pulo cedo, 183–235 px. O galho h4 (pés 216, 256 px)
  foi alcançado em **2 de 10** tentativas bem cronometradas, com 0–6 px de folga. O degrau em si acionou em ~1 de
  cada 3–7 tentativas (a base precisa estar a ≤ 26 px na horizontal ao cair).
- Conclusão: h4 = "só com degrau perfeito"; h5 em cima de pilar h1 (presente 2 de `coop_1`, presentes h5 de
  `coop_2`) fica no limite. Pedido ao level designer: baixar os galhos de presente em meio tile (h4 → 3,5) como ele
  mesmo ofereceu, ou o programador aumentar o degrau para compensar os 14 px.
- Mas, na prática de hoje, **paredões h4/h5 não exigem nada** (S1-3): o kit completo de habilidades dá a picareta,
  que deixa qualquer um escalar parede.

## Problemas

### S1 — impedem o modo de funcionar

**S1-1. Bolota (gnomo) e o Troll do Vau sem textura: a Bolota cai no vazio ao nascer e a cada volta.**
`gnome` e `troll` estão em `BEASTS` (lazytex: só são baixados se a fase os cita). O preload da `GameScene`
(`queueBeasts(this, charsIn(def))`) e o `prepareLazy(levelArt(def))` do `create` só veem a `LevelDef`; o coop não
cita o gnomo da dupla nem o `troll_swamp` do `COOP_BOSS`. Resultado: textura `__MISSING` 32×32, corpo 7 px dentro
do chão, a Bolota atravessa o chão no 1º quadro (vira balão "PICO: SEGURE F" logo no começo, ver
`06-coop1-inicio.png`), e cada volta depois de estourar repete a queda: num teste as vidas iam de 8 a 0 sem ninguém
jogar. No chefe, o troll é um quadrado verde (`coop_boss-fim.png` da 1ª rodada). Também aparece na tela da dupla
e no mapa (`pc-dupla.png`, `cel-em-pe-dupla.png`: quadrado verde no lugar da Bolota).
- Arquivo provável: `src/scenes/GameScene.ts` (`preload`, `create` → `levelArt`/`finishBeasts`) ou
  `src/game/coopslot.ts` (incluir `gnome`/`goblin` e o char do chefe nos ids da fase); `src/scenes/CoopScene.ts`
  (preload das folhas para o retrato e o mapa).
- Dono: **programador-jogo** (cena) e **programador-ui** (`CoopScene`).

**S1-2. Reanimar de pé é impossível: o balão sobe 96 px e o raio é 72 px.**
`stepBalloons` (`coop.ts`) mede a distância do **centro** do vivo (pés − 25) ao balão, que termina em
`baseY − BALLOON_UP` (96 px acima do centro de quem morreu; na água/queda, 144 px acima do chão). Com os dois no
mesmo chão, dy = 96 > R = 72 (Padrão), 80 (Fácil), 64 (Difícil). Medido: de pé segurando F por 2 s embaixo do
balão, `revive` máx = 0; pulando sem parar, máx 9–16 de 60 (cai 2/quadro fora do raio). Só dá certo nos ~2 s em
que o balão ainda está subindo, ou por sorte com degrau/plataforma. Na prática toda morte vira estouro (−1 vida):
"reanimados / mortes ≥ 60%" fica perto de 0 (chefe: 2 reanimados para 15 mortes; `coop_1`: 0).
O direcional do balão só mexe em x (não dá para descer o balão até o amigo).
- Arquivo provável: `src/game/coop.ts` (`stepBalloons`/`BALLOON_UP`/`BAL`: medir a partir dos pés ou do ponto da
  morte, subir menos, ou permitir mover o balão em y); a placa "segure ATACAR perto dele" fica mentindo.
- Dono: **programador-jogo** (com `coop-mecanicas` para o número).

**S1-3. O kit de habilidades do coop dá a picareta: qualquer um escala paredão; passe e degrau nunca são precisos.**
`setupCoop` faz `const kit = ABILITIES.map(...)` → `pickaxe` em `this.perks`; em `Fighter.update`
`if (d.climb || this.abilities.has('pickaxe')) this.updateClimb(...)`: goblin e gnomo grudam e sobem qualquer parede
como a aranha. Medido: `coop_1` cenários 1 (paredão h5, passe obrigatório) e 2 (h4, degrau) atravessados em
8,3–8,6 s pelos dois robôs, `passes 0`, `degraus 0`; portões h5 das portas da dupla também são escalados (o P1
passa sem placa); `coop_1` vencida em 47 s, `coop_3` em 65 s, ambas sem um passe. Os pilares C1 (sozinho não
conclui) e C2 (passe) caem. Sem a picareta (teste `trace-nopick.cjs`), P1 fica preso no paredão h5 e a câmera
espera, como desenhado (mas a Bolota ainda subiu, provavelmente com cambalhota `flip` + degrau aéreo: conferir).
- Arquivo provável: `src/scenes/GameScene.ts` (`setupCoop`: kit sem `pickaxe`, e rever `flip`/`hammer` contra as
  réguas de altura). Dono: **programador-jogo** (com o level designer para reconferir as réguas).

**S1-4. Checkpoint sobre o vão: queda da dupla em série até o fim de jogo.**
Quando os dois caem no poço (`coop_1` cenário 3) ou na água (`coop_2` cenário 2), a volta é no checkpoint, e o
checkpoint ficou **em cima do vão** (x ≈ 4217, tile 5,9 do cenário 3, onde não há chão). Rastreio
(`trace.cjs`): `respawn at checkpoint` → os dois caem de novo em ~1,5 s → `wipe` → … 8 vidas em ~17 s →
`gameOver` → a fase recomeça do cenário 0. Em `coop_2` o mesmo aconteceu sobre a água (volta com pés 524).
- Arquivo provável: `src/game/coopscene.ts` (`checkpointCandidate`, `lastGround`) e `GameScene.updateCheckpoint`
  (coop): o marco só pode ir para x com chão firme (`level.groundY(x) != null`), e a volta da queda da dupla
  deveria usar o último chão firme de cada um. Dono: **programador-jogo**.

### S2 — quebram uma parte do fluxo

**S2-1. Depois do troll, o final (COOP_ENDING) não aparece.** `GameScene.coopWin` sempre manda
`{ stage: 'map', justDone }`; a `CoopScene` só vai para `'ending'` quando `data.stage` vem vazio
(`data.stage ?? (justDone === 'coop_boss' ? 'ending' : …)`). Medido: vitória → `coop:map` direto
(`coop_boss-apos-vitoria.png`). Arquivos: `src/scenes/GameScene.ts` (`coopWin`) ou `src/scenes/CoopScene.ts`
(linha do `this.stage = …`). Dono: **programador-jogo** / **programador-ui** (combinar quem muda).

**S2-2. Degrau difícil de acionar.** Só ~1 em 3–7 pulos sobre a cabeça vira degrau: a janela é
`|dx| ≤ 26 px` e pés em `[cabeça − 6, cabeça + 10]`; andando, o jogador passa da cabeça. Sugestão: janela
horizontal maior (≈ 36 px) ou "imã" de poucos px quando cai perto. Arquivo: `src/game/coop.ts` (`canStep`/
`stepStep`). Dono: **programador-jogo**.

**S2-3. Fim de jogo no chefe recomeça no cenário 0 com a barra do troll já na tela** (sobre o gnoll do cenário 0,
`coop_boss-fim.png` da 2ª rodada). Arquivo: `src/game/coopboss.ts` / `src/ui/coophud.ts` (mostrar a barra só
quando o troll entra). Dono: **programador-jogo** / **programador-ui**.

### S3 — atrapalham, mas dá para jogar

**S3-1. Celular deitado: os botões de toque cobrem a fase e os personagens.** No 844×390 os dois conjuntos
(DEF/PULA/PEGA/ATQ/setas) ficam por cima do chão onde Pico e Bolota andam e da fala (`cel-deitado-fase.png`).
Em pé está bom (`cel-em-pe-fase.png`). Arquivo: `src/ui/touch*.ts` / layout do HUD no coop
(`src/ui/coophud.ts`). Dono: **programador-ui**.

**S3-2. Títulos do chefe sobrepostos:** "TROLL DO VAU" da barra e "TROLL DO VAU · COBRADOR DE PEDÁGIO" do banner
ficam um sobre o outro, e "DE OLHO EM PICO" fica embaixo da barra (`coop_boss-fim.png`, 1ª rodada). Arquivo:
`src/ui/coophud.ts` / `src/game/coopboss.ts` (banner de entrada). Dono: **programador-ui**.

**S3-3. Alturas no limite** (ver seção acima): presentes h4/h5 pedem degrau perfeito (0–6 px de folga). Arquivo:
`src/game/coopLevels.ts`. Dono: **level-designer**.

**S3-4. `coop_2` cenário 2 (passe do lagarto sobre a água) mata a dupla junta com facilidade:** os dois caem na
água quase no mesmo quadro → queda da dupla (−1 vida) em vez de balão. Junto com S1-4 vira fim de jogo. Rever a
bacia/margem do cenário 2. Arquivo: `src/game/coopLevels.ts`. Dono: **level-designer**.

**S3-5. Tela da dupla: o texto da Bolota passa por cima do retrato** (com a textura faltando, o quadrado fica
sobre "GNOMA DE FUNDA · …") e, no celular, o texto de ajuda é de teclado ("P1: A/D troca o controle…") mesmo com
toque. Arquivo: `src/scenes/CoopScene.ts`. Dono: **programador-ui**.

### S4 — detalhe

**S4-1.** Banner "PICO! ESTOU ESPERANDO. QUATRO… TRÊS…" (fala do roteiro) aparece logo ao entrar no cenário 1,
quando ninguém está esperando ainda (`coop_1-c1-entrada.png`): confunde com a contagem da câmera. Arquivo:
`src/data/coop.ts` (COOP_BEATS) / `coopscene.updateBeats`. Dono: **programador-jogo** (texto com o roteirista).

**S4-2.** O arco azul grande da defesa (escudo) fica desenhado parado no chão perto da entrada da arena
(`coop_boss-fim.png`, 1ª rodada). Arquivo: `src/game/Fighter.ts` (escudo) / `coopboss.ts`. Dono: **artista**
(conferir com o programador-jogo).

**S4-3.** Um 404 de recurso em toda carga (também fora do coop; não descobri qual). Dono: **programador-ui**.

## Métricas (com os contornos)

| Fase | Tempo | Mortes P1/P2 | Reanimados | Estouros | Quedas da dupla | Passes | Degraus | Puxões | Ajudas |
|---|---|---|---|---|---|---|---|---|---|
| `coop_1` | 47 s (vencida) | 0/0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 (portão: o robô não subia na placa a tempo; P1 já tinha escalado o portão) |
| `coop_2` | 2 × fim de jogo no cenário 2 | 4/4 (1ª vez) | 0 | 2 | várias | 0 | 1 | 0 | 2 |
| `coop_3` | 65 s (vencida) | 1/1 | 0 | 2 | 0 | 0 | 5 | 0 | 1 |
| `coop_boss` (Fácil) | não fecha em 220 s (28 → 9); com vida 1, vence em 50 s | 8/7 | 2 | 1 | 6 | 0 | 0 | 0/1 | vida do troll |

Quem carrega quem: com a picareta, ninguém precisa do outro (os dois robôs fazem tudo sozinhos, a não ser as
placas). Momentos que exigem os dois hoje: só as placas das portas da dupla (e nem essas, porque o portão se
escala). Travamentos de página: nenhum; erros de página: nenhum (só o 404 de S4-3).

## O que conferir de novo depois das correções

1. S1-1: a Bolota nasce em pé e o troll aparece sem o contorno (`FIXGNOME=0`).
2. S1-2: reanimar de pé ao lado do balão (raio x altura).
3. S1-3: `coop_1` cenário 1 sem aranha: os dois ficam presos (sozinho não conclui em 6 min).
4. S1-4: queda da dupla no poço volta em chão firme.
5. Alturas: degrau + 2º pulo alcança o galho h4 em pelo menos 50% das tentativas.

---

## Volta 2 (commit 36e2437)

Sem contornos (`FIXGNOME=0`, nada injetado). **Servidor:** a cópia em :5176 ganhou `public/` com o Vite já
rodando, e ele não serve pastas `public/` criadas depois de iniciar: toda imagem voltava como `text/html` e a página
parava no `boot`. Sem parar o :5176, subi um Vite meu do mesmo `frozen2` (fonte igual a 36e2437) em
**:5177**, usei para tudo e desliguei no fim. Capturas e registros: `validacao/coop/v1/volta2/`. Scripts novos:
`scripts/coop/volta2.cjs` (texturas, kit, reanimar de pé, degrau) e `scripts/coop/portao.cjs` (poço, portão,
aranha). Os outros foram ajustados (`BASE`, `OUTSUB`, `FIXGNOME`).

| Achado | Volta 2 | Evidência |
|---|---|---|
| S1-1 texturas gnomo/troll | **Passou**: Bolota nasce em pé (quadro 192, pés 472); retrato e mapa certos; troll desenhado | `cel-em-pe-dupla.png`, `coop_boss-barra-meialua.png` |
| S1-2 reanimar de pé | **Passou**: de pé ao lado do balão, segurando F, reanima em 1,1 s (Padrão), sem gastar vida; no chefe os robôs reanimaram quase todas as mortes | `v2-reanimar-de-pe.png` |
| S1-3 picareta/cambalhota | **Passou**: kit = `carry, hammer, axe`. Paredão h5 do `coop_1` c1 e do `coop_3` c1 seguram quem não tem a forma (P1 preso em x 1841 até a ajuda) | `coop_1-log.txt`, `coop_3-log.txt` |
| S1-4 checkpoint em chão firme | **Passou**: os dois caem juntos no poço (`coop_1` c3) e voltam em x 3910 com chão (`groundY` 472), −1 vida, sem repetir. No `coop_2` c2 as quedas da dupla seguidas vêm dos robôs entrando na água (cada volta é em chão firme) | `portao.cjs`, `trace.cjs coop_2` |
| S2-1 final depois do troll | **Passou**: vitória → `coop:ending` (COOP_ENDING) → mapa; save com `coop_boss` | `coop_boss-apos-vitoria.png` |
| S2-2 degrau | **Passou**: acionou em 5 de 10 pulos (antes ~1 em 5); toda vez que acionou, chegou ao galho h3,5 (subida 244–258 px) | `v2-degrau-galho.png` |
| S2-3 barra e meia-lua do troll | **Passou**: uma barra só com o título, "DE OLHO EM …" embaixo, meia-lua vermelha na frente do troll | `coop_boss-barra-meialua.png` |
| Aranha no portão da dupla | **Passou**: sem ninguém na placa nem goblin nem aranha passam do portão h5 (aranha fica em pés 436). Com P2 na placa segura (t3), P1 passa; com P1 na placa t14, P2 passa | `v2-aranha-no-portao.png`, `v2-portao-passou.png` |
| S3-1 toque deitado (844×390) | **Passou**: botões embaixo do chão, Pico e Bolota à vista; os círculos de cima (DEF/PEGA) ainda tocam a faixa do chão | `cel-deitado-fase.png` |
| S3-2 títulos do chefe | **Passou** (ver S2-3) | idem |
| S3-3 novas alturas | **Passou** para galhos h3,5 (degrau com 0–10 px de folga). Os presentes a h4,5/h5,5 não foram medidos um a um | `volta2.cjs` |
| História e versus | Sem mudança (como na volta 1) | `telas.cjs` |
| Erros de página | 0 em todas as rodadas | logs |

### Fases com os robôs (Padrão; os robôs não passam forma, então as ajudas marcam os pontos de dupla)

| Fase | Resultado | Ajudas | Mortes P1/P2 | Reanimar |
|---|---|---|---|---|
| `coop_1` | vencida em 97 s | 3: paredão h5 do c1 (passe obrigatório), poço do c3 (pulos dos robôs) e portão | 3/5 | ok, sem estourar |
| `coop_2` | não fecha: no c2 (passe do lagarto sobre a água) os robôs entram na água → quedas da dupla → fim de jogo | 2 | — | ok |
| `coop_3` | vencida em 84 s | 2: paredões do c1 (passe em série) e c2 (casulo) | 0/0 | — |
| `coop_boss` Padrão (240 s) | não vence: no máximo 36 → 29, depois fim de jogo | 1 (cenário 0) | — | quase sempre |
| `coop_boss` Fácil (420 s) | **não vence**: 28 → 17 em 44 s, depois fica em 17–18 até o fim de jogo | 0 | 7/9 | 2 reanimados, 7 quedas da dupla |

Com a vida do troll baixada a 1 (ajuda, `chefe-fim.cjs`), a dupla vence em 46 s e o final aparece.

### O que falta

- **S2-4 (novo).** No `coop_1` c1 a Bolota passou do paredão h5 sem aranha. Foram 6 degraus no cenário e o P1
  ficou embaixo, então foi provavelmente o degrau no ar (P1 pulando + degrau + 2º pulo). FASES.md diz "h5: nem
  degrau alcança". A porta continua exigindo os dois (o P1 não sobe), mas o "um passa a forma para baixo" pode ser
  pulado por quem ficou em cima. Arquivo: `src/game/coop.ts` (degrau no ar: `pushVy`, limite) ou
  `src/game/coopLevels.ts` (paredão h5 → h5,5). Dono: **programador-jogo** com o **level-designer**.
- **S3-6 (novo).** Na fase 2 de vida (≈ 18/28 no Fácil) a vida do troll **sobe 1** várias vezes (17 → 18 → 17 → 18
  em 50 s). Pode ser o piso da fase em `coopboss.ts` (`b.hp = b.maxHp − ceil(st·maxHp/3)`) devolvendo vida a cada
  golpe. Conferir se é de propósito (piso da fase) e, se for, mostrar na barra. Dono: **programador-jogo**.
- **Chefe de verdade:** os robôs simples (P1 na frente, P2 nas costas, sem passe nem aparar) não vencem nem no
  Fácil. Isso fica entre "chefe difícil demais para dupla fraca" e "robô fraco"; MECANICAS pede que sem forma e sem
  aparar também feche. Pedido: o **coop-mecanicas** confere com uma dupla humana ou baixa a vida/dano no Fácil.
- **S3-5 restante:** no celular a tela da dupla ainda mostra a ajuda de teclado ("P1: A/D troca o controle…").
  Dono: **programador-ui** (`CoopScene.ts`).
- **S4 (antes da volta 2):** a fala "ESTOU ESPERANDO. QUATRO… TRÊS…" e o 404 de `leveledits.json` (é o GitHub
  raw, fora do coop) não foram mexidos.
- Para o orquestrador: o servidor :5176 precisa ser reiniciado para servir o `public/` novo.
