# Rodada 1 — família `aparelhos` (giro, janela, entalhe, base comum)

Visto: as 126 medidas e fotos de giro (844×390 ↔ 390×844, pt-BR), as fotos de `janela-quadrada`, `ultralarga`, `dobravel-em-pe` e
`tablet-em-pe`, e o código. `giro__<tela>__cel-em-pe` = estava em pé e foi **deitado**; `__cel-deitado` = o contrário.
**(só pelo código)** = sem prova em foto. "un." = px do jogo; o resto é px de CSS. Não vistos: entalhe real, outros idiomas, giro no
tablet e no dobrável, créditos (a página caiu nos dois giros).

## O que os outros testadores disseram: confirmado ou derrubado

| Afirmação | Veredito | Prova |
|---|---|---|
| Jogo pausado não se refaz | **Confirmado em foto** | `giro__pausa__cel-em-pe`: só véu, menu fora da tela |
| Online não se refaz | **Confirmado em foto** | `giro__online__cel-em-pe`, `giro__online_codigo__cel-em-pe`: só o título, nenhum botão |
| Vila e Empório | **Confirmado em foto** | `giro__vila__cel-deitado`, `giro__vila_ferreiro__cel-em-pe`, `giro__emporio__cel-deitado` |
| Diário, dungeon, minijogo, poderes, trocar botões | **Confirmado só pelo código** (`main.ts:149`) | As fotos parecem certas, mas são falso negativo: ver APA-12 |
| Créditos | **Confirmado só pelo código** | Sem foto de giro |
| `relayout` apaga as vidas | **Confirmado em foto** | "caveira × ∞" existe em `partida__tablet-em-pe` e some em `giro__partida__*` |
| `relayout` apaga a barra do chefe | **Confirmado em foto** | `chefe__cel-em-pe` tem a barra; `giro__chefe__cel-em-pe` e `__cel-deitado`, não |
| `relayout` apaga o fim do desafio | **Confirmado em foto** | `giro__derrota__*`: volta a partida comum, sem os botões |
| `relayout` apaga a vitória do Versus | **Derrubado** | Some em `giro__vitoria_vs__*` porque o teste chama `showVictory` direto; no jogo `victoryInfo` a refaz (`UIScene.ts:144`, `:196`) |

### APA-01 — Um mecanismo único de giro, no lugar da lista em `main.ts`
**Gravidade** S1 · **Onde** vila, Empório, Diário, dungeon, minijogo, poderes, online, trocar botões, créditos, carregando; todo aparelho que gira
**Evidência** tabela acima. Deitado depois de em pé, a tela online fica sem nenhum botão.
**Causa** `src/main.ts:149`: lista fechada de cenas; tela nova nasce esquecida. `:146`: `getScenes(true)` só traz cena em `RUNNING`; pausada ou ainda carregando fica de fora.
**Proposta** Criar `src/ui/relayout.ts` com `relayoutAll(game)`, e `onResize` só chama isso. A regra se inverte: **toda cena se refaz, salvo exceção**.
```ts
interface Turns {
  lastData?: object;
  keep?(): object | null;      // o que a pessoa tinha escolhido; null = agora não, tentar depois
  relayout?(): void;           // refaz no lugar, sem reiniciar
}
```
1. Percorrer `getScenes(false)` em `RUNNING` ou `PAUSED`. Pular `preload`, `boot`, `fade` e `ui` (a `game` cuida da `ui`).
2. Tem `relayout()`: chamar. Senão: `restart({ ...lastData, ...keep?.(), turned: true })`.
3. `keep()` devolveu `null`: marcar a cena e repetir quando o painel dela fechar.
4. Cena ainda em carga: marcar e refazer no `CREATE`, se nasceu com outro tamanho.
5. `turned` é lido no `init` e não vai para `lastData`: sem `fadeIn`, faixa de entrada nem prêmio repetido.

| Cena | O que implementar |
|---|---|
| `journal`, `loadout`, `credits`, `loading` | nada além do padrão (`loadout` já guarda `picks` e `cursor` na cena; `journal` guarda a página). Nos créditos do final, `keep` com a altura da rolagem |
| `shop`, `remap` | `sel` já fica na cena do Empório; `remap`: `keep` com `t` e `row`, e `null` se `waiting` |
| `village` | `keep` com `heroX` e o painel aberto (`reopen` já existe em `listPanel`); hoje a caveira volta a x 420 |
| `dungeon` | `keep` com `choice`; `null` se `modal` ou `busy`. `showWin`/`showLose` chamam `endRun()`: reiniciar com esse painel aberto manda para o mapa sem mostrar o prêmio |
| `minigame` | `null` depois de `finishPanel` (prêmio já pago); antes, `keep` com tempo e pontos |
| `online` | `relayout()`: **nunca** `restart`, porque o `shutdown` fecha a sala (`OnlineScene.ts:139-145`). Refazer fundo e etapa mantendo `room`, `match`, `code` |
| `game` | `relayout()`: ver APA-02 e APA-03 |
| `maker` | só refazer o `backdrop`; a página se ajusta sozinha. Reiniciar fecha a janela aberta e apaga o texto digitado |

Teste de unidade: cada cena de `main.ts` tem `lastData`, `keep`, `relayout` ou está na lista de exceções.

### APA-02 — Girar com o jogo pausado deixa a pessoa presa
**Gravidade** S1 · **Onde** pausa, configurações abertas pela pausa, foto; celulares e tablets (é HUD-01, agora com foto)
**Evidência** `giro__pausa__cel-em-pe`: véu escuro, HUD em pé gigante e nenhum botão da pausa. `giro__pausa__cel-deitado`: menu miúdo no alto e dois terços da tela vazios.
**Causa** `main.ts:146` ignora `game` em `PAUSED`; `UIScene.ts:549` fixa o painel em y ≈ 1118 em 390×844, contra 720 de altura deitado.
**Proposta** `relayoutAll` inclui a `game` pausada. Em `GameScene.relayout`: guardar `pauseSel` e se a foto estava aberta, fechar a foto, `setupCamera()`, relançar a `ui` com `{ game, paused: true, pauseSel }`. A `ui` reabre o menu no `create`, sem som e sem pausar de novo. Com as configurações por cima, pausar a `ui` nova no fim do `create`, para o `resume('ui')` de `SettingsScene.ts:347` continuar valendo.

### APA-03 — Girar durante a fase apaga vidas, barra do chefe, aviso e fim do desafio
**Gravidade** S1 · **Onde** toda fase (é HUD-03, agora com foto)
**Evidência** `giro__chefe__*` sem barra; `giro__partida__*` sem vidas; `giro__derrota__*` sem JOGAR DE NOVO; `giro__aviso_placa__*` sem o aviso; `giro__lembranca__cel-deitado` com a frase cortada (medida: de −84 a 474 numa tela de 390).
**Causa** `GameScene.ts:1163-1167`: a `ui` nasce vazia; só HUD, reserva e vitória são refeitos. A lembrança é desenhada na própria `game` com a largura antiga.
**Proposta** Objeto `uiState` na `GameScene` (vidas, corações, barras 1 e 2 com fração, `goalFail` com `hold` 0, escolha, aviso com tempo restante). Quem escreve são os próprios métodos da `UIScene` (`setLives`, `setHearts`, `showBossBar`, `setBossHp`, `showGoalFail`, `signText`), então nenhum chamador muda; `hideBossBar` limpa. O `create` reaplica sem animação. Lembrança: guardar texto e tempo restante e redesenhar.

### APA-04 — As cenas que se refazem voltam ao começo
**Gravidade** S2 · **Onde** conversa, memória, coop, mapa, mundo, configurações, idioma, controles
**Evidência** **(só pelo código)**. A aba das configurações é preservada (`giro__config_1` a `4`); a linha, não.
**Causa** `main.ts:150` reinicia com os dados de **entrada**:
- `vn` e `memory`: `index = -1`; a conversa recomeça da primeira fala (`StoryScene.ts:79`, `MemoryScene.ts:54`).
- `map`: sem `level`, a caveira pula para a última fase aberta; com `justCompleted`, repete a comemoração e as habilidades novas (`MapScene.ts:199`).
- `world`: perde a área escolhida; com `cleared`, repete a quebra do selo (`WorldScene.ts:115`, `:211`).
- `settings`, `language`: linha e idioma em foco. `controls`: a troca se perde quando a tela abriu com o padrão.

**Proposta** `keep()` em cada uma: `vn`/`memory`/`coop` `{ line: index }`, mostrando a fala inteira, sem digitar; `map` `{ level: índice da fase atual, justCompleted: undefined }`; `world` `{ area, region, cleared: undefined }`; `settings` `{ row }`; `language` `{ sel }`; `controls` `{ devices: [...choice] }`. Se a comemoração ainda está rodando, `keep()` devolve `null`.

### APA-05 — A barra do navegador e a janela disparam (ou deixam de disparar) o ajuste errado
**Gravidade** S2 · **Onde** celular em pé no navegador; janela do computador · **Evidência** **(só pelo código e pela conta)**
**Causa** `main.ts:142-143`:
- Em pé, 60 un. são só 18 px num celular de 390. A barra que some e volta (390×664 ↔ 390×740 = 250 un.) reinicia a tela.
- Deitado, a altura é sempre 720: ir de 1280×720 para 900×506 nunca refaz nada, e as letras de `fpx()` ficam no tamanho antigo.
- `computeView()` já muda `PORTRAIT` (`config.ts:93-98`) antes do `return`: a próxima tela usa `PORTRAIT` novo com `VIEW.h` antigo.

**Proposta** `computeView()` só calcula e devolve `{ portrait, h, pad }`; `applyView()` grava tudo junto. Refazer se mudou a orientação, ou `VIEW.h` em mais de 120 un., ou `cssScale()` em mais de 8%. Mesma orientação: esperar 400 ms parado; giro: 150. Com campo de texto em foco, esperar o `blur` (o teclado do celular muda a altura em alguns navegadores).

### APA-06 — Entalhe e barra do sistema: resolver no `#game`, não tela por tela
**Gravidade** S2 · **Onde** iPhone como app instalado; celular em pé · **Evidência** **(só pela conta; as capturas não têm entalhe)**
- **De lado, o entalhe não tapa botões do jogo**: sobram faixas de 75 a 84 px de cada lado em 844×390, 852×393 e 932×430, contra 47 a 59 de entalhe. Em 720×360 sobram 40. O risco fica nas telas de página (APA-07).
- **Em cima, em pé**: `backdrop` centra o título a 130 un. (40 px em 390), embaixo de um entalhe de 47 a 59. Só mapa, mundo, vila, dungeon, Empório, menu, minijogo e a fase usam `topPad`.
- **Embaixo, em pé**: o CONFIRMAR termina a 26 px da borda e os botões do Diário a 15; a faixa do gesto tem 34.

**Causa** `config.ts:83-93` só mede o topo; `index.html:18` põe `#game` na tela inteira.
**Proposta** Em `index.html`: `#game { position: fixed; top: env(safe-area-inset-top); bottom: 0; left: env(safe-area-inset-left); right: env(safe-area-inset-right) }` e, em pé, `bottom: env(safe-area-inset-bottom)`. O Phaser mede o retângulo de `#game`, então o canvas já nasce livre e **todas** as telas se resolvem juntas. `computeView`, `scaleFor` e `cssScale` passam a usar o tamanho de `#game`, e `topPad` fica só com a folga de 36 px, sem somar o entalhe de novo. Deitado, não descontar embaixo (custaria 5% da letra): subir o MENU, como em HUD-06.

### APA-07 — Oficina e editor não conhecem o entalhe
**Gravidade** S2 · **Onde** `oficina*`, `editor`, caixa de nome, avisos de saúde; iPhone, em pé e deitado · **Evidência** **(só pelo código)**
**Causa** Ocupam a tela inteira com margem de 16 px ou nenhuma (`MakerScene.ts:29`, `:52`; `editor.ts:133`; `names.ts:85`). Em 844 de largura o editor usa a grade de computador, e a coluna de ferramentas (46 px) fica inteira sob o entalhe de 47. As janelas medem `92vh`, que no Safari conta a área atrás da barra.
**Proposta** Variáveis em `:root` (`--sl`, `--sr`, `--st`, `--sb` = `env(...)`) e `padding: max(16px, var(--st)) max(16px, var(--sr)) max(16px, var(--sb)) max(16px, var(--sl))` nos quatro. No `.ed`, padding igual às variáveis, sem o mínimo. Trocar `92vh` por `92dvh`, com `92vh` antes como reserva.

### APA-08 — `pillButton`: área de toque mínima em um lugar só
**Gravidade** S2 · **Onde** todo botão de texto em celular e tablet
**Evidência** Medidas de "Graphics" (o corpo do botão) abaixo de 36 px em 55 telas, de 17 a 35. Exemplos: `titulo` 30 e 31; `mundo` 26 e 28; `poderes` 23 e 28; MENU 25 e 26 (em pé e deitado).
**Causa** `devices.ts:187` e `:194`: altura fixa de 58, e cada tela aplica a sua escala (0,7 a 1,9).
**Proposta** Na `hitAreaCallback`, ler a escala no momento do toque: `extra = max(0, (40 / cssScale() / c.scaleY − h) / 2)` só com `wantsTouchControls()`, até 12 px de CSS por lado. O desenho não muda e o computador fica igual. O auditor precisa medir essa área, não o desenho. Botões a menos de 8 px um do outro ainda precisam de espaço na própria tela.

### APA-09 — `pillButton`, `hotkey` e `backdrop`: letra e largura que se ajustam sozinhas
**Gravidade** S2 · **Onde** todas as telas de menu; pior nos idiomas longos **(largura: só pelo código)**
**Causa** `devices.ts:192`: 26 px fixos e rótulo sem limite de largura. `hotkey.ts:88`: selo de 19 px. `backdrop.ts:25`: título de 76 px sem limite. `panel()` não tem margem interna, e cada tela adivinha.
**Proposta** No `pillButton`, `fitInto(t, w - 28, h - 12)` depois do texto e a cada `setText`. No `hotkey`, `fpx(19, 11)`. No `backdrop`, `fitInto(título, W - 160)` e devolver `{ top, bottom }` (área livre), para as telas pararem de usar 230 ou 250 fixos. Em 1280×720 nada muda.

### APA-10 — Dobrável em pé: folga do topo contada duas vezes
**Gravidade** S3 · **Onde** 344×882 e telas mais altas que 2,27:1 · **Evidência** `partida__dobravel-em-pe`, `titulo__dobravel-em-pe`: faixas vazias em cima e embaixo; pela conta, 51 px cada (12% da tela), e ainda `topPad` de 36.
**Causa** `config.ts:80`: altura presa em 2900 un.; a tela pediria 3282.
**Proposta** Teto de 3300. `worldH` já para em 1500; a sobra vai para o painel. Conferir se `TouchPad` não espalha demais (limitar a altura usada a 900 un., encostada embaixo). Se o teto ficar, descontar a faixa: `topPad = max(0, folga − faixa)`.

### APA-11 — Janela 900×860: o corte de 1,1 está certo, mas sobra vazio
**Gravidade** S3 · **Onde** `janela-quadrada`, `tablet-deitado`
**Evidência** 900×860: jogo em 900×506, 58% da janela. Em pé daria 648 de largura e escala 0,51 contra 0,70: letras 28% menores. **Manter 1,1.** O tablet deitado usa 75%. Em `oficina__janela-quadrada` o fundo listrado termina no meio da página, com emenda visível.
**Causa** Deitado a altura é sempre 720 (`config.ts:80`); a Oficina cobre a janela, mas o fundo é do canvas.
**Proposta** Não mexer na altura deitada nesta rodada (as cenas usam y fixo até 690). Oficina: fundo próprio opaco no `.mk`. Trocar o corte só com folga: vira em pé acima de 1,12 e volta a deitado abaixo de 1,08. Ultralarga: sem defeito além das faixas de 320 px.

### APA-12 — O teste de giro contamina a tela seguinte
**Gravidade** S2 (do teste, não do jogo) · **Onde** `scripts/responsivo/auditar.cjs:164`
**Evidência** `giro__vila_provas__cel-deitado` mostra dois painéis, um de cada formato, e a vila já montada em pé, embora devesse ter aberto deitada. `giro__dungeon`, `diario`, `poderes` e `botoes` aparecem perfeitos, embora nenhum código os refaça.
**Causa** Depois da foto o aparelho volta à posição e a tela seguinte abre na hora; o jogo só troca o formato 150 ms depois. A cena pode nascer no formato errado e "acertar" ao girar.
**Proposta** Esperar 600 ms depois de voltar e conferir `VIEW.portrait` antes de abrir a próxima. Repetir o giro também com `tablet-em-pe` e `dobravel-em-pe`. Em `vitoria_vs`, preencher `s.victoryInfo`. `foto` já foi corrigida em `telas.cjs`, mas as fotos de giro são da versão antiga: refazer.

## Ordem sugerida
APA-12 (para a medida valer), APA-01 com APA-02 e APA-03, APA-05, APA-04, APA-06 com APA-07, APA-08 com APA-09, e por fim APA-10 e APA-11.
