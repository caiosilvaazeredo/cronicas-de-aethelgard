# Rodada 1: contratos da base, como ficaram no código

Prontos para uso. Onde este arquivo e `PRIORIDADES.md` divergirem na assinatura, vale este.

## C1. Giro: `src/ui/relayout.ts`
```ts
export interface Turns { lastData?: object; keep?(): object | null; relayout?(): void }
export function relayoutAll(game: Phaser.Game, apply: () => void): boolean;   // quem chama é main.ts; a cena não chama
```
Na cena, basta ter os métodos com esses nomes:
```ts
lastData: { area?: string; sel?: number } = {};
init(data: { area?: string; sel?: number; turned?: boolean }) { this.lastData = data; this.turned = !!data.turned; this.sel = data.sel ?? 0; }
keep() { return this.busy ? null : { sel: this.sel }; }
```
- Ordem: `keep()` de todas, troca de `VIEW` e canvas, e então `relayout()` ou `restart({ ...lastData, ...keep(), turned: true })`.
- `null` segura o jogo **inteiro** no formato antigo; nova tentativa a cada 300 ms. Cortina de troca de tela e `fadeOut` da câmera já seguram sozinhos.
- Leia `data.turned` no `init`: depois do `create` ele some de `data` e de `lastData`. Aberta depois sem dados, a cena recebe os de antes do giro.
- `game`, `online` e `maker` **nunca** reiniciam: sem `relayout()`, ficam como estão.
- Cena pausada: a `game` se refaz já. As outras, só no `RESUME`, e aí o `keep()` é perguntado nessa hora.
- Cena ainda carregando não é refeita: o `create()` dela roda depois e já usa o tamanho novo. Não leia `VIEW` no `init` nem no `preload`.
- `ui`: quem a refaz é `GameScene.relayout()`.
- Também refaz com mudança de escala na mesma orientação (janela do computador): `relayout()` pode ser chamado sem giro.

## C2. Tamanhos: `src/ui/fit.ts`
```ts
export function worldPx(base: number, zoom: number, min = 12): number;
export function readMs(text: string, min = 3000, max = 5200, perChar = 60): number;
export function scaledPx(base: number, s: number, min = 11, max = 1.6): number;  // letra dentro de algo com escala s; no computador, a base
export function onFirstRender(o: Container, fn: () => void): void;                // quando a escala já foi dada
export function restScale(o: Container, own = o.scaleY): number;                  // escala dele vezes a dos pais
```
```ts
sign.setFontSize(worldPx(14, this.cameras.main.zoom));
this.time.delayedCall(readMs(tr(frase)), some);
```
`fpx`, `legible`, `tapSize`, `compact`, `fitInto` e `cssScale` não mudaram de assinatura. Todos medem o `#game`, já sem o entalhe.

## C3. Texto numa caixa: `src/i18n/index.ts`
```ts
export function boxTr<T extends Phaser.GameObjects.Text>(t: T, w: number): T;
export function boxGroup(ts: Phaser.GameObjects.Text[], w: number): number;
export function baseFont(t: Phaser.GameObjects.Text): number;   // letra pedida pela cena, sem o encolhimento
```
```ts
boxTr(this.add.text(x, y, nome, { fontFamily: FONT, fontSize: fpx(24) }), 300);
boxGroup(linhas.map((l) => l.texto), 420);
t.setFontSize(40); boxTr(t, 300);      // trocou a letra: chame de novo
```
- `w` é em px do jogo **antes** da escala do pai. Vale com `noTr` e a cada `setText`; na lista, trocar um texto reajusta todos.
- Não some com `fitInto` nem `setScale`. A letra não tem piso: caixa pequena demais dá letra miúda, então dê a caixa certa.
- Japonês e chinês: `setWordWrapWidth` depois do texto pronto já quebra a linha.

## C4. `pillButton` (`src/ui/devices.ts`), mesma assinatura
```ts
export function fitPill(c: Phaser.GameObjects.Container): void;
```
```ts
const b = pillButton(this, x, y, 'PULAR', pula, 160).setScale(0.9);   // nada mais a fazer
b.setScale(1.3); fitPill(b);                                          // só se a escala mudar depois de já desenhado
```
- Toque: área de 40 px, até 12 px a mais por lado. **O desenho não cresce**: deixe 8 px entre as áreas, não entre os desenhos.
- Letra de 11 px ou mais, até 1,6 vez a base, e presa a `w - 28` (no computador, `w - 12`, para nada mudar). Rótulo comprido em botão estreito ainda pode ficar
  abaixo de 11 (`MÚSICA 60%` em 190: 10,9): alargue o botão
  (`ÜBERSPRINGEN` em 160 fica com 7,5: pede `w` 225, ou a tradução curta `SKIP`). Apague os encaixes manuais do rótulo.
- O selo de `hotkey` segue as mesmas regras sozinho.

## C5. `backdrop(scene, title): { top: number; bottom: number }`
```ts
const { top, bottom } = backdrop(this, 'DIÁRIO');
const alto = bottom - top;
```
Deitado `top` é 100. Em pé é o centro do título (`max(130, topPad + 50)`) + 76: 244 em 390×844, 270 em 320×568.

## C6. Entalhe: `src/config.ts` e `index.html`
```ts
export function gameBox(): { w: number; h: number };             // #game em px de CSS
export function computeView(): { portrait: boolean; h: number; pad: number };   // só calcula
export function applyView(v: ViewSpec): void;                    // grava VIEW e PORTRAIT juntos
```
`topPad` já não inclui o entalhe. Página HTML: `padding: max(16px, var(--st)) max(16px, var(--sr)) max(16px, var(--sb)) max(16px, var(--sl))`.
Para simular: `document.documentElement.style.setProperty('--st', '47px')` e disparar `resize`.

## C7. Alturas em pé
De 1700 a 3300 un. (344×882 dá 3282). No versus dividido, os botões têm pelo menos 440 un. (era 520) e a faixa do mundo cresce até 700.

## Para testar
Depois que o Vite recarrega um arquivo, `import('/src/game/progress.ts')` feito pelo `auditar.cjs` pode trazer **outra cópia** do módulo: o modo livre não liga e as telas
aparecem com `???`. Não é defeito do jogo: reinicie o Vite da cópia, ou importe a URL que a página já carregou (`performance.getEntriesByType('resource')`).
