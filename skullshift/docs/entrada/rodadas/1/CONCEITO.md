# Rodada 1: conceito da entrada do jogo

Feito a partir de `CRITERIOS.md`, dos seis achados, das pranchas e do código. Nada aqui foi jogado nem medido em tela: as medidas
são de projeto, e cada construtor confere na foto. Tudo em px do jogo (largura 1280). "Compacto" = `compact()`.

## 1. A ideia

1. **Tudo acontece na mesma ilha.** Título, modos, saves, controle e como jogar usam o cenário do título ao fundo, com cartões da
   família da loja e uma única ação amarela por tela.
2. **O jogo mostra em vez de explicar.** O controle em uso é reconhecido, e a caveira faz cada ação ao lado da tecla de verdade.
3. **Só se pergunta o que ainda não se sabe.** Quem volta não passa por controle nem por como jogar.

| Quem (ações até sair da entrada) | Hoje | Depois |
|---|---|---|
| Novo na história | JOGAR, HISTÓRIA, dificuldade, CONFIRMAR, JOGAR = 5 | JOGAR, HISTÓRIA, PADRÃO, JOGAR = **4**, com uma decisão |
| Já jogou | JOGAR, HISTÓRIA, CONTINUAR, CONFIRMAR, JOGAR = 5 | JOGAR, HISTÓRIA, CONTINUAR = **3** |
| Versus, da 2ª vez em diante | JOGAR, VERSUS, CONFIRMAR, JOGAR, LUTAR = 5 | JOGAR, VERSUS, CONFIRMAR, LUTAR = **4**, com a FASE à vista |

**Três momentos de capricho, e só três:**
- **Trocar de aparelho:** o cartão escolhido sobe e o desenho "acorda" (uma tecla ou botão afunda uma vez).
- **PEGAR:** em como jogar, a caveira encosta no osso, some na fumaça e vira Gnoll.
- **Você manda:** em como jogar, apertar a tecla da ação (ou tocar no cartão) faz a caveira executá-la na hora.

### O caminho e os dados entre cenas

```
menu {title} -> menu {modes}
  HISTÓRIA -> slots -> CONTINUAR ---------------------------> village | map {area:'prologo'}
                    -> dificuldade -> howto {story} --JOGAR--> map {area:'prologo'}
                    -> CONTROLE    -> controls {from:'slots'}  --PRONTO/VOLTAR--> slots
                    -> COMO JOGAR  -> howto    {from:'slots'}  --PRONTO/VOLTAR--> slots
  VERSUS   -> controls {versus} -> [howto só na 1ª vez] -> loadout (escolhe a FASE) -> loading
  LIVRE    -> controls {story} -> howto -> world            (igual a hoje)
  COOP, ONLINE, OFICINA, EDITOR                             (iguais a hoje)
```

- `controls` e `howto` ganham `from?: 'slots' | 'controls' | 'howto'` em `lastData` (sobrevive ao giro). **Sem `from`, abrem e seguem
  como hoje**: as capturas de `telas.cjs` entram direto e não podem ser puladas. Quem pula é a tela anterior.
- Ao continuar, `SlotsScene` faz, nesta ordem: `useSlot(n)`; `const d = guessDevice(this)`; `setSoloChoice(d)`; depois
  `completedCount() > 0 ? 'village' : 'map' {area:'prologo'}`, sempre com `devices: [d]`. Sem `setSoloChoice`, volta o defeito da Vila.
- `howto` da história: VOLTAR vai para `from` ou, sem `from`, para `slots` (modo livre e versus: `controls`).

## 2. As telas

### Regras comuns

- **Lugar fixo:** VOLTAR embaixo à esquerda; ação amarela embaixo à direita. Exceção: nos modos e nos saves o amarelo é o cartão.
- **Deitada:** título em y 56; conteúdo de y 112 a 568; rodapé com centro em y 668. Margem lateral 48.
- **Em pé:** conteúdo de `top` (cerca de 230) a `HH - 430`; duas fileiras de rodapé, em `HH - 310` (secundários) e `HH - 130` (VOLTAR e
  amarelo). Altura do botão = `max(110, tapSize(110))`. Se o conteúdo tiver teto e sobrar altura, o bloco fica centralizado.
- **Rodapé deitado:** altura 58; compacto, 77. Botões: margem mínima de 16 entre eles.
- **Fundo:** `island()` do kit. Nas telas com cartões é um quadro parado: sem animais, sem Xamã, sem nuvem andando.
- **Texto escuro (`#10223a`) sobre creme, amarelo e ciano.** Branco só sobre azul-escuro.

### Estados (iguais em todo cartão e botão)

| Estado | Como se vê |
|---|---|
| Normal | creme `0xf4e3bf`, traço 5 `0x10223a`, sombra dura de 8 px embaixo |
| Principal | o mesmo, com fundo `0xffe066` |
| Foco | três sinais: traço 8 `0xffb000`, fundo um tom mais claro (`0xfff3d6`), sobe 4 px. Entra em 90 ms |
| Apertado | desce 6 px e a sombra some. **Age ao soltar**; arrastar para fora desiste |
| Escolhido (≠ foco) | selo com o número do jogador no canto e etiqueta "EM USO" |
| Indisponível | fundo `0xd8ccb4`, texto `#6b6256`, desenho cinza e **o motivo escrito**. Acionar treme 6 px e toca `hit` |
| Entrada | cartões sobem 24 px com alfa 0 a 1, 160 ms, 40 ms entre um e outro. Aceita comando desde o 1º quadro |
| Saída | o cartão escolhido afunda e a cortina já existente faz o resto; nada novo |

Com `turned` ou "Efeitos de movimento" desligado: sem entrada, sem subida, sem laço; ficam cor e traço.

### Botões por aparelho

| Ação | Teclado | Controle | Mouse | Toque |
|---|---|---|---|---|
| Andar no foco | setas ou WASD | direcional ou analógico | passar por cima | (não há) |
| Acionar | Enter ou Espaço | A ou START | clique (ao soltar) | toque (ao soltar) |
| Voltar | Esc | B | VOLTAR | VOLTAR |

O foco não dá a volta na borda. Botão já apertado ao entrar na tela não conta (`prevPad` começa em `true`). O selo de tecla segue
`inputMode()` e some no toque. As exceções estão em cada tela.

### 2.1 Título

Céu, música, ovelha, segredo da mordida e segredo dos créditos ficam como estão.

```
DEITADA 1280x720
+--------------------------------------------------------------+
|                                        [som] [PT] [ajustes]  |  y 48; 64x64 (compacto 80); PT com 104 de largura
|                      S K U L L S H I F T                     |  logo onde está hoje (centro y 196)
|   casas, árvores e ovelha, como hoje                         |
|=========================== chão =============================|  gy 432
|                       [[  JOGAR  ]]                          |  centro 640,618; 390x75; amarelo
| [CRÉDITOS] [EDITOR]                    [INSTALAR ou SAIR]    |  y 676; discretos; margem 24
+--------------------------------------------------------------+
Ícones da direita para a esquerda: ajustes x 1232, idioma x 1132, som x 1032 (compacto: 1224, 1108, 992).

EM PÉ 1280x2200
| [som] [PT] [ajustes]   à direita, centro y = topPad + 90; lado tapSize(112)
| logo, centro y 0,24 HH
| chão, gy 0,6 HH
| [[ JOGAR ]]  centro y (gy + 140 + HH)/2 - 60; 750x145
| [CRÉDITOS] [EDITOR] [INSTALAR ou SAIR]   centro y HH - 110; três colunas iguais, margem 40, vão 24
```

- **Som** liga e desliga (`master` 0 e o valor anterior; sem valor anterior, o padrão). Ícone riscado quando mudo. Volume e música
  finos continuam em AJUSTES.
- **Idioma** mostra a sigla do idioma atual ao lado do globo.
- **Foco inicial:** JOGAR. Letras continuam: O, L, V, C, E, I, Q; no controle, Y, X, LB, RB, SELECT. M deixa de existir aqui.
- JOGAR dá **um** pulo curto (escala 1,04, 300 ms) a cada 4 s, não o tempo todo. "Enter: jogar" sai: o selo já diz.
- Casas, ovelha, caveira e árvores em pé: a mesma escala inteira de pixel entre si.

### 2.2 Modos

```
DEITADA                      ESCOLHA O MODO  (y 56)
+---------------------------+  +----------------------------+
| HISTÓRIA                  |  | VERSUS        2 jogadores  |  584x136, centro 940,180
|      (caveira andando,    |  | Derrube o rival e avance.  |
|       2x, sobre um chão)  |  +----------------------------+
|                           |  | COOP          2 jogadores  |  centro 940,340
| Recupere a coroa.         |  | Um depende do outro.       |
| 7 FASES - 2/9 FRAGMENTOS  |  +----------------------------+
|                           |  | ONLINE        com um amigo |  centro 940,500
+---------------------------+  | Mande o código a um amigo. |
 568x456, centro 332,340       +----------------------------+
[VOLTAR]                              [LIVRE] [OFICINA] [EDITOR]
 centro 145, larg. 210                 centros 770, 960, 1145; larg. 170

EM PÉ     F = (HH - 430) - top
HISTÓRIA  larg. 1184, alt. min(700, 0,37 F), amarelo
VERSUS / COOP / ONLINE  larg. 1184, vão 28, alt. min(380, (F - história - 84)/3)
fileira 1: LIVRE, OFICINA, EDITOR (373 cada, vão 32)      fileira 2: VOLTAR
```

- HISTÓRIA é o único amarelo e o foco inicial. A linha de progresso só existe se houver save (o de `currentSlot()`).
- Nos cartões médios: ícone de 72 à esquerda, nome 34 px, frase 20 px (piso `legible`). Dois números de jogador (azul e vermelho)
  em VERSUS e COOP.
- CONFIGURAÇÕES sai daqui (está no título). A FASE sai daqui (vai para os poderes). LIVRE perde a palavra "testes".
- Atalhos: 1 HISTÓRIA, 2 VERSUS, 3 COOP, 4 ONLINE.

### 2.3 Saves

**Sem nenhum save, uma pergunta só** (e a mesma depois de NOVO JOGO):

```
DEITADA                    QUAL DIFICULDADE?
   +--------------+   +--------------+   +--------------+
   |    FÁCIL     |   |  [[PADRÃO]]  |   |   DIFÍCIL    |   360x300; centros 240, 640, 1040; y 330
   |  10 vidas    |   |   6 vidas    |   |   3 vidas    |
   | Para aprender|   |  Recomendado |   | Tudo mata    |
   +--------------+   +--------------+   +--------------+
[VOLTAR]
EM PÉ: três cartões de 1184, vão 28, alt. min(380, (F - 56)/3); PADRÃO amarelo no meio
```

Teclas 1, 2, 3; no controle, X, A, Y. Foco inicial em PADRÃO. Grava no save 1 (vazio) ou no cartão vazio que a pessoa abriu.

**Com algum save:** os três cartões nas medidas atuais (370x400 ou 370x460 deitada; empilhados em pé), abrindo em `currentSlot()`.

```
        JOGOS SALVOS
+-----------+ +-----------+ +-----------+
|  JOGO 1   | |  JOGO 2   | |  JOGO 3   |
| caveira   | |           | |           |
| progresso | |     +     | |     +     |
| medalhões | |           | |           |
|[[CONTIN.]]| |[NOVO JOGO]| |[NOVO JOGO]|
| [APAGAR]  | |           | |           |
+-----------+ +-----------+ +-----------+
[VOLTAR]                    [CONTROLE] [COMO JOGAR]     centros 145 | 815 (larg. 300) | 1105 (larg. 250)
```

- Só o cartão em foco tem o botão amarelo. CONTROLE leva o ícone do aparelho que será usado: é onde a pessoa vê o que o jogo
  reconheceu.
- Setas nas duas direções também em pé. Teclas: Enter continua, Delete apaga, C controle, H como jogar; controle: A, X, LB, Y.
- **Apagar fica mais seguro.** O primeiro acionamento troca o conteúdo do cartão por "Apagar este jogo?", com **NÃO no lugar onde
  estava APAGAR** e o foco em NÃO; APAGAR (vermelho) fica acima, onde estava CONTINUAR. Mudar de cartão, Esc ou girar cancela. Toque
  duplo no mesmo ponto nunca apaga. Delete ou X de novo não confirma: é preciso mover o foco até APAGAR.
- `newSlot` só é chamado se `loadSlot(n)` for nulo no momento de gravar.

### 2.4 Controle, 1 jogador

O cartão **é** a escolha; some a bandeja repetida e some a placa de nome.

```
DEITADA                    ESCOLHA O CONTROLE
  +-----------+  +-----------+  +-----------+  +-----------+
  |  desenho  |  |  desenho  |  |  desenho  |  |  desenho  |   alt. 380, centro y 320
  | TECLADO   |  | CONTROLE  |  |  MOUSE    |  |  BOTÕES   |   larg. min(280, (1184 - 20(n-1))/n), vão 20
  |WASD/setas |  | Não ligado|  |Arraste e..|  |2 polegares|
  +-----------+  +-----------+  +-----------+  +-----------+
        Controle não aparece? Aperte um botão nele.              y 545; só sem controle ligado
[VOLTAR]                                          [[PRONTO >]]
EM PÉ: até 2 colunas de 580, vão 24, alt. min(520, (F - vãos)/linhas); com 3 ou 5 cartões, o último ocupa a linha
```

- Dentro do cartão deitado: desenho 200x140 em y+110; nome 28 px em y+235; frase 20 px, 2 linhas, em y+295.
- **Cartões mostrados:** só o que existe. Sem controle, um cartão "CONTROLE / Não ligado" (indisponível); com dois, "CONTROLE 1" e
  "CONTROLE 2". TECLADO só com `hasKeyboard()`, BOTÕES só com `wantsTouchControls()`.
- `gesture` se chama MOUSE quando `inputMode()` não é toque e GESTOS quando é, com o desenho certo. Nunca os dois.
- **Apertou, entrou:** botão de um controle que não é o escolhido só o escolhe; o A seguinte confirma. Vale só para controles: Enter com
  outro aparelho marcado confirma normalmente.
- O amarelo diz PRONTO e volta para `from`. Sem `from`, diz CONFIRMAR e segue para `howto`.

### 2.5 Controle, 2 jogadores

```
DEITADA                    ESCOLHA O CONTROLE
+--------------------------+   +--------------------------+
|(1) JOGADOR 1  [lápis]    |   |(2) JOGADOR 2  [lápis]    |   584x236; centros 332 e 948, y 230
|      desenho 240x150     |   |      desenho 240x150     |
| [A] TECLADO ESQUERDO [D] |   | [<]     CONTROLE 1   [>] |
+--------------------------+   +--------------------------+
[tecl.esq][tecl.dir][controle][botões][gestos][computador]       alt. 160, centro y 460; larg. min(190, (1184-10(n-1))/n)
[VOLTAR]            [COMO JOGAR]              [[CONFIRMAR >]]     centros 145 | 640 | 1110
EM PÉ: dois lugares de 1184, alt. 0,3 F, vão 24; prateleira em 3 colunas de 384, vão 16, no resto; mesmo rodapé
```

- **Lugar ativo** tem o traço de foco. Tocar num aparelho dá esse aparelho ao lugar ativo e passa a vez ao outro. Tocar num lugar
  o ativa.
- Aparelho com dono mostra o número dele na prateleira. Escolher o que é do outro **troca os dois de lugar**. BOTÕES pode ser dos dois;
  BOTÕES e GESTOS juntos continuam impossíveis, com o motivo escrito: "Gestos usam a tela toda".
- COMPUTADOR sempre à vista; vai sempre para o jogador 2 e nunca troca com o 1.
- BOTÕES nos dois: cada lugar desenha a sua metade da tela; em pé, a do jogador 2 aparece de cabeça para baixo, como no jogo.
- **Teclado:** A e D trocam o do jogador 1, setas o do 2. **Controle:** ◀ ▶ mudam o lugar do dono; controle sem dono ocupa o lugar ativo
  ao primeiro botão. Enter, A ou START confirma, e A só vale para controle com dono.
- **Nome:** só o lápis (tecla N ou M, botão X), que abre `askName` como hoje. O giro ainda espera a caixa fechar. Onde há nome da Steam,
  o mesmo botão alterna entre os modos de `nameModes()`.

### 2.6 Como jogar

```
DEITADA, O BÁSICO                 COMO JOGAR
+-----------+ +-----------+ +-----------+ +-----------+   284x440; centros 190, 490, 790, 1090; y 332
|   ANDAR   | |   PULAR   | |  ATACAR   | |   PEGAR   |   nome 30 px em y+34
|  caveira  | | dois arcos| | derruba   | | osso vira |   cena 252x200 em y+160
|  anda     | |           | | goblin    | | Gnoll     |
|  [A] [D]  | |  [Espaço] | |    [F]    | |    [E]    |   tecla alt. 100 em y+316; afunda na hora da ação
|           | |2x: duplo. | |1 golpe... | |Vire a ... |   frase 20 px, 2 linhas, em y+404
+-----------+ +-----------+ +-----------+ +-----------+
              Um golpe derruba. Você também!                y 584
[VOLTAR] [CONTROLE]        [MAIS GOLPES]       [[JOGAR >]]  centros 145, 405 (larg. 250), 720 (larg. 280), 1110 (larg. 250)

DEITADA, MAIS GOLPES: 5 cartões de 224x440, vão 16 (centros 160, 400, 640, 880, 1120)
DEFENDER | CONTRA | AGACHAR | CORRER | RESERVA
cena 200x170 em y+145; tecla alt. 84 em y+280; frase 3 linhas em y+380; o botão passa a dizer O BÁSICO

EM PÉ, O BÁSICO: grade 2x2, cartões de 580, vão 24, alt. min(760, (F - 24 - 60)/2); frase geral em HH - 445
EM PÉ, MAIS GOLPES: 5 faixas de 1184, vão 16, alt. min(300, (F - 64)/5); cena 300 à esquerda, nome e frase no meio, tecla à direita
```

**Com 2 jogadores:** os mesmos cartões; a faixa da tecla se divide em duas (número azul e número vermelho). CPU não ocupa faixa. A frase
geral vira "Derrube e corra para o lado dele.". CONTROLE some (VOLTAR já leva lá).

| Cartão | Teclado | Controle | Botões na tela | Gestos (dedo) | Mouse |
|---|---|---|---|---|---|
| ANDAR | teclas reais | direcional | ◀ ▶ | mão arrasta | mouse arrasta |
| PULAR | tecla, 2 vezes | A, 2 vezes | PULA, 2 vezes | desliza ▲, 2 vezes | idem |
| ATACAR | tecla | X | ATQ | toque rápido | clique |
| PEGAR | tecla | Y | PEGA | segura parado | segura parado |
| DEFENDER | tecla | B | DEF | segundo dedo | botão direito |
| CONTRA | tecla de atacar no instante do golpe, **sem defesa na cena** | X | ATQ | toque | clique |
| AGACHAR | tecla | ▼ | ▼ | arrasta ▼ | arrasta ▼ |
| CORRER | Shift só em `kb-full` ou se trocado; senão 2x na direção | 2x ▶ | 2x ▶ | arrasta longe | arrasta longe |
| RESERVA | agachar + pegar; solta com a tecla | ▼ + Y; SELECT | ▼ + PEGA; toca na caixa | só "toque na caixa" | agachar + botão do meio |

- Tecla sempre a **real**, incluindo a trocada (`merged` com `settings().keys` e `settings().pad`).
- CORRER some se `doubleTapSprint` estiver desligado e não houver tecla de correr.
- **Teclado:** Enter joga, Esc volta, C controle, G mais golpes. **Espaço deixa de ser JOGAR aqui**, porque é tecla de pular. As teclas de
  ação disparam a cena; Enter e Esc nunca. **Controle:** A ou START joga, B volta, SELECT controle, LB mais golpes; X e Y disparam ATACAR e
  PEGAR. **Toque e mouse:** tocar num cartão repete a cena.
- As cenas tocam **uma por vez**, da esquerda para a direita, cerca de 1,6 s cada; as outras ficam paradas. É mais claro e mais leve.
- Sem "Efeitos de movimento": dois quadros parados por cartão, antes e depois.
- O amarelo diz JOGAR ou, com `from`, PRONTO.

### 2.7 Poderes do duelo: só o que muda

```
DEITADA, y 662:  [VOLTAR] [TESTE: NÃO] [MELHOR DE 3] [< FASE >] [[LUTAR]]
centros          118       332           562            844       1136
larguras         176       220           208            324       220
EM PÉ: FASE em faixa própria (900 x tapSize(100)) logo abaixo do título; a lista desce essa altura + 16
```

- FASE percorre `versusLevels()`: setas ◀ ▶ do teclado, LB e RB no controle, metades esquerda e direita no toque e no mouse.
- VOLTAR, Esc e B (os três lugares) vão para `controls {mode:'versus', devices, level}`. `keep()` passa a guardar `level`.

## 3. Contratos do kit (`ent-kit`, em `src/ui/`)

**Reaproveitar sem mudar assinatura:** `pillButton`, `playerBadge`, `hotkey`, `boxTr`, `wrapFit`, `onInputMode`, `fit.ts`, `pixelart.ts`,
`backdrop` (outras telas usam). `keyboardArt`, `gamepadArt`, `phoneArt` e `gestureArt` continuam exportados.

```ts
// src/ui/island.ts: o cenário do título em um lugar só; hoje está escrito dentro de MenuScene.
export interface Island { ground: number; top: number; bottom: number }
/** live: nuvens, água e árvores se mexem (só o título). title: escreve o título como em backdrop().
 *  Casas só se a textura já estiver carregada. Não cria ovelha, caveira nem Xamã: são do título. */
export function island(scene: Phaser.Scene, o?: { title?: string; live?: boolean; ground?: number }): Island;

// src/ui/card.ts: pillButton não comporta conteúdo nem estados.
export type CardTone = 'plain' | 'main' | 'danger';
export interface CardOpts { w: number; h: number; tone?: CardTone; act: () => void; off?: string /* motivo */; delay?: number }
export interface Card extends Phaser.GameObjects.Container {
  body: Phaser.GameObjects.Container;          // conteúdo, origem no centro; afunda junto
  setFocus(on: boolean): this;
  setOff(reason?: string): this;
  setOwners(players: number[]): this;          // [1], [2], [1, 2] ou []
  press(): void;                               // afunda e chama act; se indisponível, treme
}
export function card(scene: Phaser.Scene, x: number, y: number, o: CardOpts): Card;

// src/ui/focus.ts: cada cena tem hoje o seu próprio código de foco, e o título não tem nenhum.
export interface FocusItem { obj: Phaser.GameObjects.Container; act: () => void }
export interface Focus { at(): number; set(i: number): void; replace(items: FocusItem[], start?: number): void; pause(on: boolean): void }
/** Setas, WASD, direcional, analógico e ponteiro. Vai ao vizinho mais próximo na direção, sem dar a volta.
 *  Enter, Espaço, A e START acionam; Esc e B chamam back. Botão já apertado ao entrar não conta. */
export function focusNav(scene: Phaser.Scene, items: FocusItem[], o: { start?: number; back?: () => void; onMove?: (i: number) => void }): Focus;

// src/ui/footer.ts
export interface FootBtn { label: string; act: () => void; key: string; pad: number; w?: number; icon?: IconId; x?: number }
/** Medidas da seção 2. Devolve os itens para juntar ao focusNav. O selo aparece; quem liga a tecla é hotkey(). */
export function footer(scene: Phaser.Scene, o: { back: FootBtn; main?: FootBtn; extra?: FootBtn[] }): FocusItem[];

// src/ui/icons.ts: no lugar de letras que mudam de desenho em cada sistema.
export type IconId = 'gear' | 'pencil' | 'sound' | 'mute' | 'globe' | 'download' | 'exit' | 'versus' | 'coop' | 'online' | 'plus' | 'trash';
export function icon(scene: Phaser.Scene, x: number, y: number, id: IconId, size?: number): Phaser.GameObjects.Image;
export function iconButton(scene: Phaser.Scene, x: number, y: number, id: IconId, act: () => void, o?: { size?: number; text?: string }): Phaser.GameObjects.Container & { setIcon(id: IconId): void };

// src/ui/deviceart.ts: uma família em pixel, textura desenhada uma vez e guardada.
export type DeviceArtId = 'kb' | 'kb-left' | 'kb-right' | 'pad' | 'phone' | 'phone-half' | 'hand' | 'mouse' | 'cpu';
export function deviceArt(scene: Phaser.Scene, x: number, y: number, id: DeviceArtId, o: { w: number; h: number; tint?: number; off?: boolean }): Phaser.GameObjects.Container & { wake(): void };
export function deviceArtId(d: DeviceId): DeviceArtId;       // gesture: hand no toque, mouse fora dele

// src/ui/inputart.ts: a tecla, o botão ou o gesto de verdade de uma ação.
export type MoveId = 'walk' | 'jump' | 'attack' | 'pick' | 'guard' | 'counter' | 'crouch' | 'run' | 'reserve';
/** null: a ação não existe neste aparelho com os ajustes atuais (quem chama esconde o cartão). */
export function inputArt(scene: Phaser.Scene, x: number, y: number, d: DeviceId, m: MoveId, o: { w: number; h: number }): (Phaser.GameObjects.Container & { tap(times?: 1 | 2): void; hold(ms: number): void }) | null;
/** Códigos de tecla da ação neste aparelho (vazio fora do teclado). */
export function inputCodes(d: DeviceId, m: MoveId): number[];

// src/ui/entry.ts: uma regra só para "o aparelho em uso". Chave própria no localStorage, com try/catch.
/** 1) família de inputMode(); 2) nela, a última escolha guardada, se ainda existir; 3) pad0, touch ou kb-full. */
export function guessDevice(scene: Phaser.Scene): DeviceId;
export function guessPair(scene: Phaser.Scene): [DeviceId, DeviceId];
export function rememberDevices(devices: DeviceId[]): void;
export function sawHowTo(mode: 'story' | 'versus'): boolean;
export function markHowTo(mode: 'story' | 'versus'): void;
```

Arte: classe `Px`, tinta `0x1d1a2b`, luz do alto à esquerda, 2 ou 3 tons, um só tamanho de pixel por tela (3 px, exceto o cenário).
Controle sem fio, corpo neutro, letras nos botões. Teclas claras com letra escura e a cor da ação só numa faixa embaixo. Mouse:
esquerdo laranja (atacar), direito ciano (defender), roda dourada (pegar). Letra de apoio com 20 px ou mais no computador.

## 4. Textos finais

O texto em português é a chave da tradução. Alemão e russo precisam de 30% de folga.

| Lugar | Texto |
|---|---|
| Título | JOGAR · CRÉDITOS · EDITOR · INSTALAR · SAIR |
| Modos | ESCOLHA O MODO |
| História | HISTÓRIA / Recupere a coroa. |
| Versus | VERSUS / 2 jogadores / Derrube o rival e avance. |
| Coop | COOP / 2 jogadores / Um depende do outro. |
| Online | ONLINE / com um amigo / Mande o código a um amigo. |
| Terceiro nível | LIVRE · OFICINA · EDITOR |
| Dificuldade | QUAL DIFICULDADE? / 10 vidas, Para aprender / 6 vidas, Recomendado / 3 vidas, Tudo mata |
| Saves | JOGOS SALVOS / JOGO {0} / NOVO JOGO / CONTINUAR / REVER / APAGAR / Apagar este jogo? / NÃO / CONTROLE / COMO JOGAR |
| Aparelhos | TECLADO: WASD ou setas · CONTROLE: Xbox, PlayStation ou similar · Não ligado |
| | BOTÕES: Dois polegares · GESTOS: Um dedo, sem botões · MOUSE: Arraste e clique |
| | TECLADO ESQUERDO: WASD + F · TECLADO DIREITO: Setas + Enter · COMPUTADOR: Joga contra você |
| Controle | EM USO · PRONTO ▶ · CONFIRMAR ▶ · Gestos usam a tela toda · Controle não aparece? Aperte um botão nele. |
| Como jogar | COMO JOGAR · MAIS GOLPES · O BÁSICO · JOGAR ▶ |
| PULAR | 2×: pulo duplo. |
| ATACAR | Um golpe derruba. |
| PEGAR | Pegue o item: vire a criatura. |
| DEFENDER | Protege só a frente. |
| CONTRA | Sem defesa: ataque na hora do golpe. |
| AGACHAR | Foge de tiros. |
| CORRER | 2× na direção e segure. / com tecla: Segure e ande. / gestos e mouse: Arraste longe. |
| RESERVA | Agachado, pegue: guarda. / gestos: Toque na caixa: o item cai. |
| Frase geral | Um golpe derruba. Você também! / versus: Derrube e corra para o lado dele. |
| Poderes | FASE: {0} · TESTE: SIM · TESTE: NÃO |

ANDAR não tem frase. Com a frase geral na tela, o cartão ATACAR fica sem a sua (cada informação uma vez).

**Placas** (`level.ts`, só `sign` e as constantes; 3 linhas de até 21 letras):

| Onde | Texto | Regra conferida no código |
|---|---|---|
| `p_vila`, cenário `first` | `PULAR: salta vãos.\nPULAR 2×: mais alto.` | pulo duplo existe para a caveira |
| 3217 | fica | |
| 3218 | `Solte a defesa.\nATACAR na hora\ndo golpe: CONTRA!` | `parries()` é falso com a defesa segurada |
| 402, 1º da praia | `PEGAR o item:\nvire a criatura.` no tile 2 | há item no tile 4 |
| 407 | sai (já ensinado na Vila) | |
| 567 | `PULAR 2×:\npulo duplo.` | PULAR em maiúsculas vira tecla |
| 568 | `CORRA: 2× ▶ e segure.\nNo vão, PULAR 2×.` e uma versão com ◀ para o cenário espelhado (593) | vão de 7 tiles pede corrida |
| 858 | `PEGAR a chave.\nLeve à PORTA.\n▲ sobe a escada.` | |

**Dicas** (`tips.ts`):

| Linha | Texto |
|---|---|
| nova, `area: 'prologo'` | PULAR de novo no ar: pulo duplo. |
| nova, `area: 'prologo'` | Um golpe derruba. Você também! |
| nova, `area: 'prologo'` | Sem defesa, ATACAR na hora do golpe: CONTRA! |
| 19 | ATACAR na hora do golpe: CONTRA! Devolve até tiros. |
| 21 | sai (não funciona com gestos; está em MAIS GOLPES para quem pode usar) |
| 25 | Certos vãos só passam correndo. |
| 39 | sai (é regra do versus; está em como jogar) |
| 71 | Aranha no teto? Passe correndo. |

## 5. Itens

**Ordem:** E1 a E5 primeiro; o resto em paralelo contra os contratos. Vale para todos: 10 aparelhos sem texto cortado nem colisão em
`medidas.json`, alvo de toque de 40 px CSS ou mais, girar sem perder a escolha, testes e checagem de tipos passando.

| Item | Dono | Arquivos | Aceite |
|---|---|---|---|
| **E1** Ilha | ent-kit | `ui/island.ts` | Foto: título com o mesmo céu de hoje; controle e saves com a ilha parada, sem listras; nada atrás das letras se mexe. `backdrop.ts` sem alteração |
| **E2** Cartão, foco, rodapé | ent-kit | `ui/card.ts`, `ui/focus.ts`, `ui/footer.ts` | Teste: não dá a volta, vizinho mais próximo, botão já apertado ao entrar não aciona, indisponível não chama `act`. Foto: foco reconhecível em preto e branco |
| **E3** Ícones | ent-kit | `ui/icons.ts` | Foto: nenhum caractere ⚙ ✎ ⬇ ✕ nas telas da entrada |
| **E4** Desenhos de aparelho e tecla | ent-kit | `ui/deviceart.ts`, `ui/inputart.ts` | Teste: tecla trocada aparece; Shift, ponto, vírgula, Ctrl e numérico têm nome; `run` é nulo sem Shift e sem toque duplo. Abrir a tela duas vezes não cria textura nova |
| **E5** Aparelho em uso | ent-kit | `ui/entry.ts` | Teste: teclado usado com controle ligado dá `kb-full`; última escolha GESTOS volta no toque; escolha que sumiu é ignorada; sem localStorage não quebra |
| **E6** Título | ent-menu | `scenes/MenuScene.ts` | Foto: um só botão amarelo, 3 ícones no alto, até 3 discretos embaixo. Setas alcançam todos. Voltar dos créditos não muda o logo. Ovelha, `?editor`, instalar, link de fase e convite funcionam |
| **E7** Modos | ent-menu | `scenes/MenuScene.ts` | Foto: HISTÓRIA tem mais do triplo da área de VERSUS deitada; VOLTAR visível no computador; nenhuma FASE. Coop, online, oficina e editor abrem como hoje |
| **E8** Saves | ent-menu | `scenes/SlotsScene.ts` | Foto: sem save, 3 cartões e PADRÃO amarelo. Teste ou robô: CONTINUAR leva a `village` ou `map` com o aparelho certo e chama `setSoloChoice`; dois toques seguidos em APAGAR não apagam; `newSlot` nunca atinge save existente |
| **E9** Controle, 1 jogador | ent-controles | `scenes/ControlsScene.ts` | Foto: cada aparelho aparece uma vez; sem nome de jogador. Primeiro A de um controle novo só escolhe. `makeUpgradeIcons(this)` continua |
| **E10** Controle, 2 jogadores | ent-controles | `scenes/ControlsScene.ts` | Foto: dois lugares e COMPUTADOR visível no toque e no computador. Escolher o do outro troca os dois. Na 2ª partida, CONFIRMAR vai direto aos poderes |
| **E11** Fase nos poderes | ent-controles | `scenes/LoadoutScene.ts` | Foto: FASE legível com o maior nome, em pt-BR e alemão. No toque dá para trocar de fase; a partida abre nela; VOLTAR mantém dupla e fase |
| **E12** Como jogar | ent-explicacoes | `scenes/HowToScene.ts`, novo `scenes/howtoStage.ts` | Foto por aparelho: 4 cartões, até 12 palavras fora nomes e botões; gestos sem mouse e mouse sem mão; versus com as teclas dos dois. Apertar a tecla dispara a cena. Continua a regra `data.devices?.length ? data.devices : ['kb-full']` |
| **E13** Placas | ent-explicacoes | `game/level.ts` (só textos e `sign`) | Teste novo: toda placa alterada tem até 3 linhas de 21 letras; nenhuma manda segurar defesa para o CONTRA. Foto das placas de `p_vila`, sem cobrir item, chão ou inimigo |
| **E14** Dicas | ent-explicacoes | `data/tips.ts` | Teste: `tipsFor('prologo')[0]` é do prólogo; todas até 84 letras; nenhuma dica geral fala de versus |

**Animação do como jogar (E12):** só sprites do jogo: `skull_idle`, `skull_run`, `skull_attack`, `skull_guard`, os de agachar (gerados sob
demanda), `gnoll_idle`, goblin, `bone` e `transform`. Textura que faltar troca a cena pelos quadros parados, nunca por quadrado preto.
No máximo uma cena em movimento por vez.

**Se faltar tempo, cortar nesta ordem:** disparar a cena pela tecla; desenho da metade da tela; medalhões novos nos saves. Não cortar
E2, E5, E8, E12 e E13.

## 6. Recusado, pendências e decisões do dono

### Recusado

| Proposta | Por quê |
|---|---|
| Continuar a história direto do menu, sem os saves | Economiza um toque, mas esconde os outros saves e cria dois caminhos para o mesmo lugar |
| Desenho do teclado inteiro em como jogar | A tecla ao lado da ação ensina melhor; com ele some também a falha das teclas que não acendiam |
| Reescrever as 44 dicas | Curiosidade e boato não atrapalham o começo, e cada troca custa 11 idiomas |
| Remover a tela de controle do versus | Ali há uma decisão de verdade |
| "Apertou, entrou" também para teclado e toque | Quem marca CONTROLE usando o teclado teria a escolha desfeita pelo próprio Enter |
| Caveira, ovelha ou nuvem passando atrás dos cartões | Disputa com a leitura e pesa no celular |
| Focar a ação APAGAR já na confirmação | Tornaria mais fácil apagar por engano |
| Testar os golpes no controle com A e B | São JOGAR e VOLTAR; mudar isso quebraria a regra de todas as telas |

### Pendências do coordenador (arquivos sem dono nesta rodada)

1. `src/i18n/`: registrar e traduzir os textos da seção 4 nos 11 idiomas, com as ações em maiúsculas que `buttonize` reconhece.
2. `src/game/buttons.ts`: palavras próprias para gestos e a palavra CORRER conforme aparelho e ajustes. **Sem isso, a placa da Escadaria
   continua errada para quem usa gestos ou desligou o toque duplo**, como hoje.
3. `src/game/controls.ts`: "Predefinição 1/2" e "Botões virtuais" seguem no coop. Decidir se os nomes novos valem lá também, e se
   `soloDevices()` passa a usar `guessDevice()`.
4. `scripts/responsivo/telas.cjs`: fotografar saves vazios e cheios, dificuldade, MAIS GOLPES, versus com CPU, poderes, placas de `p_vila`,
   um controle ligado e uma tecla trocada. Conferir os robôs que passam por `controls` e `howto` na história.
5. O MENU da fase não tem "Como jogar" nem troca de controle (o achado de UX supunha que sim). Fica fora desta rodada.

### Decisões do dono do jogo (nada disto será implementado)

1. Defender com um dedo só nos gestos (hoje pede o segundo dedo).
2. Um gesto para guardar na RESERVA (hoje não sai com o dedo).
3. Colocar "Como jogar" e troca de controle no MENU da fase.
4. Manter o vínculo do controle físico quando o primeiro desliga (hoje o segundo vira "Controle 1" e muda de dono).
5. Deixar o modo LIVRE à vista na versão final; hoje ele se apresenta como modo de testes.
