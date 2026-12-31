# Kit da entrada: como usar

Peças em `src/ui/`. Medidas em px do jogo (largura 1280). Nada que já existia mudou.

## Mudou em relação ao contrato do conceito (leia)

1. **`card.body` virou `card.inner`.** `body` é da física do Phaser. O conteúdo entra com `c.inner.add([...])`, origem no centro.
2. **A ilha fica em profundidade -10 a -3.** Tudo o que a cena criar aparece na frente sem `setDepth`. O truque do `bgCount` de `MenuScene` sai.
3. **Ilha parada não tem casa, árvore nem pedra**: apareciam em tiras entre os cartões. Só o título (`live: true`) tem.
4. **Quem escreve o motivo de "indisponível" é o cartão**, numa faixa no pé. Não repita a frase no conteúdo.
5. **Teclado e controle chamam `press()` do cartão**, não o `act` do `FocusItem`: assim ele afunda e respeita o indisponível.
6. **A moldura de foco não aparece no toque** (o dedo não anda no foco) e volta na primeira tecla ou botão.
7. **`inputArt` ganhou `'drop'`** (soltar a RESERVA). Em `'reserve'`, a tecla de soltar vem depois de um tracejado e some se não couber.
8. **`footer` liga a tecla e o botão dos `extra`**; não os ligue de novo.
9. A mais: `cardButton`, `deviceText`, `deviceReady`, `pairOk`, `entering`, `keyLabel`, `onKey` e `onPad` no foco, `half` e `px` em `deviceArt`.

## Tela inteira, em 20 linhas

```ts
create(): void {
  const isl = island(this, { title: 'ESCOLHA O CONTROLE' });          // área livre: isl.top a isl.bottom
  const items: FocusItem[] = this.list.map((d, i) => {
    const c = card(this, x(i), 320, { w: 280, h: 380, delay: i * 40, act: () => this.choose(d) });
    const art = deviceArt(this, 0, -80, deviceArtId(d), { w: 200, h: 140 });
    const { name, detail } = deviceText(this, d);
    c.inner.add([
      art,
      boxTr(this.add.text(0, 45, name, { fontFamily: FONT, fontSize: fpx(28), color: CARD_INK }).setOrigin(0.5), 250),
      wrapFit(this.add.text(0, 105, detail, { fontFamily: BODY_FONT, fontSize: fpx(20), color: CARD_SOFT, align: 'center' }).setOrigin(0.5), 250, 60),
    ]);
    return { obj: c, act: () => c.press() };
  });
  const foot = footer(this, {
    back: { label: 'VOLTAR', key: 'ESC', pad: PAD.B, act: () => this.back() },
    main: { label: 'PRONTO  ▶', key: 'ENTER', pad: PAD.A, act: () => this.confirm() },
  });
  this.nav = focusNav(this, [...items, ...foot], { start: this.sel, back: () => this.back() });
}
keep() { return { sel: this.nav.at() }; }   // girar não perde o foco
```

## `island.ts`

```ts
interface Island { ground: number; top: number; bottom: number; scale: number }
island(scene, o?: { title?: string; live?: boolean; ground?: number }): Island
```

- `top` e `bottom`: 112 e 568 deitado; abaixo do título e `HH - 430` em pé. `scale`: 1 deitado, 2 em pé; use-a nos bichos do título.
- Título: `island(this, { live: true })`. Chão em 432 (em pé, 0,6 da altura), como hoje. Pés em `ground + 40`; a base das casas e da ovelha em `ground + 30`. Ovelha, caveira, Xamã e logo são da cena.
- Sem `live` o chão desce para 500 (em pé, `HH - 540`): os cartões ficam sobre a ilha e o rodapé, no mar.
- Com "Efeitos de movimento" desligado, até o título fica parado.
- As casas vêm de `loadBld(this, MENU_BLD)` no `preload`; sem a textura, elas só não aparecem.

## `card.ts`

```ts
type CardTone = 'plain' | 'main' | 'danger';
interface CardOpts { w; h; tone?; act: () => void; off?: string; delay?: number }
card(scene, x, y, o: CardOpts): Card
cardButton(scene, x, y, label, o: CardOpts & { font?: number; icon?: Image }): Card & { setLabel(s): void }
entering(scene): boolean            // vale animar a entrada? (efeitos ligados e a tela não só girou)
CARD_INK, CARD_SOFT, CARD_OFF       // letra principal, de apoio e do indisponível
// Card: inner, setFocus(on), setOff(motivo?), isOff(), offH(), setTone(t), setOwners([1, 2]), press()
```

```ts
const c = card(this, 640, 330, { w: 360, h: 300, tone: 'main', act: () => this.start('normal'), delay: 40 });
c.setOwners([1]);                   // selo 1 e "EM USO", no canto de cima à direita
c.setOff('Gestos usam a tela toda'); // cinza, com o motivo; setOff() sem nada volta ao normal
```

- `w` e `h` são por fora do contorno. A base passa 8 px para baixo (13 em pé) e a moldura de foco, 6 px para cada lado: deixe 16 de vão.
- `delay` omitido = sem entrada. Use `i * 40`.
- `setOff` deixa cinza os `Text` e `deviceArt` que estão **direto** em `inner`; dentro de outro container, não.
- `offH()` diz a altura da faixa do motivo: suba o nome se o cartão for baixo.
- Age ao soltar; arrastar para fora desiste. Não ligue `pointerdown` por cima.
- Mover: use `c.setPosition`. Não anime `c.scale` nem `c.list`; para pulsar o JOGAR, anime `c.inner`.

## `focus.ts`

```ts
focusNav(scene, items: { obj; act }[], o?: { start?; back?; onMove?(i); onKey?(e): boolean; onPad?(pad, cmd): boolean }): Focus
// Focus: at(), set(i), replace(items, start?), pause(on)      cmd: 'left' 'right' 'up' 'down' 'ok' 'back'
nearest(boxes, from, dir): number   // a conta pura
```

```ts
focusNav(this, items, {
  back: () => this.back(),
  onKey: (e) => e.code === 'Space' && (this.play('jump'), true),   // true = a cena já tratou
  onPad: (pad, cmd) => cmd === 'ok' && this.takeNewPad(pad),       // "apertou, entrou"
});
```

- **Não ligue também** `keydown-ENTER`, `SPACE`, `ESC`, setas ou WASD, nem A, B, START e o direcional: agiria duas vezes. As outras teclas (C, H, Delete) continuam com `hotkey()`.
- Enter aciona **o item em foco**, não o amarelo. Se na sua tela Enter tem de confirmar sempre, trate em `onKey`/`onPad`. O selo ENTER do amarelo só é verdade nesse caso ou com o foco nele.
- `onMove` não é chamado na abertura. `replace` não muda o foco inicial se você não passar `start`.
- Caixa de texto aberta (`askName`): `pause(true)` antes, `pause(false)` depois.
- `obj` pode ser `pillButton`: ganha a moldura por fora.

## `footer.ts`

```ts
interface FootBtn { label; act; key: string; pad: number; w?; icon?: IconId; x?; tone? }
footer(scene, { back, main?, extra? }): FootItem[]     // ordem: voltar, extras, amarelo
footerSlots(portrait, HH, back, extra, main)           // só as posições
```

- **O rodapé já liga a tecla e o botão dos extras** (o contrato dizia que era da cena): não chame `hotkey` neles. ESC e B são do `back` do `focusNav`; ENTER e A acionam o item em foco.
- Com caixa de texto aberta, os extras continuam ouvindo: proteja o `act` (`if (this.typing) return`).
- Sem amarelo, os extras encostam à direita; com ele, ficam no meio. `x` e `w` só valem deitado.
- Em pé, extras em `HH - 310` e VOLTAR com o amarelo em `HH - 130`.
- Trocar o texto depois: `items[1].obj.setLabel('O BÁSICO')`.

## `icons.ts`

```ts
type IconId = 'gear' | 'pencil' | 'sound' | 'mute' | 'globe' | 'download' | 'exit' | 'versus' | 'coop' | 'online' | 'plus' | 'trash';
icon(scene, x, y, id, size?): Image                    // 48; versus, coop e online: 72
iconButton(scene, x, y, id, act, { size?, text? }): Card & { setIcon(id): void }
```

```ts
const som = iconButton(this, 1032, 48, muted ? 'mute' : 'sound', () => { toggle(); som.setIcon(muted ? 'mute' : 'sound'); });
iconButton(this, 1132, 48, 'globe', openLang, { text: 'PT' });    // 104 de largura
```

`size` vira a escala inteira mais próxima. Use múltiplos de 16 (24 nos três modos). No botão, `size` é a altura.

## `deviceart.ts`

```ts
type DeviceArtId = 'kb' | 'kb-left' | 'kb-right' | 'pad' | 'phone' | 'phone-half' | 'hand' | 'mouse' | 'cpu';
deviceArt(scene, x, y, id, { w, h, tint?, off?, half?: 1 | 2, px? }): DeviceArt   // wake(), setOff(on)
deviceArtId(d: DeviceId): DeviceArtId                  // gestos: mão no toque, mouse fora dele
deviceText(scene, d): { name, detail }                 // textos da seção 4
```

```ts
const a = deviceArt(this, 0, -80, 'phone-half', { w: 240, h: 150, tint: PLAYER_TINT[1], half: 2 });
a.wake();   // uma tecla afunda uma vez: use ao trocar de aparelho
```

- Escala inteira que cabe em `w` x `h`, até 3 px por pixel (5 em pé). Reserve 198x138 deitado; na prateleira, 132x92 (sai a 2 px).
- `deviceArtId` nunca devolve `phone-half`: escolha-o quando BOTÕES for dos dois. Em pé, `half: 2` já sai de cabeça para baixo.
- `inputMode()` pode mudar com a tela aberta (tocou, mexeu no mouse): use `onInputMode` para refazer o cartão de gestos.

## `inputart.ts`

```ts
type MoveId = 'walk' | 'jump' | 'attack' | 'pick' | 'guard' | 'counter' | 'crouch' | 'run' | 'reserve' | 'drop';
inputArt(scene, x, y, d, m, { w, h }): InputArt | null  // tap(1 | 2), hold(ms)
inputCodes(d, m): number[]                              // teclas da ação; vazio fora do teclado
inputParts(d, m)                                        // as peças, sem desenhar
```

```ts
const k = inputArt(this, 0, 96, 'kb-full', 'jump', { w: 260, h: 100 });
if (!k) return;            // a ação não existe neste aparelho: esconda o cartão
c.inner.add(k);
k.tap(2);                  // no instante do pulo; hold(900) para andar, defender e agachar
```

- `run` é `null` sem tecla própria e com o toque duplo desligado; `cpu` é sempre `null`.
- `walk` afunda a tecla da **direita**. `run` sem tecla própria e `reserve` fazem a sequência inteira em `hold`.
- `inputCodes('...', 'run')` é vazio quando se corre com toque duplo.
- **No dedo, `reserve` mostra a mão na caixa**: gestos não têm como guardar, só soltar.
- Altura útil: 45 ou mais deitado; gestos, 72 ou mais. `RESERVA` pede 200 de largura para mostrar também a tecla de soltar.
- Botão de toque com nome (PULA, PEGA) pede 11 px: cresce até 34 pixels de arte e, se o nome não couber no círculo, estica de lado. A letra só encolhe quando falta largura em `w`.
- Cada `tap` ou `hold` cancela o anterior. Sem "Efeitos de movimento", a tecla ainda afunda, mas mão e mouse não andam.

## `shape.ts`

Caixa de cantos redondos no lugar de `Graphics` (que refaz as curvas a cada quadro e pesa no celular). Cartão, foco e placas já usam.

```ts
interface Layer { c: number; a?: number; in: [l, t, r, b]; r?: number | [tl, tr, br, bl]; h?: number }
shape(scene, x, y, w, h, layers: Layer[]): Shape        // centrada; .draw(layers, w?, h?) troca o desenho
plate(scene, x, y, w, h, color, radius, alpha?): Shape  // uma cor só
```

```ts
const pill = plate(this, x, y, t.width + 40, 60, 0x10223a, 30);
const ring = shape(this, x, y, 200, 80, [{ c: 0x1d1a2b, in: [0, 0, 0, 0], r: 20 }, { c: 0xffb000, in: [3, 3, 3, 3], r: 17 }]);
```

- `in` é a folga de cada lado até a borda da peça. As camadas pintam na ordem da lista.
- Só o miolo estica: a textura é pequena e serve a qualquer tamanho. As que ninguém usa saem quando passam de 64; não precisa soltar nada.

## `entry.ts`

```ts
guessDevice(scene): DeviceId        guessPair(scene): [DeviceId, DeviceId]
rememberDevices(devices)            // [d] = sozinho; [a, b] = versus. Chame ao CONFIRMAR
sawHowTo(mode), markHowTo(mode)     // 'story' | 'versus'
deviceReady(scene, d): boolean      // dá para jogar com ele agora?
pairOk([a, b]): boolean             // a dupla pode jogar junta?
```

```ts
const d = guessDevice(this);
setSoloChoice(d);                   // sem isto a Vila volta a trocar de aparelho
this.scene.start(completedCount() > 0 ? 'village' : 'map', { devices: [d], area: 'prologo' });
```

O navegador só mostra o controle depois do primeiro botão: refaça a conta quando `connectedPads(this).length` mudar.

## Conferir e textos

Textos novos do kit em `textos-kit.json`. Até serem registrados, eles saem em português nos outros idiomas.
Testes: `npx vitest run src/ui`.
