# Rodada 3 — Prioridades (qa-coordenador)

Fontes: 16 arquivos em `rodadas/3/achados/` (≈190 achados, um terço do modo coop). Prioridade = gravidade × alcance ÷ custo.
Esta rodada é a **rodada do coop**: os dois S1 e a maior parte dos S2 baratos estão no modo novo. Também entram três S2
baratos da história: recife, revelação e faixa sobre a barra do chefe.

**Conferido no código atual** (HEAD 97b33e9; working tree com `coopsave.ts` e `scripts/coop/*` alterados por outra equipe):
- `touch.ts:5` (`ButtonId` sem passe), `:86-94` (`LANDSCAPE_COOP` sem passe); `controls.ts:219-231` (ramo do toque não liga `reserve`);
  `GameScene.ts:514` (`reserveOn = this.mode !== 'coop'…`); `src/net/input.ts:21` já transmite `reserve` (o botão novo não precisa de rede).
- `buttons.ts:12-13` (4 ações, sem reserva); `GameScene.ts:498` (`setButtonDevice` só na história com 1 jogador);
  `coophud.ts:39-48` (`ATTACK_LABEL` fixo) e `:256-262` (aviso sem limite de tela); `coopLevels.ts:56` (placa "RESERVA joga a forma").
- `formSources` declarado (`coopLevels.ts:386-400`, `:454`, `:503`, `:543`, `:569`) e **nunca lido** (`grep -rn formSources src`:
  só `coopLevels.ts`); `DROP_TTL 9000 / DROP_TTL_WATER 5000` (`coopscene.ts:71-72`); passe perdido vira item (`:724-731`).
  O prazo do item no chão é `this.time.now + ttl` (`GameScene.ts:3145`), ou seja, relógio da cena (ver R3-02).
- `coop.ts:693` (`attackAgo` zera em qualquer toque), `:727-733` (`bossImpact` com `PARRY` 14/10/8); filtro da história em
  `Fighter.ts:329-332` (300 ms).
- `CoopScene.ts:101` (`'cpu'` em `COOP_DEVICES`), `:277` (só recusa CPU × CPU).
- `GameScene.ts:527-533` (coop cai em `?? 'mare'`), `:905` (mapa `SFX` sem `guard`), `:961` (`SFX[key] && …`), `:991-996`
  (`coopWin` toca `jingle('win')` de novo), `:4330-4332` (`bossFighting` olha só `this.boss`); `coopboss.ts:617-650`
  (`'guard'` inexistente; `slam`, `wall`, `rock`, `defeated` sem som); `coopscene.ts:709-731` (pegada do passe muda).
- `coopscene.ts:762-763` (faixa "Vidas da dupla" também na arena), `:777` (fala da queda sem olhar `beatBusy`), `:792-796`
  (`camWait` usa a faixa grande a cada segundo), `:599` ("Troll:" colado no texto); `GameScene.ts:979` (legenda em `worldView.y`);
  `UIScene.ts:267` (título da faixa em `worldMidY - 230`, na altura das marcas I/II/III); `coopboss.ts:558` ("!" em `tv.top - 40`).
- `coop_vision` só criado (`coopart.ts:376`, `:405`), `vision: [3, 14]` só declarado (`coopLevels.ts:405`, `:550`); legenda `data/coop.ts:85`.
- `level.ts:1390-1392` e `:1411` (`reef` c0: corais nos tiles 11 e 13 sobre o pouso de 4 tiles, maré `high 70`).
- `lore.ts:1357-1358` ("Cadê o Portão da Maré?" / "Não existe portão").
- `scripts/bots/bot.cjs:34` (`near` com sinal), `:36` (`gap` só em `x+70`), `:37` (`x` do jogador, parado no voo), `:97` (todas as
  fases em `mode: 'story'`, inclusive `coop_*`); `scripts/qualidade/coletar.cjs:145` (`TELAS` sem coop, escolha de modo e pausa).

Descartados ou rebaixados: o `C19` não é defeito do jogo (é o `MECANICAS.md` que promete corações), entra só como nota; `SEN3-03`
é o mesmo que `AU3-02`; `A11Y3-08` cobre o mesmo texto que `VIS-16`; `QI3-07` = `VIS-09`; `SOC-16` = `TEC-11` = `DIF3-08` (parte do coop).
A proposta de coordenadas do A11Y3-01 (`pick` em 232,640) **sobrepõe** o botão PULAR (292,644, r 46): o aceite abaixo pede
"sem sobreposição", não aquelas coordenadas.

## 0. O coop é determinístico (vale para todo item que toca `coop*.ts` ou `GameScene.ts`)

O coop online roda em lockstep. Regra nova (o que muda quem ganha, quem morre, onde aparece um item) **entra no estado e no
resumo** (`coopValues`/`hashCoop` em `coop.ts`, ou `CoopDirector.hash()` em `coopscene.ts:580`) e conta **passos**, nunca
`Math.random`, `Date.now`, `performance.now`, `scene.time` ou tempo de tween. Som, faixa, balão, imagem e cor são apresentação e
ficam fora do resumo. Mas não podem gastar sorteio: `this.pick(...)` usa o `rng` do diretor, que está no resumo, então ele tem de
ser chamado no mesmo evento de hoje, mesmo quando a fala é só exibida depois. Os testes `src/net/coopnet.test.ts`,
`src/test/sea-det.test.ts`, `src/game/coop.test.ts`, `coopscene.test.ts`, `coopbalance.test.ts` e `coophooks.test.ts` ficam verdes.

**Arquivos proibidos nesta rodada** (o multiplayer ainda está em verificação; a arte acabou de entrar): `src/net/*`, `src/editor/*`,
`src/maker/*`, `src/scenes/MakerScene.ts`, `src/scenes/OnlineScene.ts`, `src/scenes/LoadoutScene.ts`, `src/game/cpu.ts`,
`src/game/coopsave.ts` (alterado na working tree por outra equipe), `src/game/sea.ts`, `src/game/puzzle.ts` (determinismo do online,
40ddceb), `scripts/coop/*`, `scripts/multiplayer/*`. Em `GameScene.ts`, o fluxo online (`:1000-1085`, `net`, `currentOnline`) também
fica intocado. Precisou de algo daí: não mexa, escreva o pedido em `rodadas/3/pedidos.md` (veja §5).

## 1. Mudanças desta rodada (12)

| ID | Título | Achados de origem | Grav. | Dono | Arquivos (exatos) | Critério de aceite |
|---|---|---|---|---|---|---|
| R3-01 | Botão PASSA no toque (só no coop) e a tecla do passe na tela | A11Y3-01, QI3-01, A11Y3-02 | **S1** | qa-estetica | `src/game/touch.ts`, `src/game/controls.ts`, `src/game/buttons.ts`, `src/game/remap.ts` (só o rótulo `:26`), `src/ui/coophud.ts`, `src/test/buttons.test.ts`, `src/test/controls.test.ts` | `ButtonId` ganha `'pass'` e `TouchState.passPressed` (um toque, um passe, como `pickPressed`). O botão entra **só** com `coop` (deitado em `LANDSCAPE_COOP`, em pé no layout de metade quando `coop`), rótulo `tr('PASSA')`. `controls.ts`: `reserve = t.passPressed`. Teste: o layout de história e de versus é **igual** ao de hoje (mesma lista de `ButtonId` e posições). No coop, nenhum par de botões se sobrepõe (distância entre centros ≥ r1 + r2 + 6) e, deitado, todo topo fica em y ≥ 520. Teste do controle: `passPressed` vira `intent.reserve` por 1 quadro. `buttons.ts` exporta `actionKey(device, act)` para `jump/attack/guard/pick/reserve`, que lê a troca de botões (`KEYS.reserve`: R, R, `,`, SELECT, SELECT, PASSA). `coophud.ts`: o aviso de reanimar usa `actionKey(devices[mate], 'attack')` (troca ATACAR para G → "SEGURE G"), e há um selo "PASSA: R" / "PASSA: ," / "PASSA: SELECT" sob cada retrato (some para `cpu`). `remap.ts:26`: "Reserva / passe (coop)". O texto da placa da fase 1 fica com o R3-05 (`coopLevels.ts` é da mecânica). Captura: coop deitado no toque com PASSA visível e sem sobreposição. |
| R3-02 | Fonte de forma contra trava: a forma volta sozinha, por passos | LD3-01 | **S1** | qa-mecanica | `src/game/coopscene.ts`, `src/scenes/GameScene.ts` (só `coopHost()` e, se preciso, o prazo do item no coop), `src/game/coopscene.test.ts` | O diretor lê `meta.formSources` do cenário atual. A forma está "viva" se algum jogador está nela (de pé ou em balão), se há passe dela no ar (`state.pass.form`), se há item dela no chão ou se há inimigo vivo que solta esse item. Os dois últimos vêm de um `host.formOnField?(item)` novo. A fonte só arma depois que a forma existiu na dupla, então **nunca no começo da fase**. Com 180 passos seguidos sem a forma: `spawnItem` no `at` com `DROP_TTL`, um "!" curto, e a contagem volta a 0. Os contadores (`srcIdle`, `srcArmed`) entram em `hash()`. O item no chão hoje vence por `this.time.now` (`GameScene.ts:3145`). No coop, o prazo dos itens que o diretor solta passa a contar passos (tique do `update` do coop). Se isso exigir mexer na ordem do lockstep, não mexa e escreva o pedido. Testes em `coopscene.test.ts`: (a) `coop_2` c2, passe do lagarto cai na água → o item boia e some → o leque aparece em `[2,1,1]` 180 passos depois, e nunca enquanto o item boia; (b) `coop_1` c1, a aranha some → a teia volta em `[1,4,0]`; (c) começo da fase com o inimigo vivo → nada aparece; (d) dois diretores com as mesmas entradas → mesmo `hash()` a cada passo. `coopnet.test.ts` e `sea-det.test.ts` verdes. |
| R3-03 | Aparar o troll exige tempo: filtro de toques repetidos, no estado e no hash | C14 | **S1 do coop** (S2 na origem) | qa-mecanica | `src/game/coop.ts` (`stepBossCoop :693`, cópia `:335`, `coopValues :371`, criação do `BossCoopState`), `src/game/coop.test.ts`, `src/game/coopbalance.test.ts` (só se o número mudar) | `BossCoopState.lastEdge: [n, n]` (passos desde o último toque de ATAQUE de cada um). Um toque só zera `attackAgo` se o anterior foi há **> 18 passos** (300 ms, o mesmo filtro de `Fighter.ts:329-332`). Se não, `attackAgo = SAT`. `lastEdge` entra na cópia e em `coopValues`. Testes: toques a cada 6 passos durante 600 passos → 0 aparadas; um toque isolado 5 passos antes do impacto → apara (nas 3 dificuldades); toque, pausa de 19 passos e toque 5 passos antes do impacto → apara; `hashCoop` muda quando muda `lastEdge`. `coopbalance.test.ts` verde. Se a faixa "3 a 5,2 tentativas no Padrão" sair do lugar, anote no relatório e **não** recalibre `PARRY` nesta rodada. |
| R3-04 | A CPU sai da escolha de parceiro do coop (fora do DEV) | SOC-17 | S2 | qa-estetica | `src/scenes/CoopScene.ts` | `'cpu'` só entra em `COOP_DEVICES` com `import.meta.env.DEV`. Um aparelho salvo como `'cpu'` num build de produção volta para o 1º aparelho livre ao abrir a tela da dupla, sem tocar em `coopsave.ts`: o saneamento é feito na cena, na leitura. `npm run build` e uma captura da tela da dupla sem "Computador (CPU)". Os scripts de `scripts/coop/` rodam em DEV e não mudam. |
| R3-05 | Trilha, sons e placa do passe do coop | AU3-01, AU3-02, AU3-03, AU3-04, SEN3-03; texto da placa de QI3-01 | S2 | qa-mecanica | `src/scenes/GameScene.ts` (trilha `:527-533`, `SFX :905`, `coopWin :991-996`, `bossFighting :4330`), `src/game/coopscene.ts` (`updateBoss :623`, `passCatch`/`passDrop`/`passDenied`, `gameOver`, `wipe`), `src/game/coopboss.ts` (`play()` `:612-650`), `src/game/coopLevels.ts` (mapa de trilha e placa `:56`), `src/game/coophooks.test.ts` | Trilha por fase em `coopLevels.ts` (`coop_1`/`coop_3` → `'minas'`, `coop_2` → `'lagoa'`, `coop_boss` → `'mare'`) lida pelo `GameScene` no modo coop. No começo da luta, `playMusic('boss', 'coop_boss')`, e `bossFighting()` vale também para o troll vivo (intensidade `'tense'`). Sons só com chaves novas no `SFX` do host, sem mexer em `settings.ts`/`music.ts`: `catch` (pegada comum, sempre), `drop`, `deny` (fora de `'base'`), `guard` (frente defendida), `slam`, `wall`, `rock`, `defeated`. Vitória com **uma** vinheta (fica a do `win()` do diretor, sai a do `coopWin`); `gameOver` → `jingle('lose')`; `wipe` → `sfx('death', 0.7)`. Teste em `coophooks.test.ts`: toda chave passada a `host.sfx` em `coopscene.ts` e `coopboss.ts` existe no mapa (lista no teste). Placa da fase 1: "Derrube o bicho, vire ele.\nPASSE joga a forma\n(tecla sob o seu retrato)." (≤ 3 linhas), com EN em `i18n-qa-mecanica.json`. Som é apresentação: nada entra no resumo. |
| R3-06 | Avisos do coop no lugar: espera sem faixa gigante, nada sobre a barra do troll | QI3-02, CH3-01 (parte do coop), CH3-02 (1 e 2), VIS-17 (o "!"), N20 | S2 | qa-mecanica | `src/game/coopscene.ts` (`camWait :792-796`, `lifeLost :762`, `wipe :777`, falas do troll `:599`), `src/scenes/GameScene.ts` (`coopSpeak :972-988`), `src/game/coopboss.ts` (`:558`) | `camWait`: no 1º evento de uma espera, `host.speak(early, COOP_WAIT[…], 4000)` uma vez. Se já houver balão aberto, nada. A contagem 3·2·1 sai como `popText` pequeno sobre quem chegou, e a faixa grande deixa de ser usada para isso. `lifeLost`: faixa só quando `!this.state.boss` (na arena fica o ícone da HUD). `wipe` com `beatBusy > 0`: o `pick(COOP_WIPE)` é sorteado **na hora**, como hoje, e a fala entra na frente de `bossLines`. Legenda com chefe: `y = worldView.y + 130`, como a fala do Xamã (`GameScene.ts:1815`). Fala do troll com etiqueta de quem fala ("TROLL DO VAU") e sem "Troll:" no texto. "!" do alvo acima da etiqueta (`tv.top - 40 - 34` ou pela `labelHeight`). Aceite por captura (`coop2-c1`, `coop2-c2` e a arena com uma vida perdida): no máximo 1 balão aberto, nenhum balão nem faixa em y < 175 com a barra do troll na tela e o "!" sem tocar a etiqueta P1/P2. `coopnet.test.ts` verde (só apresentação). |
| R3-07 | HUD do coop dentro da tela e legível; faixas da luta abaixo da barra | VIS-15, VIS-16, A11Y3-08 (parte do coop), CH3-01 (parte da faixa) | S2 | qa-estetica | `src/ui/coophud.ts` (mesmo dono do R3-01), `src/scenes/UIScene.ts` (`bannerFace :241-285`) | Aviso do balão: x limitado a `[w/2 + 12, W − w/2 − 12]` e y abaixo da faixa do HUD; balão fora da câmera → anel na borda com seta ◀/▶ na cor do dono; aviso **abaixo** do anel (origem `(0.5, 0)`), longe da etiqueta. Textos do HUD do coop (`:184`, `:261`, `:299`, `:318`) em `#fff7dc` com contorno `#10223a` de 6 px; a cor do jogador só numa plaquinha do nome ou no ícone `coop_mark_p1/p2`. Medida: "DE OLHO EM PICO" no céu de `coop_boss` com contraste ≥ 4,5:1 (hoje 1,55). `bannerFace`: com `bossBox` visível, título em `worldMidY − 120` e frase em `worldMidY − 82`. Captura `finale/c0`: "REI TUBARÃO-ARPÃO LUTA AO SEU LADO!" sem tocar nas marcas I/II/III. Fora de luta, a faixa fica no mesmo lugar de hoje (captura `shore/c0`). |
| R3-08 | A visão do Xamã aparece no horizonte de `coop_3` | C2 (enredo), N16 | S2 | qa-mecanica (colocação) + qa-estetica (arte) + qa-roteiro (legenda), cada um só no seu arquivo | `src/game/coopscene.ts` (mecânica), `src/game/coopart.ts` (estética), `src/data/coop.ts` `:85` (roteiro) | Mecânica: ao chegar no cenário `meta.vision[0]`, põe `coop_vision` em `tileX(3, 14)`, no fundo (atrás do chão, sem corpo, alpha ≈ 0,85), junto com a legenda `'v'`, e apaga em 600 ms quando ela fecha. Só apresentação, fora do resumo, e só se a textura existir (o `coopart` é importado sob demanda). Estética: em `makeVision` (`coopart.ts:372-405`), Hex sobre uma nuvenzinha roxa baixa (2 ou 3 linhas de pixel), e não a pé. Roteiro: legenda "Longe, do outro lado da ilha: uma nuvem roxa baixa. E uma caveira pequena embaixo dela." (EN no `en.json`); as falas `:86-87` ficam iguais. Captura de `coop_3` c3 com a figura visível ao mesmo tempo que a legenda. |
| R3-09 | Recife: o pouso da 1ª tela sem o 2º coral | DIF3-01 | S2 | qa-dinamica | `src/game/level.ts` (`reef`, `sea.corals` `:1390-1392`) | Sai o coral `[0, 13, 0]`. Fica o `[0, 11, 0]`, que ensina; o c1 já tem o `[1, 9, 0]`, que torce, e não ganha outro. Nada mais muda na fase (maré, tábuas, inimigos). `check-reach` verde no `reef`. Robôs (com o R3-11): `reef` explorador ≤ 3 mortes e cauteloso ≤ 3 (hoje 5 e 6). Maré no explorador ≤ 21 (hoje 23). |
| R3-10 | A revelação começa sabendo da ponte | E13 | S2 | qa-roteiro | `src/data/lore.ts` (`REVELATION :1357-1358`; `:1363` opcional), `src/test/lore-ordem.test.ts`, `src/i18n/locales/*.json`, `src/i18n/strings.json` | `:1357` S("Estou aqui, Hex. Coroa inteira. Agora conta: o portão, a ponte, tudo."); `:1358` X("O portão só dava aqui, na minha casa. O que existia eram selos. Nove. E tu quebraste todos para mim."). Se mudar o `:1363`: V("Agora eu vejo inteiro. Foi você na ponte. Estendeu a mão... e soltou."). O resto da cena fica igual. `lore-ordem.test.ts` proíbe "Cadê o Portão" em `REVELATION`. Falas ≤ 2 linhas no balão (P4). EN feito pelo roteiro; nos outros 9 idiomas, a chave nova entra com o texto EN como substituto, marcada no relatório. `locales.test.ts` verde. |
| R3-11 | Robôs e coletor medem o que existe (ferramenta) | VOO-16 (parte do robô), DIF3-02, DIF3-03, DIF3-08, TEC-11, SOC-16, lacuna de QI3 | S2 (ferramenta) | qa-dinamica | `scripts/bots/bot.cjs`, `scripts/qualidade/coletar.cjs` | `bot.cjs state()`: com `s.shmup`, `x = s.shmup.camX` (ou o campo público equivalente; se não houver, só leitura por `window.__skullshift`, sem mexer em `shmup.ts`), `alive` do voo e o cauteloso segura `j` no voo. `near` = menor `dx` **positivo**, ignorando inimigos com \|Δpés\| > 120 e aranhas penduradas que ainda não caíram. Cauteloso: 6 turnos seguidos defendendo sem `near` mudar → um passo à frente. `gapIn` = 1º buraco entre `x+32` e `x+224` (passo 16), e o agressivo pula com `gapIn < 150`. Fases `coop_*` **saem** da varredura solo e vão para uma linha "coop: medido por scripts/coop" no `resumo.txt`. Progresso limitado a 100%. `coletar.cjs` `TELAS`: escolha de modo (`menu` em `stage: 'modes'`), pausa, `coop` (dupla e mapa), em 1280×720 e 1080×1920. Aceite: cauteloso com progresso ≥ 20% em `cave`, `nest`, `cocoons`, `queen` e `princes`; voo com progresso > 0 nos 3 perfis; agressivo no `forgegate` ≤ 2 mortes de lava em x < 1280; nenhuma linha `coop_*` em "pouco progresso e parado". |
| R3-12 | O documento do coop diz a regra que existe | C19 | S4 (barato; evita calibrar errado) | qa-dinamica | `docs/coop/MECANICAS.md` (`:203`, `:484`) | As duas linhas passam a dizer "um golpe derruba (vira osso-balão); invencibilidade só ao renascer, reanimar e passar a forma (`coop.ts:233-245`)". O jogo não muda. |

## 2. Divisão por dono (um arquivo, um dono)

- **qa-mecanica** (R3-02, R3-03, R3-05, R3-06, R3-08 colocação): `src/game/coop.ts`, `src/game/coop.test.ts`,
  `src/game/coopbalance.test.ts`, `src/game/coopscene.ts`, `src/game/coopscene.test.ts`, `src/game/coophooks.test.ts`,
  `src/game/coopboss.ts`, `src/game/coopLevels.ts`, `src/scenes/GameScene.ts`. Ordem sugerida: R3-03 (isolado), R3-02 (o mais
  delicado: estado + hash + prazo do item), R3-05, R3-06 e a colocação do R3-08 por último. Textos novos em `rodadas/3/i18n-qa-mecanica.json`.
- **qa-estetica** (R3-01, R3-04, R3-07, R3-08 arte): `src/game/touch.ts`, `src/game/controls.ts`, `src/game/buttons.ts`,
  `src/game/remap.ts`, `src/ui/coophud.ts`, `src/scenes/UIScene.ts`, `src/scenes/CoopScene.ts`, `src/game/coopart.ts`,
  `src/test/buttons.test.ts`, `src/test/controls.test.ts`. Ordem: R3-01 primeiro (S1). Textos novos em `rodadas/3/i18n-qa-estetica.json`.
- **qa-dinamica** (R3-09, R3-11, R3-12): `src/game/level.ts`, `scripts/bots/bot.cjs`, `scripts/qualidade/coletar.cjs`,
  `docs/coop/MECANICAS.md`. Ordem: R3-11 antes, para o aceite do R3-09 já medir com o robô novo.
- **qa-roteiro** (R3-10, R3-08 legenda): `src/data/lore.ts`, `src/data/coop.ts`, `src/test/lore-ordem.test.ts`,
  `src/i18n/locales/*.json`, `src/i18n/strings.json`. É o dono único das traduções e junta os `i18n-<dono>.json` no fim.
- **Ninguém mexe** nesta rodada em: `src/game/characters.ts`, `Fighter.ts`, `ai.ts`, `abilities.ts`, `shmup.ts`, `boss.ts`, `kings.ts`,
  `settings.ts`, `music.ts`, `speech.ts`, `Hud.ts`, `src/data/beats.ts`, `tips.ts`, `areas.ts`, `progress.ts`, nem nos arquivos
  proibidos do §0.

**Dependências entre donos:** R3-01 (selo "PASSA: R" no HUD) e R3-05 (placa "tecla sob o seu retrato") se completam. Se um entrar e
o outro não, o verificador reprova os dois. Em R3-08, a colocação (mecânica) usa a textura `coop_vision` de hoje. A arte nova
(estética) só troca o desenho, com o mesmo nome e o mesmo tamanho aproximado.

## 3. Regras que valem

1. **Determinismo do coop** (§0): regra nova no estado/hash e contada em passos; apresentação fora do hash e sem gastar sorteio.
   `npx tsc --noEmit` e `npx vitest run` verdes, com atenção a `src/net/coopnet.test.ts` e `src/test/sea-det.test.ts`.
2. Manter o GDD (P1–P5, números do §5) e o GDD-COOP (C1–C5). R3-03 não mexe em `PARRY`, `STUN` nem nos números do troll
   (`coopboss.ts:46-67`, "o que está bom" do qa-combate). R3-02 não muda o desenho das fases do coop: só faz valer o que
   `formSources` já promete.
3. Não mexer no que os robôs mostraram como de propósito, nem no "O que está bom (não estragar)" dos achados. Em especial:
   o preparo de 300 ms (`Fighter.ts:31-34`), o checkpoint por avanço (`GameScene.ts:1440-1447`), as fases de descanso (`key*`,
   `farm`, `eggs`, `anvil`, `skykey`, `wingkey`) e o 1º cenário sem tirar vidas.
4. **Exceções da medida dos robôs (não são defeito do jogo, até o R3-11 entrar e ser conferido):**
   - **Voo** (`plane`, `skyroute`, `stormflight`, `duskflight`, `flight`): progresso 0% e "parado" 16–29 turnos são o robô cego
     (VOO-16: ele lê `players[0].x`, e no voo quem anda é a câmera do `ShmupSystem`). As mortes do voo são reais; `causas: null` é
     falta do mapa de mortes, não "sem causa".
   - **Coop** (`coop_1`, `coop_2`, `coop_3`, `coop_boss`): os robôs jogaram em `mode: 'story'`, com a caveira sozinha (TEC-11). Por
     isso não valem como medida "parado", "pouco progresso" nem o "128%" do `coop_boss`. A medida do coop são os robôs de dupla de
     `scripts/coop/` e `docs/coop/TESTES-v1.md`.
   - **Cauteloso nas Teias** (`cave`, `nest`, `cocoons`, `queen`, `princes`): parado em 2% por causa do `near` com sinal e das aranhas
     penduradas (DIF3-02). As "2 mortes" das Teias não são uma fase fácil.
5. Cada mudança com teste ou medida, como na tabela. Capturas antes/depois para R3-01, R3-04, R3-06, R3-07 e R3-08.
6. Textos novos em PT e EN (P4: falas curtas). Só o roteiro edita `src/i18n/*`; os outros escrevem `rodadas/3/i18n-<dono>.json`
   (`{"texto PT": "EN"}`).

## 4. Backlog (para depois)

| Grav. | Itens | Plano em uma frase |
|---|---|---|
| S2 P | SEN3-01 (degrau só em metade dos pulos), FOR3-03 (vau do `coop_2` se pula, passe do lagarto opcional) | Próxima rodada do coop: janela do degrau por passos em `coop.ts` e vão do `coop_2` c2 alargado ou com caixote que afunda (conferir com os robôs de dupla). |
| S2 P | C1 do enredo (casulo no texto, ninguém preso na fase) | Primeiro a versão (a): a fala do c2 do `coop_3` depende de quem ficou embaixo (`coopscene.ts` + `data/coop.ts`). Depois, o casulo de verdade (`coop_cocoon_bolota`). |
| S2 P | SOC-01, SOC-02 | Equipe de multiplayer (`OnlineScene`, `LoadoutScene`), depois da verificação dela. |
| S2 M | A11Y3-03 (rede de segurança e escudo de osso), A11Y3-04 (tamanho do texto nas placas, lembranças e visual novel do coop) | Aba AJUDA tem 2 linhas livres; `safetyNet`/`boneShield` e `textPx` nas placas (`GameScene`, `Fighter`, `shmup`, `settings`). |
| S2 M | VIS-09/QI3-07 (PLAYER 1 enorme e em inglês), VOO-04 (voo em pé) | Rodada de HUD (`Hud.ts`, `names.ts`) e de voo (`shmup.ts` com `halfView()`). |
| S2 M | C4 (goblin-tocha e panda acertam atrás), TEC-02 (folhas de 5120/4608 px) | `activeHitBox` do `back` em `Fighter.ts`; reempacotar folhas em 2 linhas quando `BootScene`/`sheets.ts` estiverem livres. |
| S2 G | FOR3-01, FOR3-02, FOR3-04, LD3-02, PR3-01 | Rodadas grandes de formas, de level design e de economia (tabelas já nos achados). |
| S3 | CH3-02 (3) (piso de balão sob a barra), CH3-03–CH3-12, QI3-11, QI3-06 | Rodada de chefes: régua de alturas, corais do Rei Tubarão no renascer, derrota do troll, antessala, faixa "BARRA 1/9". |
| S3 | A11Y3-05–A11Y3-09, VIS-16 resto (história), VIS-18, QI3-03, QI3-04, QI3-05, QI3-08–QI3-10, VIS-04–VIS-07 | Interface e acessibilidade: clarões, velocidade do texto nas falas, daltonismo no coop, botões maiores, escolha de modo, pausa ao perder o foco. |
| S3 | AU-03–AU-07, AU2-05, AU2-09, SEN3-02, SEN3-04–SEN3-09, C6, C7, C10, C15, C16, C17 | Combate e game feel: som da defesa, contra e transformação, hitstop, queda mais rápida, pose de preparo no quadro de antecipação (C16), alvo do inimigo no coop com histerese (C15). |
| S3 | DIF3-04–DIF3-07, LD3-03–LD3-09, CH3-04 (investida do troll) | Dificuldade e fases: assistências por dificuldade, rei sem voltar ao cenário 1, portões, segredos, placas nas "corrida e tiro", `coop_3` respiro e ketsu. |
| S3 | E10, E15–E18, N2/N7, N3, N8, N14/N4, N15, N17, N18, N19, N21, C3 | Roteiro: escolha final com perda, ponto médio do ato 2, Hex longe do fogo, ferida do vilão, falas do coop por quem fez a ação. |
| S3 | PR3-02–PR3-08, VOO-05–VOO-10, VOO-13–VOO-15, TEC-03, TEC-04, TEC-09, SOC-03, SOC-05, SOC-08, SOC-09, SOC-11–SOC-14 | Economia, voo, técnico e multiplayer (estes com a equipe de multiplayer). |
| S4 | A11Y3-10–A11Y3-12, AU-08, AU-10, AU-11, C8, C12, C18, C4 (coop, elo), E11, E12, E14, FOR3-05–FOR3-10, N22, PR3-09–PR3-12, QI3-12, SEN3-10–SEN3-12, TEC-06, TEC-08, TEC-10, TEC-12–TEC-14, VIS-10, VIS-12, VIS-14, VOO-12 | Polimento em lote. TEC-12/TEC-13 e TEC-14 vão para a equipe de multiplayer (`src/net`, `coopsave.ts`). |

### Backlog do coletor (depois do R3-11)

- Morte no voo no mapa de mortes (`shmup.die()` → `deaths().add`, VOO-16 2ª parte): mexe em `shmup.ts`/`GameScene.ts`, fica para a rodada do voo.
- Robô de dupla do coop no pacote (`scripts/coop/` → `validacao/qualidade/rodada-N/coop/`), economia fora do save do modo livre (PR3-12),
  Versus CPU × CPU e sala `?online=local` (SOC-16).

## 5. Pedidos para outras equipes (não fazer nesta rodada)

- **Multiplayer**: o prazo dos itens no chão usa `this.time.now` (`GameScene.ts:3145`). No coop e no versus online, isso pode
  vencer em quadros diferentes nos dois aparelhos. O R3-02 conta passos para os itens que o diretor do coop solta. Pedido: conferir os
  outros itens (abates, `storyItems`) no lockstep. Também TEC-12, TEC-13 e TEC-14 (`coopsave.ts:14`), SOC-01 e SOC-02.
- **Arte**: escala 1,25× do troll (VIS-17, 2ª parte), que já está no backlog da arte rodada 2.
