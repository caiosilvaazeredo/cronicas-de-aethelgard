# Rodada 1 — prioridades

40 itens: base 7 · menus 8 · explicacoes 8 · hud 6 · mundo 6 · modos 5. `resp-fix-base` roda primeiro, sozinho; os outros cinco vêm
depois, em paralelo. As traduções ficam com o orquestrador (bloco no fim) e não contam nos 40.

**Como ler.** "un." = px do jogo; "px" = px de CSS. Os achados de origem (`achados/`) têm a evidência e as linhas de código: abra-os.
Quando este arquivo e o achado divergirem, **vale este arquivo**. EXP-03 e APA-12 já foram feitos: não mexer.

**Aceite padrão (AP)**, nas telas do item e nos 10 aparelhos, pelo `auditar.cjs`: `letra` 0, `dedo` 0, `cortado` 0, `estouro` 0, e nenhuma
`colisao` que apareça na foto. Meta de projeto: texto de ler 12 px, etiqueta 11, alvo 40 (44 nos botões de jogar). O auditor só acusa abaixo de
11 e 36, então confira os números. `computador` igual à foto da rodada 1, salvo onde o item disser.

**Cuidados gerais**
- `compact()` vale para celular deitado **e para a janela 900×860** (sem toque). Não vale para o tablet deitado (escala 0,80): lá os alvos vêm de
  `tapSize`. Arrumação própria do toque: `wantsTouchControls()`. Texto por aparelho: `inputMode()`.
- Frase nova é chave de tradução: registre em `textos-<dono>.json`, como diz o seu arquivo de agente. Não edite `src/i18n/locales`.
- Setas `↑ ↓ ← →` não existem na fonte do jogo: use `▲ ▼ ◀ ▶` em todo texto que você tocar (EXP-13, MUN-14).
- PULAR, ATACAR, DEFENDER, DEFESA e PEGAR em maiúsculas viram o botão da pessoa só se o texto passar por `say()`.

---

## Contratos

### Publicados por `resp-fix-base` (prontos antes de os outros começarem)

**C1. Giro — `src/ui/relayout.ts`**
```ts
export interface Turns {
  lastData?: object;
  keep?(): object | null;   // o que a pessoa tinha escolhido; null = agora não
  relayout?(): void;        // refaz no lugar, sem reiniciar
}
/** false = alguma cena devolveu null: nada mudou, quem chamou tenta de novo em 300 ms. */
export function relayoutAll(game: Phaser.Game, apply: () => void): boolean;
```
- **Toda cena se refaz**: com `relayout()`, ela é chamada; sem, `restart({ ...lastData, ...keep?.(), turned: true })`.
- `keep()` é perguntado a todas **antes** de `apply()` (que troca `VIEW` e o tamanho do canvas). Com um `null`, o jogo inteiro continua no
  formato antigo, menor mas completo e tocável, até o painel fechar. Assim ninguém fica preso com o botão fora da tela. Use `null` só por
  pouco tempo: animação, prêmio na tela, espera de tecla.
- No `init`, leia `data.turned` numa variável da cena: com ele, sem `fadeIn`, som de entrada, comemoração nem prêmio. A base apaga `turned` de
  `lastData` depois do `create`. Campos que o `keep()` devolve chegam no `data` do `init`.
- Cena sem `lastData` (vila, dungeon, minijogo) que recebe dados no `init` passa a guardá-los.

**C2. Tamanhos — `src/ui/fit.ts`** (o que já existe não muda de assinatura)
```ts
export function worldPx(base: number, zoom: number, min = 12): number; // letra no mundo: conta a escala da tela e o zoom da câmera
export function readMs(text: string, min = 3000, max = 5200, perChar = 60): number; // texto JÁ traduzido; letra japonesa/chinesa vale 2
```

**C3. Texto numa caixa — `src/i18n/index.ts`**
```ts
export function boxTr<T extends Phaser.GameObjects.Text>(t: T, w: number): T;   // uma linha, largura máxima em un.
export function boxGroup(ts: Phaser.GameObjects.Text[], w: number): number;     // lista: todas ficam com a menor letra; devolve a letra em un.
```
- Valem em **todos** os idiomas, inclusive pt-BR, e a cada `setText`. Só encolhem se passar de `w`.
- **Não use `fitInto`, `setScale` nem conta própria de largura no mesmo texto**: encolheria duas vezes. `fitInto` fica para grupos e textos de várias linhas.
- Mudou a letra com `setFontSize`? Chame `boxTr` de novo depois.

**C4. `pillButton`** (mesma assinatura)
- Área de toque mínima de 40 px, já descontando a escala do botão. Só no toque; no máximo 12 px a mais por lado.
- Letra de pelo menos 11 px e rótulo preso a `w - 28` por `boxTr`: **apague os encaixes manuais** do rótulo.
- A tela garante 8 px entre botões vizinhos, e desenho de pelo menos 28 px de altura.
- `export function fitPill(c: Phaser.GameObjects.Container): void` refaz as contas quando a escala muda depois do primeiro quadro.

**C5. `backdrop(scene, title): { top: number; bottom: number }`** — área livre, abaixo do título e acima da margem de baixo. No computador `top` é 100
e nada muda de lugar. Em pé, comece o conteúdo em `top` em vez de 230, 250, 260, 270 ou 300 fixos.

**C6. Entalhe** — `#game` já nasce fora do entalhe. `PORTRAIT.topPad` passa a ser só a folga de 36 px: continue usando, sem somar entalhe. Páginas
HTML usam `var(--st)`, `var(--sr)`, `var(--sb)`, `var(--sl)`, definidas em `:root`.

**C7. Em pé a altura vai de 1700 a 3300 un.** (era 2900). Nada de supor 2050 ou 2770: calcule pela altura.

### Entre os que rodam em paralelo

**C8. Interface da fase** (`hud` publica em `UIScene.ts`; `explicacoes` usa em `GameScene.ts`)
```ts
export interface UiKeep { paused: boolean; confirm: boolean; pauseSel: number; under: boolean }  // under: a ui estava pausada sob as configurações
turnKeep(): UiKeep;                                  // fecha a foto (zoom, filtro e câmera voltam) e devolve o estado
init(data: { game: GameScene; keep?: UiKeep }): void // sem keep = partida nova, zera o estado; com keep = reaplica sem animação
bannerAge(): number;                                 // ms desde a última faixa de abertura; Infinity se não há faixa
```
`GameScene.relayout()`, nesta ordem: pegar a `ui` por `this.scene.get('ui')` (o getter `this.ui` devolve `undefined` com ela pausada),
`turnKeep()`, `setupCamera()`, `scene.stop('ui')`, `scene.launch('ui', { game: this, keep })`, placas e lembrança.

**C9. Tempos** — a faixa de abertura fica `max(ms + 1400, readMs(say(sub)))` (`hud`, em `bannerFace`); quem espera por ela usa a mesma conta
(`explicacoes`). `signText(text, ms)` não muda de assinatura.

**C10. Coop em pé** — MENU em y 112 + topPad, escala 1,3 (`hud`); caixa de vidas em y 212 + topPad (`modos`, `coophud.ts`). As duas cabem em `hudH`.

---

## resp-fix-base

**B1 — Um mecanismo único de giro** · de APA-01, APA-04, MUN-03, MOD-01, EXP-11, MEN-06, MEN-12, MEN-14
Arquivos: `src/ui/relayout.ts` (novo), `main.ts`, teste novo.
- Implementar C1 no lugar da lista de `main.ts:146-152`. Percorrer `getScenes(false)` em `RUNNING` ou `PAUSED`; pular `preload`, `boot`, `fade` e `ui`.
- `game` pausada: chamar `relayout()` na hora. **Outra** cena pausada (menu ou Oficina embaixo do editor): refazer só no `RESUME`; reiniciar agora a
  acordaria por baixo do editor.
- Cena ainda carregando: refazer no `CREATE`, se nasceu com outro tamanho. Troca de tela em andamento (cortina fechada): esperar terminar.
- Enquanto uma cena não tiver `keep`, o padrão é o de hoje (`lastData`). Exceção até O2 ficar pronto: `online` nunca pode receber `restart`.

Aceite: teste de unidade cobre `null`, pausada, carregando e `turned` apagado. `--giro` em `vila,emporio,diario,poderes,botoes,mundo` nos dois celulares:
tudo dentro da tela.

**B2 — Quando reorganizar, e a altura em pé** · de APA-05, APA-10, HUD-14, MUN-12, MOD-13, HUD-02 (parte)
Arquivos: `config.ts`, `main.ts`.
- `computeView()` só calcula e devolve `{ portrait, h, pad }`; `applyView(v)` grava `VIEW` e `PORTRAIT` juntos.
- Refazer se mudou a orientação, ou `h` em mais de 120 un., ou `cssScale()` em mais de 8%. Esperar 150 ms no giro e 400 ms na mesma orientação. Com
  campo de texto em foco, esperar o `blur`.
- Teto da altura: 2900 → 3300. `computeSplit`: painel mínimo 520 → 440.

Aceite: 344×882 sem faixas vazias em cima e embaixo. Em 390×664 ↔ 390×690 nada reinicia. Janela de 1280×720 para 900×506: a letra acompanha.
`touchlayout.test.ts` passa, com um aparelho 344×882 a mais.

**B3 — Entalhe resolvido no `#game`** · de APA-06, APA-07 (parte), MEN-13 (parte)
Arquivos: `index.html`, `config.ts`, `ui/fit.ts`.
- `:root` com `--st/--sr/--sb/--sl` = `env(safe-area-inset-*, 0px)`. `#game { position: fixed }` com `top`, `left` e `right` nas variáveis e `bottom: 0`;
  em pé, `bottom: var(--sb)`. Avisos de saúde (`panel` e `toast`): margem `max(16px, variável)`.
- `gameBox(): { w: number; h: number }` em `config.ts` mede o `#game`; sem elemento ou com tamanho 0, usa a janela (é o caso dos testes).
  `computeView` e `cssScale` passam a usá-la. `topPad` = 36 px, sem o entalhe.

Aceite: com as variáveis forçadas (47 em cima, 34 embaixo), nada do jogo fica nessas faixas em 390×844. O toque acerta o botão certo com a margem.

**B4 — `pillButton` com alvo e letra mínimos; `worldPx` e `readMs`** · de APA-08, APA-09, MUN-07, MOD-10, EXP-01, MEN-*
Arquivos: `ui/devices.ts`, `ui/fit.ts`, `fit.test.ts`.
- C2 e C4. A escala é aplicada depois da criação: faça a conta no primeiro `PRE_RENDER`, atualizando o retângulo do `hitArea` (é ele que o auditor mede).
  A letra cresce até 1,6× a base, sem passar da altura útil. O quique ao apertar não pode refazer a conta.

Aceite: `titulo`, `mundo`, `mapa_mare` e `vila` sem `dedo` por causa de `pillButton`. `computador` idêntico.

**B5 — `backdrop` e selo de tecla que se ajustam** · de APA-09, MEN-13
Arquivos: `ui/backdrop.ts`, `ui/hotkey.ts`.
- C5. Título em pé em `max(130, topPad + 50)`, preso a `W - 160` com `boxTr`. Selo com `fpx(19, 11)` e caixa refeita pela letra.

Aceite: títulos em alemão e russo dentro da tela nos 10 aparelhos; selo de 11 px na janela 900×860.

**B6 — Encaixe de texto pela caixa; quebra em japonês e chinês** · de IDI-01, IDI-02, IDI-10
Arquivo: `i18n/index.ts`, `i18n-runtime.test.ts`.
- C3. `hookText` sai cedo em pt-BR: instale o gancho também lá, só para textos com caixa. `boxTr` corrige o que o construtor já encolheu.
- Texto sem caixa: piso `max(base × 0,58, min(base, 11 / cssScale()))`.
- Interceptar `setWordWrapWidth` para instalar `cjkWrap` antes de chamar o original.
- `cjkWrap` por blocos: palavra latina, número e `[TECLA]` não se partem; abertura (`「『（【`) não fica no fim da linha; a pontuação que hoje passa da
  largura desconta uma letra do limite (IDI-12).

Aceite: testes com 46 letras japonesas e largura dada depois (2 linhas ou mais) e com `[SHIFT]` no fim da linha. ÜBERSPRINGEN em `historia` com 11 px ou mais.

**B7 — Moldes de tradução** · de IDI-04 (parte), IDI-05
Arquivo: `i18n/index.ts` e o mesmo teste.
- Moldes com `i` (JOGADOR 1 acha "Jogador {0}"). Em `one()`, recusar o molde quando um pedaço capturado tem ` · ` ou ` — ` e o molde não tem.

Aceite: teste com "descrição. · 0/10 fases vencidas (meta: 10 fases)" em japonês, na ordem certa. Todos os testes de i18n passam.

---

## resp-fix-menus

**M1 — Título** · MEN-01, MEN-05, MEN-13 · `MenuScene.ts`
- INSTALAR e SAIR: deitado em (W-120, 272); em pé em (W-190, HH-110), par do EDITOR. Simular `beforeinstallprompt`.
- Em pé: logo em `max(500, 250 + topPad + 190, HH × 0,22)`; VOLUME e MÚSICA com escala 1,75. A dica "Enter · Espaço…" some no toque; no teclado `Enter: jogar`,
  no controle `A: jogar`.
- Apagar os encaixes manuais de VOLUME, MÚSICA e idioma (C4).

Aceite: AP; nenhum botão a menos de 8 px de outro nos 10 aparelhos, com INSTALAR na tela.

**M2 — Lista de modos** · MEN-02, MEN-03, EXP-14, MEN-05 · `MenuScene.ts`
- Toque deitado: grade 2×4, botões de 560×80, passo 92, primeira linha em y 250, logo menor em y 90. Toque em pé: botões com fundo a partir de y 520, passo
  `min(tapSize(90, 44), (HH - 780) / 8)`. FASE abaixo da última opção, ajuda abaixo da FASE. Agir no `pointerup`.
- `◀ VOLTAR` (ESC / B) no toque: deitado (120, 50); em pé (190, 110 + topPad), escala 1,75. Leva ao título.
- Ajuda: uma frase, a da opção marcada, trocada em `select()`: as oito de EXP-14. No toque, sem opção marcada, a de HISTÓRIA.
- `keep()`: `{ stage, level, index }`.

Aceite: AP em `modos`; opções com 40 px ou mais (44 em pé) e sem sobreposição. No toque dá para ir do título a `modos` e voltar.

**M3 — Configurações** · MEN-04, MEN-08, MEN-09, MEN-05, EXP-14 · `SettingsScene.ts`
- `compact()`: duas colunas na linha. À esquerda rótulo 24 e ajuda `fpx(14)`, largura 480, até 2 linhas; à direita o controle, 360×77. Slider vira `− valor +` com
  botões de 77. No tablet deitado, alvos por `tapSize`.
- Em pé: rótulo com teto de 56 un. e `boxTr(pw - 60)`; ajuda em `rotulo.y + rotulo.height + 4`. Com HH < 1900, os três botões de baixo numa linha (escala 1,2;
  360 + 360 + 276) e `free` recalculado.
- Encurtar: "Botões: opacidade", "Botões: tamanho", "Cronômetro e fantasma do recorde.", "Falas, placas e lembranças maiores." e toda ajuda acima de 2 linhas em 667×375.
- Sem dica de teclas no toque; no teclado e no controle, só as daquele aparelho. `keep()`: `{ row }`. A aba já é guardada.
- Computador: só subir o valor do slider para dentro do painel.

Aceite: AP em `config_0` a `config_4` e **também na aba AJUDA**. Giro com as configurações abertas pela pausa: VOLTAR reabre a pausa.

**M4 — Escolha de controle** · MEN-10, MEN-14, MEN-05, EXP-14, IDI-12 (parte) · `ControlsScene.ts`
- Setas grandes em ±212, dentro do painel (muda no computador: é defeito apontado). `compact()`: placa do nome com 77 un.; setas e ✎ com `tapSize(40)`, dividindo pela
  escala do painel.
- Bandeja: `boxTr(…, 140)` e `fpx(15, 11)`; no toque, só o que está ligado. Com 1 jogador em pé, painel maior para usar a altura.
- Dica: toque `Toque em ◀ ▶ para trocar. ✎ muda o nome.` · teclado e controle `Controle não aparece? Aperte um botão nele.`
- `keep()`: `{ devices: [...choice] }`.

Aceite: AP em `controles` e `controles_vs`; ▶ do P1 e ◀ do P2 a 8 px ou mais. Girar mantém a troca e o nome.

**M5 — Saves** · MEN-11, MEN-05, IDI-03 (espaço) · `SlotsScene.ts`
- `compact()`: cartão de 460 de altura, "Escolha a dificuldade:" a 23, botões de 330×77 com nome (24) e regra (23) dentro. Em pé: `fpx(18)`.
- Regras curtas: "10 vidas", "6 vidas", "3 vidas · tudo mata". Dica de teclas só fora do toque. Data do save com 11 px ou mais.

Aceite: AP em `saves`, com os 3 vazios e com 1 preenchido (criar no teste), antes e depois de tocar em APAGAR, em pt-BR e russo.

**M6 — Trocar botões** · MEN-06, IDI-04 (ESPAÇO) · `RemapScene.ts`
- Setas com `tapSize(56)`. Em pé: teto da linha 170 e `fpx(40)`. Toque deitado: 2 colunas de 5, linhas de 84, painel de 1160.
- Sem `hasKeyboard()`, abrir em Controle; sem controle também, `Conecte um teclado ou controle`. Usar `tr(keyName(c))` (`:202`). Linhas com `boxGroup`.
- `keep()`: `{ t, row }`; `null` enquanto espera a tecla.

Aceite: AP em `botoes`; em alemão, todas as linhas com a mesma letra.

**M7 — Idioma** · MEN-07, MEN-14 · `LanguageScene.ts`
- Em pé: 2 colunas de 580, passo `min(180, (HH - 480) / 6)`, letra 48, início em `top` (C5). Toque deitado: passo 84, altura 77, último centro em y 570.
  `◀  VOLTAR` em pé com escala 1,8. `keep()`: `{ sel }`.

Aceite: AP em `idioma`; 12 idiomas visíveis nos 10 aparelhos.

**M8 — Créditos** · MEN-12 · `CreditsScene.ts`
- Aviso com `fpx(15)` e contorno 5, por `inputMode()`: `Toque para pular` / `Qualquer tecla para pular` / `Qualquer botão para pular`.
- Final: botão `PULAR` no canto e `Segure para acelerar` no toque. `keep()` no final: a altura da rolagem.

Aceite: AP em `creditos`; no final, o toque sai da tela pelo PULAR. Girar não volta a rolagem ao começo.

---

## resp-fix-explicacoes

**E1 — Placas e balões que se leem** · EXP-05, IDI-08, EXP-13 · `game/level.ts`, `game/coopLevels.ts`, `game/speech.ts`
- Letra da placa: maior entre `textPx(14)` e `worldPx(14, zoom)`, teto 31. Largura máxima 300 un., com quebra automática de segurança. `redrawSigns()` público
  refaz o desenho **sem mudar a posição nem as listas** (`signXs`, `signSpots`), senão a galeria escura ganha luz dobrada.
- Balão de fala: o mesmo com base 17, nome com `worldPx(15, zoom, 11)`; a largura cresce junto, até 90% do que a câmera mostra.
- Frases: as tabelas de EXP-05 (fases e coop) entram **todas, como estão**. Limite antes da troca de botão: 3 linhas de 21 letras.

Aceite: `placa`, `aviso_placa` e a placa de `coop_partida` com 12 px ou mais. Teste: toda placa de `LEVELS` e do coop dentro do limite. Nenhuma placa sobre porta ou
sobre o herói no nascimento.

**E2 — Aberturas e avisos com tempo de ler** · EXP-06, EXP-09 (parte), MOD-09, IDI-01 (item 5) · `level.ts`, `abilities.ts`, `upgrades.ts`, `GameScene.ts`
- Frases: a tabela de aberturas de EXP-06 e os cinco `how` entram como estão. Nenhuma abertura acima de 84 letras. Encurtar também os `how` de `upgrades.ts` acima de 80
  (Poderes mostra 2 linhas).
- Tempos por C9: `beatBusyUntil` (`:775`), habilidades emprestadas (`:612`: a primeira depois da abertura, passo = tempo da frase + 600), placa do gatilho (`:4010`: `readMs(text)`).
- `coopSpeak`: com `bannerAge()` abaixo de 2500, atrasar a fala o que falta; depois, `clearBanner()`. Só texto: a partida não espera.
- Aviso ao se transformar (`:3609`): `say()`, `worldPx(16, zoom)`, `readMs(…, 1800)` e as três frases de EXP-09. Em `:1093`, `setFontSize` antes de `setText`.

Aceite: teste de que toda abertura cabe em 84 letras. Em `coop_partida` em pé, abertura e fala nunca juntas. O herói anda durante a abertura, como hoje.

**E3 — Tela de carregamento** · EXP-08, EXP-11 (parte) · `LoadingScene.ts`, `ui/loading.ts`, `data/tips.ts`
- As frases de EXP-08 entram como estão; a da RESERVA muda por aparelho. Texto por `say()` com o controle de `data.devices[0]` quando há 1 jogador.
- Duração `readMs(dica, 3200, 4200, 50)`: **no máximo 1 s a mais que hoje**, e pular continua valendo após 0,5 s. No carregamento inicial, trocar a dica após
  `readMs(dica, 4200, 5200)`, sem segurar a carga.
- Letras com `fpx`; aviso por `inputMode()` (EXP-08). Cena `flight`: altura −100/−70 deitado. `keep()`: dica atual e tempo que falta.

Aceite: AP em `carregando`; nenhum desenho sobre o nome da fase. Teste: toda dica com até 84 letras. Girar não recomeça a barra.

**E4 — Como jogar: arrumação** · EXP-01, EXP-07 · `HowToScene.ts`
- Deitado com 1 jogador em `compact()`: painel de 1100×300, desenho à esquerda, legenda em 2 colunas de 3; regras em caixa de 1200, 3 colunas, até 2 linhas. Com 2: legenda em
  2 colunas de 3 (passo 245), teclado menor.
- Em pé: **empilhar pela altura medida**: `top` (C5), painel, 24, painel, 32, regras em 1 coluna × 6 linhas (letra 40 a 48, linha 120 a 150), botões. Cada painel até 30% da altura
  útil. Se não couber no tablet em pé, regras em 2 colunas × 3. Margem dos ícones: 70.

Aceite: AP nas cinco `comojogar_*`, em pt-BR, alemão e japonês. Título visível e nada encostado.

**E5 — Como jogar: conteúdo certo** · EXP-09, EXP-10, EXP-13, IDI-12 (parte) · `HowToScene.ts`, `game/buttons.ts`
- As seis regras, os rodapés e os textos de gestos (toque e mouse) de EXP-10 entram como estão; com 1 jogador, por `say()`.
- Etiquetas das teclas vindas de `actionKey(d, ação)`; Predefinição 1 mostra `W  Esp`. A tecla trocada também acende no desenho; tecla que não está no desenho aparece só na
  etiqueta. `buttons.ts:36`: `▲`.
- Celular desenhado **nesta cena** com `touchLayout()` e os nomes dos botões, em pé quando o aparelho está em pé. `phoneArt` não muda (a escolha de controle o usa).

Aceite: com PULAR trocado para outra tecla, a tela mostra a nova. O desenho tem os 7 botões. Nenhuma etiqueta passa do seu fundo.

**E6 — Girar no meio da fase; câmera do versus em pé; lembrança** · APA-02, APA-03, HUD-01, HUD-02, HUD-03, EXP-02 · `GameScene.ts`
- `relayout()` por C8. Funciona com a fase pausada, com foto aberta e com as configurações por cima.
- `halfView` = `min(W/2, W / viewZoom / 2)`: conserta `cameraTarget` e `goScreen` de uma vez. Dividido com zoom abaixo de 1: `setViewport` de largura `W × zoom`,
  centrado, nas duas câmeras. Conferir o corte do cenário (`recull`).
- Lembrança: título em `h/2 - 0,26 × h / cam.zoom` com 11 px ou mais, texto 22 abaixo da base do título; guardar texto e tempo que falta e redesenhar no giro.
- Não muda onde se anda, se nasce nem o online.

Aceite: `--giro` em `pausa,foto,partida,chefe,derrota,lembranca,aviso_placa` nos dois celulares e no tablet em pé: vidas, barra, botões e textos continuam. `partida_vs` em
320×568 e 768×1024 sem faixa escura dentro do mundo.

**E7 — Dica do voo** · EXP-04, HUD-08 · `game/shmup.ts`
- Três linhas por controle, as de EXP-04, com `say()` no teclado e no controle; a terceira só se a montaria grita. Letra `fpx(18)` dividida pelo zoom.
- HUD no alto (toque deitado): abaixo do retrato e das vidas, y ≥ 150, à esquerda. Em pé: colada no pé da faixa do mundo. Computador: lugar de hoje.
- Começa depois da abertura (C9) e fica `readMs`.

Aceite: em `fala` e `voo`, a dica inteira à vista, sem tocar retrato, vidas, montaria ou botões, nos 10 aparelhos.

**E8 — História e memória** · EXP-11, EXP-12, EXP-09 (parte), IDI-01 · `StoryScene.ts`, `MemoryScene.ts`
- Em pé: PULAR e PRÓXIMO lado a lado abaixo da caixa, 44 px de altura, texto na largura toda. Deitado: 40 px e 12 px entre eles. No toque, sem o ▼.
- `keep()`: `{ line, chose, ending }`; volta na mesma fala, já escrita, com a lista da escolha final aberta se estava.
- Fala por `say()`, com `setButtonDevice()` no `init` quando há 1 jogador; com 2, limpar.

Aceite: AP em `historia` e `memoria`, também com "Tamanho do texto" 125% e em alemão. Girar na fala 5 continua na 5.

---

## resp-fix-hud

**H1 — A interface sobrevive ao giro** · APA-02, APA-03, HUD-01, HUD-03 · `UIScene.ts`
- C8. Os próprios métodos guardam o último estado: `setLives`, `setHearts`, `showBossBar`/`2`, `setBossHp`/`2`, `showGoalFail` com `hold` 0, `choose` (com a promessa em aberto),
  `setVillageInfo`, `signText` com o tempo que falta. `hideBossBar` limpa. Nenhum chamador muda.
- Reaplicar no fim do `create()`, nos dois caminhos (o dividido sai antes, em `:145`), sem animação, som nem música do chefe. Reabrir a pausa sem pausar de novo. Com `under`,
  pausar a `ui` no fim, para o `resume('ui')` das configurações valer.
- Partida nova zera tudo: a cena é a mesma instância.

Aceite: o de E6. REINICIAR FASE depois de girar não traz barra nem derrota antigas. A escolha dos Príncipes girada ainda responde.

**H2 — Pausa e MENU** · HUD-05, HUD-06 · `UIScene.ts`, `Hud.ts`
- `rh = tapSize(base, 44) + 12`, limitado deitado a `(700 - 130) / linhas`; em pé `pw` 1080 e letra `fpx(40, 14)`. REINICIAR e SAIR agem no `pointerup`, só se o toque começou
  na mesma linha.
- MENU no toque: deitado escala 0,95 em y 668; em pé 1,6, com a folga de `placeLives` de 96 para 120; dividido 1,5; coop em pé conforme C10.

Aceite: AP em `pausa`; MENU com 40 px ou mais e a 8 px da borda. Nenhum toque em CONTINUAR reinicia a fase. Desafio sem fim (7 linhas) cabe em 667×375.

**H3 — Botões de jogar** · HUD-07, MOD-08, IDI-07 (caixa) · `game/touch.ts`, `controls.test.ts`
- `LANDSCAPE_HALF`: left 56,660,44 · right 160,660,44 · crouch 108,560,42 · guard 212,560,42 · jump 264,660,46 · pick 316,560,42 · attack 374,660,50.
- `LANDSCAPE_COOP`: crouch 110,584,34 · guard 232,560,34 · pick 384,562,36 · pass 494,584,36; o resto fica. As duas listas já foram conferidas com a folga de 14.
- Letra `max(r × 0,42, legible(13, 11))` com contorno de 4 e `boxTr(1,6 × r)`. Atualizar as posições esperadas em `controls.test.ts:326-333`: é mudança pedida.

Aceite: `touchlayout.test.ts` e `controls.test.ts` passam. Em `partida_vs` deitado nenhum botão acima de y 510. Letras com 11 px ou mais em pt-BR.

**H4 — Letras do HUD e caixa RESERVA** · HUD-10, HUD-11, HUD-12 · `Hud.ts`, `UIScene.ts`
- `fpx(base, 11)` em nome, vidas e RESERVA. Em pé, disco, nome e vidas maiores juntos.
- RESERVA no toque: `rs` 5 deitado e 7 em pé, área `tapSize(size, 44)`, etiqueta **embaixo** da caixa (em cima sairia da tela). Se não couber em 11 px, um desenho no lugar da palavra.
  Refazer `placeLives`.
- Dividido: caixa `rs` 6 em x 620 a 700, girada no P2, com `setReserve` indo para h1 e h2 e o toque soltando o item.

Aceite: AP em `partida` e `partida_vs`. No versus em pé, guardar e soltar um item pelos dois lados. Caixa não toca MENU, vidas nem barra do chefe.

**H5 — Faixas, barra do chefe e derrota** · HUD-09, HUD-10, HUD-14, EXP-06 (parte) · `UIScene.ts`
- Tempo por C9; `bannerAge()`; `signText` chama `clearBanner()`. Dar a largura ao texto pelo estilo, na criação.
- Frase da faixa `fpx(24)`, motivo da derrota `fpx(26)` com quebra de linha e faixa com a altura do texto. Em pé no voo: título em `hudH + 90`, frase abaixo dele.
- Barra do chefe: em pé `y = hudH + 56` (e a segunda em `hudH + 150`), sem somar `topPad` de novo; toque deitado, centro em W/2 + 90 e disco do retrato em x 74. Nome e marcas
  com `fpx(base, 11)`.

Aceite: AP em `faixa,chefe,derrota,voo`; em pé a frase não cobre a montaria. Placa e abertura nunca juntas. Teste a faixa em japonês com uma abertura real.

**H6 — Modo foto e vitória do versus** · HUD-04, HUD-13, IDI-12 (parte) · `UIScene.ts`
- Foto em pé: duas fileiras (− + FILTRO; SALVAR FOTO, ◀ VOLTAR), altura `tapSize(58, 44)`; limite do arrasto pela altura nova. Teclas só fora do toque; no toque `Arraste para mover`.
- Vitória no dividido: JOGAR DE NOVO e MENU lado a lado com escala 2, REPLAY na segunda fileira, centrados no painel; cabe em 440 un.

Aceite: AP em `foto` e `vitoria_vs`, em pt-BR e alemão. A foto salva não traz botões.

---

## resp-fix-mundo

**W1 — Painéis da vila** · MUN-01, MUN-08 · `VillageScene.ts`
- `listPanel`: `rowH = min(300, (HH - hudH - 40 - head - foot) / n)` e letra proporcional à linha; no tablet em pé `k` 1,6 e descrição em 1 linha. Se a descrição não der 12 px,
  paginar como nas provas. SAIR sempre à vista.
- `compact()`: painel até 1240 un., 3 ou 4 linhas por página, descrição `fpx(16)`, sem subtítulo quando ele repete a direita. As provas seguem as mesmas contas.

Aceite: AP em `vila_ferreiro,vila_provas,vila_dungeons,vila_fala`, mais 820×1180. Nada interativo abaixo de `VIEW.h - 8 / escala`.

**W2 — Empório** · MUN-01, MUN-05, MUN-10, MUN-12, EXP-14 · `ShopScene.ts`
- HH - topPad < 2050: cena 1,0, `gy` = topPad + 430, cartas 1,3. Nos outros em pé, painel ancorado em HH - 60. 3 colunas em 320 e 344.
- `compact()`: 7 cartas em 4+3 com balcão mais baixo; se não couber, carta só com ícone e preço e o nome no painel.
- Carta trancada: cadeado e "1 rei"/"3 reis"; a frase inteira no painel. `fpx(base, 11)` em nome e preço, `fpx(base)` em descrição e lousa; preço 6 un. mais alto (também no computador).
- Dica: some no toque; teclado `◀ ▶ escolhe  ·  Enter compra`; controle `◀ ▶ escolhe  ·  A compra`. `keep()`: `{ sel }`.

Aceite: AP em `emporio`; COMPRAR à vista nos 10 aparelhos e em 820×1180. Girar mantém a carta.

**W3 — Diário** · MUN-02, MUN-04, MUN-10, MUN-12, EXP-14 · `JournalScene.ts`
- Páginas em vez de letra miúda. `compact()`: conquistas 2×6, sonhos 4 ou 5 por página, letra 22 a 23. Celular em pé: conquistas em 1 coluna, sonhos 5 por página com letra 39.
- HH < 2000: memórias de 100 un., mundos em 1 linha de 60 a 28 un., sonhos com letra 22, conquistas em 3 colunas. Tirar os mínimos fixos; a sobra vira letra e linha.
- Cartão empilha título e descrição pela altura medida (conserta o computador). Página à vista (`2/3`), com ◀ ▶ tocáveis.
- Dica: toque `Toque numa memória para rever.` · teclado `▲ ▼ escolhe  ·  Enter revê` · controle `▲ ▼ escolhe  ·  A revê`. Dica em y 622. `keep()`: página, subpágina e memória marcada.

Aceite: AP em `diario,diario_2,diario_3`, com o progresso cheio (modo livre). Todas as conquistas e sonhos alcançáveis pelo toque, teclado e controle.

**W4 — Mundo e mapa de fases** · MUN-06, MUN-07, MUN-10, MUN-11, MUN-12, APA-04, IDI-04 (LIVRE) · `WorldScene.ts`, `MapScene.ts`
- Placas com `worldPx(base, cam.zoom, 11)`; no celular, nome só da fase atual e das vizinhas. Nó com 40 px de alvo.
- Painel em pé: título 46, texto 39 a 48; no mapa, 340 un. de altura, com a sobra distribuída. Botões do alto: escala 1,1 deitado e 2,0 a 2,3 em pé, numa linha, rótulos curtos (`VILA · 300`).
- Anel da área abaixo da placa (camada 10,5). Título do mundo com `boxTr`, entre 200 e 940.
- Sem teclas no resumo da fase; toque `Toque numa fase para ir até ela`. "LIVRE" e o nome da área traduzidos à parte (`MapScene.ts:966`).
- `keep()`: mapa `{ level: fase atual, justCompleted: undefined }`; mundo `{ area, region, cleared: undefined }`; `null` durante a comemoração.

Aceite: AP em `mundo,mapa_prologo,mapa_mare`, em pt-BR, alemão e japonês. Girar não repete selo nem comemoração.

**W5 — Vila e pega-ovelha** · MUN-03, MUN-08, MUN-10, MUN-11, MUN-13 · `VillageScene.ts`, `MinigameScene.ts`
- Cabeçalho: em pé, título na 2ª linha, ao lado do ouro, com 50 un.; XP `fpx(13, 11)`. Placas dos lugares acima do telhado no toque deitado. Dica da vila só se sobrar mais de 760 un. abaixo.
- Balão do lugar por aparelho: `USAR · Empório` / `E · Empório` / `A · Empório`; as outras dicas também.
- Pega-ovelha: placar com origem no topo em y 62; em pé, `playTop` = fim do texto + 24; a instrução some após `readMs` ou no primeiro movimento.
- `keep()`: vila `{ heroX, painel e linha abertos }`; minijogo tempo e pontos, `null` depois do prêmio.

Aceite: AP em `vila,minijogo`. Girar com o Ferreiro aberto o reabre na mesma linha. Girar no minijogo mantém o tempo e não paga duas vezes.

**W6 — Dungeon** · MUN-09, MUN-10, MUN-03 · `DungeonScene.ts`
- `R = min(60, passo × 0,36)`, toque `min(2,4 R, passo)`; 2 ou 3 salas abrem até x 140 e 1140. Nome da sala no rodapé (`Baú · toque de novo para ir`). Mapa 60 un. mais baixo;
  corações e ouro numa linha.
- Dica por aparelho; toque `Toque na próxima sala`. `keep()`: `{ choice }`; `null` com painel, dado ou `busy`.

Aceite: AP em `dungeon,dungeon_sair,dungeon_dados`; nenhum disco toca outro. Girar com o prêmio na tela não o perde nem repete.

---

## resp-fix-modos

**O1 — Poderes do duelo** · MOD-01, MOD-02, MOD-03, EXP-14, IDI-04 (JOGADOR) · `LoadoutScene.ts`
- Toque deitado: por jogador, 2 colunas × 5, célula 265×78, letra `fpx(17, 11)` em até 2 linhas, lista de y 162 a 552. Em pé: `rowH = clamp((HH - 836) / 10, 80, 150)`, letra
  `fpx(23, 11)`. No tablet deitado, alvos por `tapSize`.
- Descrição `fpx(16)` ou `fpx(26)`, 2 linhas, do **último** que mexeu, com o nome na cor dele. Os textos dos poderes são de E2.
- Dica: toque `Toque para marcar até 3`, só enquanto ninguém marcou. Teclado `P1: W/S e E  ·  P2: ▲/▼ e .  ·  Enter: lutar` (com CPU, trocar o P2 por `D: nível da CPU`). Controle: ▲▼, A, Y, X, START.
- `tr(defaultName(pi)).toUpperCase()`. `keep()`: `picks`, `cursor`, `test`.

Aceite: AP em `poderes` (linhas de 36 px em 320×568 são o limite aceito), também em alemão e russo. Girar mantém as escolhas.

**O2 — Online** · MOD-01, MOD-06, MOD-13 (parte) · `OnlineScene.ts`
- `relayout()` que refaz fundo e etapa mantendo `room`, `match`, `code`, `mode`, fase, dificuldade e o texto de status. **Nunca `restart`**: o `shutdown` fecha a sala. Repor COMEÇAR
  com o amigo já ligado e `joined()` no convidado. Não duplicar os ouvintes de teclado.
- Código: uma `zone` por letra, do tamanho do passo da grade (`rh` 160 em pé), com tecla de fundo discreta no toque.
- Em pé, começar em ~22% da altura. Sala de quem criou: linhas modo, fase e dificuldade com 40 px.

Aceite: AP em `online,online_codigo`. Com `?online=local` em duas abas: girar na sala, com e sem o amigo, e ainda começar a partida.

**O3 — Coop fora da partida** · MOD-01, MOD-05, MOD-10, MOD-13, MOD-14, EXP-14 · `CoopScene.ts`
- Dupla: zona `tapSize(60, 44)` por seta, desenho `fpx(30, 18)`; em pé `dy` = `colH - 130`, `colH = HH - 1000` e personagem em escala 4 quando passar de 1300.
- Frases curtas de MOD-10; esconder "Botões virtuais" no toque. `fpx(base)` nos textos de ler, `fpx(base, 11)` nas etiquetas. PULAR com escala 1 deitado e 1,7 em pé.
- Mapa: `midY` 288 no computador (defeito apontado), 262 no celular deitado, `HH × 0,30` em pé com painel de 420 e nós 1,3×. História em pé: caixa de 620, fala com 52 un., retratos maiores.
- `keep()`: controles, troca de personagem, dificuldade, fase em foco e a frase da conversa.

Aceite: AP em `coop_historia,coop_dupla,coop_mapa`, também em alemão. Girar em cada etapa não perde nada.

**O4 — HUD do coop** · MOD-08, HUD-14 · `ui/coophud.ts`
- Vidas em pé por C10. `bossY` e `waitY` sem somar `topPad` de novo (`hudH` já o inclui). Avisos com `fpx(base)`, nomes e etiquetas com `fpx(base, 11)`, presos à largura.

Aceite: AP em `coop_partida`, com a barra do troll na tela, em pé e deitado: nada sobre MENU, barra ou vidas.

**O5 — Oficina, editor e caixa de nome (CSS)** · MOD-04, MOD-07, MOD-11, MOD-12, APA-07, APA-11 (parte) · `MakerScene.ts`, `editor/editor.ts`, `game/names.ts`
- Até 560 px: barra e abas quebram linha, CRIAR FASE em 100%, os outros em 40%, abas em 30%.
- Janelas: rodapé `sticky`, `92vh` e depois `92dvh`, área visível por `visualViewport`; no toque não focar o nome; deitado baixo com 5 colunas de estilos (CSS de MOD-07).
- `pointer: coarse`: alvos de 40 px na Oficina, 36 no editor. Editor deitado baixo com a biblioteca à esquerda; ✕ e ▶ `sticky` à direita (CSS de MOD-11).
- Entalhe com as variáveis de C6: `max(16px, …)` em `.mk`, `.mk-modal` e na caixa de nome, também dentro da regra de 560; no `.ed`, sem o mínimo. Fundo opaco próprio no `.mk`.
- `maker`: `relayout()` que só refaz o `backdrop`, sem apagar texto digitado.

Aceite: AP em `oficina*`, também em francês e russo em 320×568: nenhum botão cortado. CANCELAR e CRIAR visíveis em 667×375 e com a altura reduzida a 200 (teclado aberto). No `editor`, ✕ sempre à vista e fase com 150 px ou mais em 667×375; o resto do editor fica fora do AP.

---

## Orquestrador (traduções e teste)

Fazer **depois** dos `textos-*.json`; as frases novas mudam as chaves.

| Origem | O que fazer | Pede código de |
|---|---|---|
| IDI-09 | Teste: mesmas chaves de `en.json` em todos os idiomas, menos pt-PT (exceções `AD ←→` e `IDIOMA · LANGUAGE`; a primeira some com E5); toda placa, abertura, dica e regra tem chave. pt-PT ganha só o que muda (SALTAR, APANHAR) | — |
| IDI-08 | Placas novas em 3 linhas de 21 letras (12 em ja e zh-CN), com teste nos 12 idiomas | explicacoes (E1) |
| IDI-03 | `APAGAR MESMO?` curto em 10 idiomas | menus (M5) |
| IDI-04 | Conferir JOGADOR, LIVRE e ESPAÇO traduzidos | base (B7), modos (O1), mundo (W4), menus (M6) |
| IDI-05 | Conferir o painel do mundo em japonês | base (B7) |
| IDI-06 | As 8 chaves curtas de de, ru, pl e tr | base (B4, B6) |
| IDI-07 | `PULA`, `TIRO`, `USAR` novos; a dica do voo cita o mesmo nome | hud (H3), explicacoes (E7) |
| IDI-12 | Bandeja: `パッド1`, `パッド2`, `指／マウス`; gestos com até 24 letras (`Zweiter Finger: decken`) | menus (M4), explicacoes (E5), hud (H6) |

As traduções das aberturas e dicas também seguem a conta de tempo: até ~85 letras; em ja e zh-CN, até ~42.
No fim, `ALL=1 node scripts/i18n/check.cjs de` e `ja` sem falta.
Na auditoria de depois, acrescentar: `--giro` também em `tablet-em-pe` e `dobravel-em-pe`, aba AJUDA, save preenchido, INSTALAR na tela e sala online de quem criou.

---

## Backlog (fora da rodada 1)

| Origem | O que ficou | Motivo |
|---|---|---|
| IDI-11 | Negrito e mínimo de 12 px nas etiquetas em ja e zh-CN; Lilita One só no título | S3; precisa de aparelho real, a fonte do teste não é a do celular |
| APA-11 | Corte entre deitado e em pé com folga (1,12 / 1,08) | S3; mexe na mesma conta de B2, melhor depois de ela assentar |
| APA-11 | Altura deitada acima de 720 em janela quadrada e tablet deitado | S3; as cenas usam y fixo até 690, seria refazer todas |
| MOD-11 | Editor com alvos de 40 px em tudo | Decisão do dono: no celular basta abrir, ler e tocar |

## Descartados

- HUD-08 em x 330, y 60: vale a posição de EXP-04, abaixo do retrato; nome longo ou muitas vidas passariam por cima. O achado entra em E7.
- MOD-08, caixa de vidas do coop em y 240: sairia 32 un. da faixa do HUD para cima do mundo. Trocado por C10.
- EXP-08, dica por até 5 s: alongaria todo carregamento em quase 2 s. Ficou em 4,2 s com frases curtas.
- APA-09, `fitInto` no rótulo do botão: encolheria duas vezes com IDI-01. Trocado por `boxTr`.
- APA-01, girar com painel aberto e esperar já no formato novo: o botão do painel ficaria fora da tela. Trocado pela espera no formato antigo (C1).
- `relayout` apagar a vitória do versus: efeito do teste, já derrubado em APA.
