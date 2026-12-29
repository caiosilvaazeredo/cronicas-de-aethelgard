# Rodada 1: família `explicacoes`

Fotos em `validacao/responsivo/rodada-1/capturas/<tela>__<aparelho>__pt-BR.jpg`; código em `src/`. Medidas em px de CSS, salvo "px do jogo".
**(só pelo código)** = não aparece em foto; confirmar ao corrigir. Só pt-BR foi fotografado.

**Cada frase em português é a chave dos 11 dicionários** (`i18n/locales/*.json`). Frase trocada sem a chave nova aparece em português nos
outros idiomas, e `locales.test.ts` não acusa a falta. Nas frases, PULAR, ATACAR, DEFENDER e PEGAR ficam em maiúsculas: `say()` os troca
pelo botão da pessoa.

### EXP-01 — Como jogar: letra de 5,7 a 8,7 px, com meia tela vazia em volta
**Gravidade** S1 · **Onde** as cinco `comojogar_*`, nos celulares e no dobrável (a janela quadrada fica em 7,7 a 9,1).
**Evidência** 667×375: regras 6,8, legendas 7,8 a 8,3, PULA/DEF/ATQ 5,7. 320×568: regras 6,0. 390×844: regras 7,3. Em `comojogar_toque__cel-em-pe`
sobra um terço da tela vazio sob as regras; deitado, o painel único usa 520 dos 1280 px do jogo. Botões VOLTAR/JOGAR: 27 a 35 de altura.
**Causa** `scenes/HowToScene.ts:11` (17 px), `:140-145`, `:255-259`, `:278-284`, `:304` (11 px), `:353` e `:358` (13 px × 1,85 em pé); colunas e alturas fixas em `:319-330`.
**Proposta** Textos com `fpx(base)`, etiquetas com `fpx(base, 11)`.
- Deitado, 1 jogador, `compact()`: painel de 1100×300, desenho à esquerda e legenda em 2 colunas de 3. Regras em caixa de 1200 px do jogo,
  3 colunas, no máximo 2 linhas de 25 letras (frases em EXP-10).
- Deitado, 2 jogadores: legenda em 2 colunas de 3 (passo 245), teclado desenhado menor.
- Em pé: regras em 1 coluna × 6 linhas, letra de 40 a 48 px do jogo, linha de 120 a 150, ocupando do fim do painel até os botões.
- Botões com altura mínima `tapSize(…, 40)`. O computador não muda.

### EXP-02 — Lembrança cortada pela faixa do HUD em pé
**Gravidade** S1 · **Onde** `lembranca`, 390×844 e dobrável.
**Evidência** `lembranca__cel-em-pe`: a primeira linha ("Penas no peitoril de uma janela.") está cortada ao meio e o título "LEMBRANÇA" sumiu sob o MENU.
**Causa** `scenes/GameScene.ts:1905` e `:1915`: `h * 0.24` com `setScrollFactor(0)`, mas a câmera em pé tem zoom em torno do centro. Com zoom 2,2 o ponto cai
em 0,5 − 0,26 × 2,2 = −7% da altura, fora da faixa.
**Proposta** `y = h/2 - 0.26 * h / cam.zoom` para o título e `+ 22` para o texto. Com zoom 1 dá o mesmo valor de hoje. Título com pelo menos 11 px (hoje 8,7 em 320).

### EXP-03 — Memória ampliada 1,5× e cortada em monitor grande
**Gravidade** S1 · **Onde** `memoria`, ultralarga. Deve valer para toda janela de computador com mais de ~1400 px (Alta resolução ligada).
**Evidência** `memoria__ultralarga`: título e CONTINUAR fora da tela, cena ampliada a partir do canto de baixo à esquerda. O texto quebra em 970 px do jogo,
que viram 1455: o fim de cada linha cheia sai da tela. O auditor não acusou nada, porque mede a posição pedida e não a desenhada.
**Causa** Provável, a confirmar: `ui/hires.ts:59-75`. O `viewport` ampliado para a tela continua valendo quando o `postFX` da câmera (`MemoryScene.ts:74-76`) passa a
desenhar numa textura interna de 1280×720. A mesma mistura existe em `GameScene.ts:3133` e `:3798` (voo noturno, desenho antigo) e no modo foto (`UIScene.ts:810`).
**Proposta** Guardar o último `viewport`/`scissor` pedido e reaplicá-lo em `bindFramebuffer` quando `onScreen` mudar. Testar memória, foto com filtro e as duas
cenas com efeito em 1920×1080 e 2560×1080.

### EXP-04 — Dica do voo escondida atrás do retrato, citando botões que não existem no toque
**Gravidade** S1 · **Onde** `fala`, celulares deitados e tablet deitado.
**Evidência** `fala__cel-deitado`: retrato, nome e vidas cobrem o começo das 3 linhas; sobra "/ DEFENDER (GRITO): GRITO SÔNICO". Letra 9,4 a 9,7.
No toque os botões são o manche, TIRO e GRITO; o texto fala de setas, ATACAR e PEGAR.
**Causa** `game/shmup.ts:470` põe a dica no alto à esquerda supondo o HUD embaixo, mas no toque ele fica em cima. Texto único em `:460-461`, sem `say()`.
**Proposta** Com HUD no alto, descer a dica para baixo dele (y ≥ 175 px do jogo) e usar `fpx(18)`. Uma frase por controle:
- toque: `Manche: voar` / `Segure TIRO: atirar` / `GRITO: grito sônico`
- teclado e controle: `Setas ou manche: voar` / `Segure ATACAR: atirar` / `PEGAR: grito sônico`, com `say()`
- gestos: `Arraste: voar` / `Segundo dedo: atirar` (no voo, defender atira: `controls.ts`, `attackHeld`). Sem a terceira linha quando a montaria não grita.

### EXP-05 — Placas das fases: 6 a 8 px no celular
**Gravidade** S1 · **Onde** `placa`, `aviso_placa`, `lembranca`: 7,3 (667×375), 7,6 (844×390), 6,1 (320×568), 8,3 (dobrável), 9,1 (janela quadrada).
São 77 placas de fase e 13 do coop, e é nelas que o jogo ensina.
**Causa** `game/level.ts:4877`: `textPx(14)` em px do mundo, sem olhar a escala nem o zoom da câmera.
**Proposta** Letra = maior entre `textPx(14)` e `12 / (cssScale() × zoom)`, com teto de 31. Em 844×390 dá 22 px do jogo. A tábua já cresce com o texto:
20 letras por linha ocupam ~265 px do jogo. Limite: **3 linhas de até 21 letras**. Redesenhar as placas em `relayout()`, porque o zoom muda ao girar.

Reescrever (`\n` = quebra; as placas fora da lista ficam como estão):

| `level.ts` | Frase nova |
|---|---|
| 405 | `ATACAR na hora\ndo golpe: CONTRA!` ("ATAQUE" não vira o botão) |
| 562 `SIGN_DASH` | `CORRA! 2× na direção\ne segure. No fim,\npulo duplo.` |
| 611 | `A CASA ENGANA.\nSiga a LUA.\nPEGAR: entrar.` |
| 653 | `PORTA TRANCADA.\nAche a CHAVE.` |
| 654 | `Golpeie a ALAVANCA:\na ponte dura pouco!` |
| 697 | `Acenda as 3 VELAS\nGRANDES e a porta\nabre.` |
| 817, 1733, 2916 | `Entre no VENTO: sobe.\nSegure PULAR: plana.` |
| 852 | `PEGAR: levanta a\nchave. Leve à PORTA.\n▲ sobe a escada.` |
| 853 | `Com a chave não há\npulo duplo: pise na\nMOITA ROSA.` |
| 874 | `Agachado + PULAR:\nsalto bem mais alto.` |
| 938 | `ATACAR na árvore:\nela cai e vira ponte.` |
| 960 | `PICARETA: pule na\nparede e suba\n2 blocos.` (hoje não diz o limite) |
| 1102 | `Área bônus!\nA chave está no fim.` |
| 1196 | `Bata no caranguejo:\na chave cai!` |
| 1226 | `A maré vai subir:\nfique no alto!` |
| 1325 | `Bala de canhão:\npule ou defenda!` |
| 1374, 2725 | `PULAR: sobe.\n▼: desce.` (no toque não há ▲ debaixo d'água) |
| 1410 | `A ALAVANCA sobe\ne baixa a maré.` |
| 1819, 2392 | `Acenda as 3 TOCHAS\nGRANDES e a saída\nabre.` |
| 1925 | `A chave está no\nninho, lá em cima.` |
| 1927 | `PEGAR: solte a chave.\nBata na alavanca e\npegue de novo.` |
| 2162 | `Bosque dos Gnomos.\nCuidado: bolotas!` |
| 2282 | `Vire aranha e suba.\nO lagarto fica na\ncaixa RESERVA.` |
| 2340 | `Poeira no teto:\nlá vem pedra!` |
| 2373 | `Caiu poeira? A pedra\nvem logo atrás!` |
| 3203 | `ATACAR golpeia.\nDEFENDER bloqueia.` |
| 3204 | `Segure DEFENDER.\nATACAR na hora do\ngolpe: CONTRA!` |

`game/coopLevels.ts`: 52 `A tela só anda com\nos DOIS na borda.` · 59 `Derrotou? Vire ele.\nPasse a forma: tecla\nsob o retrato.` (no toque, `…\nPASSA joga a forma\nao parceiro.`) ·
70 `Suba na cabeça do\noutro: a alavanca\nacende a escada.` · 80 `Caiu? Vira balão.\nSegure ATACAR perto\ndele e ele volta.` · 149 `Um pisa na placa, o\noutro passa. Depois,\ntroquem.` ·
159 `Maré alta: suba no\ncaixote. Um sobe\nno outro.` · 172 `Vão largo: o LAGARTO\nnada até lá e PASSA\na forma.` · 180 `A maré cobre a placa\ndo fundo. Use a seca,\naqui em cima.` ·
254 `Passem a aranha de\num para o outro, bem\nrápido.` · 272 `Alguém embaixo? Volte\ne use a alavanca do\ngalho.` · 287 `PORTA DA DUPLA.\nOlhe o casulo antes\nde pisar.` ·
346 `O troll defende a\nFRENTE. Um distrai,\no outro bate atrás.`

### EXP-06 — Frase de abertura some antes de dar para ler
**Gravidade** S2 · **Onde** todos os aparelhos, em quase toda fase **(tempo só pelo código)**.
**Evidência** A frase fica 3,0 s. A 60 ms por letra cabem 50 letras: **95 das 97 aberturas passam disso** (média 75, máximo 100, que pede 6 s).
As habilidades emprestadas ficam 4,0 s, e a da Cambalhota tem 148 letras (8,9 s). A placa do gatilho da Oficina fica 3 s e aceita 80 letras (4,8 s).
Além disso, `placa__cel-em-pe` mostra a abertura e `aviso_placa__cel-em-pe-pequeno` mostra as duas no mesmo lugar, uma por cima da outra.
**Causa** `scenes/UIScene.ts:284` (`ms + 1400`), `GameScene.ts:770` (1600), `:612` (2600, a cada 4200) e `:4010` (3000 fixo). `signText` (`UIScene.ts:207`) não apaga o banner.
**Proposta** Tempo da frase = `max(3000, letras × 60)` sobre o texto já traduzido. Ajustar junto quem espera por ela: `beatBusyUntil` (`GameScene.ts:775`, 3800),
habilidades (3400 e passo 4200) e a dica do voo (`shmup.ts:454`, 3700). Em `signText`, chamar `clearBanner()` e usar a mesma conta. Encurtar as mais longas:

| `level.ts` | Frase nova |
|---|---|
| 518 | `A forja do Minotauro Rubro. Derrote todos para abrir cada portão.` |
| 773 | `Uma onda de lava vem atrás! Corra, pule e use a tirolesa.` |
| 847 | `Leve a chave dourada até a porta. Há 3 presentes escondidos.` |
| 978 | `Corrida e tiro! Segure ATACAR para disparar ossos sem parar.` |
| 1038 | `Montado no príncipe: ondas de inimigos e, no fim, o Diabrete Gigante!` |
| 1053 | `Proteja a urna dos dois lados! Três toques nela e recomeça.` |
| 1070 | `Uma árvore oca. Leve a chave até a porta, lá no alto.` |
| 1150 | `A caveira entrou num desenho de 1930! Segure ATACAR para atirar.` |
| 1174 | `Um caranguejo fugiu com a chave! Bata nele e leve-a até a porta.` |
| 1339 | `Na água você vira Tubarão! PULAR sobe, ▼ desce.` |
| 1388 | `Alavancas mudam a maré: a alta ergue caixotes, a baixa abre caminhos.` |
| 1423 | `O convés afundou no meio. Atravesse pelo alto dos mastros!` |
| 1468 | `Corais que queimam e a maré que não para. Depois daqui, o Rei.` |
| 1747 | `O Rei Gnoll guarda o segundo fragmento. Ele salta, uiva e joga ossos!` |
| 1943 | `A montanha de fogo. Gêiser borbulhando? Espere o fogo passar!` |
| 1971 | `A lava sobe como maré. Fique no alto ou em cima do basalto!` |
| 2004 | `Os gêiseres disparam em sequência. Pegue o ritmo e passe.` |
| 2040 | `Corrida e tiro! Diabretes, minotauros e lagartos de fogo.` |
| 2058 | `As lajes afundam na lava depois de pisadas. Cuidado com os canhões.` |
| 2099 | `Quebre as pedras de ouro: no ar, ▼ + ATACAR. Depois, chave e porta.` |
| 2129 | `O coração da montanha. Derrote todos para abrir cada portão.` (corrige "inimigos dela") |
| 2157 | `O bosque dos gnomos. Eles atiram bolotas e rolam toras.` |
| 2174 | `Parede alta demais? Caia num cogumelo: ele te lança lá no alto!` |
| 2329 | `As minas dos goblins. Poeira caindo do teto avisa: lá vem pedra!` |
| 2668 | `Um caranguejo do brejo levou a chave da casa. Bata nele!` |
| 2700 | `Na lagoa você vira Lagarto e nada. PULAR sobe, ▼ desce.` |
| 2792 | `O Rei Lagarto nunca dorme. Cuidado com o veneno e a língua.` |
| 2814 | `As nuvens em brasa somem depois de pisadas. Não caia no vazio.` |
| 2969 | `O cofre dos diabretes. Use as moitas rosa e a alavanca de cor.` |

`game/abilities.ts` (`how`): Mãos de Osso `PEGAR levanta chaves e ovelhas; de novo, solta. ATACAR arremessa.` · Cambalhota `Agachado + PULAR: salto bem alto. Correndo, vire e pule: cambalhota.` ·
Martelo `No ar, ▼ + ATACAR: martelada que quebra pedra de ouro.` · Machado `ATACAR derruba a árvore para onde você olha: ela vira ponte.` · Picareta `No ar, encoste na parede: você sobe 2 blocos.`

### EXP-07 — Como jogar com dois jogadores em pé: painel cobre o título
**Gravidade** S2 · **Onde** `comojogar_vs`: tablet em pé e 320×568.
**Evidência** No tablet em pé só aparece o topo das letras de COMO JOGAR; os dois painéis se encostam e os botões ficam em cima da caixa de regras.
Em 320×568 o painel toca o título. Com 1 jogador em pé, o ícone dos itens sai da caixa de regras pela esquerda.
**Causa** `HowToScene.ts:47-51`: posições proporcionais à altura (`HH / 2770`), mas a escala dos painéis encolhe menos. Ícones: `:356` (margem de 40).
**Proposta** Empilhar em vez de posicionar: início em `230 + topPad`, painel, folga de 24, painel, folga de 32, regras, botões. A escala dos painéis sai do espaço que sobra
(no máximo 30% da altura útil cada). Margem dos ícones: 70.

### EXP-08 — Dicas de carregamento: tempo curto, frases longas e botão errado
**Gravidade** S2 · **Onde** `carregando`: 8,6 px em 320×568; "qualquer tecla ou toque para pular" entre 7,5 e 9,2 nos celulares.
**Evidência** A tela dura 3,2 s (53 letras), e **54 das 56 dicas passam disso** (média 79, máximo 119). Em `carregando__cel-deitado-pequeno` a abelha e o morcego voam por cima do nome da fase.
**Causa** `scenes/LoadingScene.ts:64` (3200 fixo) e `:67`; `ui/loading.ts:276` (troca a cada 4200) e `:265` (letra); `data/tips.ts`; voo em `loading.ts`, caso `flight` (−150 px).
**Proposta** Duração = `clamp(letras × 60, 3200, 5000)`: pular continua valendo após 0,5 s. No carregamento inicial, trocar a dica após `max(4200, letras × 60)`. Letra com `fpx`.
No `flight`, altura −100/−70 quando deitado. Aviso por `inputMode()`: `toque para pular` / `qualquer tecla para pular` / `qualquer botão para pular`.
Passar o texto por `say()` com o controle de `data.devices[0]`. Reescrever, todas com até 83 letras:

| Dica atual (começo) | Frase nova |
|---|---|
| ATAQUE bem na hora | `ATACAR bem na hora do golpe inimigo: CONTRA! Quebra a defesa e devolve tiros.` |
| A defesa sem escudo | `A defesa só protege a frente. Cuidado com quem vem por trás.` |
| Agache e aperte PEGAR | `Agachado, PEGAR guarda o item na RESERVA em vez de transformar.` |
| A caixa de reserva | toque: `Toque na caixa RESERVA: o item guardado cai do céu.` · teclado: `R solta o item da RESERVA: ele cai do céu.` · controle: `SELECT solta…` (tecla de `actionKey(…, 'reserve')`) |
| Já transformado | `Pegou outro item transformado? A forma antiga vai para a RESERVA, se couber.` |
| Ao renascer | `Ao renascer, o item da RESERVA cai perto de você.` |
| Toque duas vezes | `Para correr: 2× na direção e segure. Há plataformas que só se alcançam assim.` |
| Pulo duplo | `PULAR de novo no ar: pulo duplo. O segundo é um pouco mais baixo.` |
| Morcegos e abelhas | `Morcegos e abelhas voam: segure PULAR no ar.` |
| Tubarões nadam | `Tubarões nadam: ▼ mergulha, PULAR salta para fora.` |
| A maré sobe | `Caixotes boiam: na maré alta, viram plataforma.` |
| Chefes avisam | `Chefes avisam antes de atacar. Observe primeiro, ataque depois.` |
| Na pausa (ESC ou P) | `Na pausa dá para mudar a música, o tremor da tela e as cores.` |
| Na escuridão | `No escuro, fique perto das tochas: a luz mostra o caminho.` |
| No versus | `No versus, derrube o rival e corra para o lado dele. Chegou ao fim, venceu.` |
| Inimigos derrotados | `Inimigos, presentes e fases dão ouro. Gaste no Empório, no mapa do mundo.` |
| Osso Teimoso | `Osso Teimoso, do Empório: transformado, o golpe fatal só desfaz a forma.` |
| A dona do Empório | `A dona do Empório é uma ovelha que responde por placas. E cobra caro.` |
| Dizem que a ovelha | `Dizem que a ovelha do Empório já conhecia a caveira antes da praia.` |
| Toda a música | `Toda a música do jogo é tocada pelo próprio código, sem arquivo de áudio.` |
| A caveira consegue | `A caveira vira 11 criaturas. E faz piada na primeira vez de cada uma.` |
| Gnolls caçam | `Gnolls roem ossos antigos. Por isso o osso deles transforma a caveira.` |
| O Minotauro Rubro | `O Minotauro Rubro martela há tanto tempo que a lava em volta esfriou.` |
| Os gnomos do bosque | `Os gnomos plantam uma bolota por visitante expulso. O bosque é enorme.` |
| Tubarões da maré | `Os arpões dos tubarões vêm de navios afundados. Alguns têm nome gravado.` |
| Lagartos do pântano | `Lagartos trocam de pele uma vez por ano e guardam a velha como troféu.` |
| Bosque: cogumelos | `Cogumelos grandes são molas. Peso em cima da placa abre portões.` |
| Céu: correntes | `O vento te leva para cima. Segure PULAR no alto e plane até a outra ilha.` |

### EXP-09 — A explicação cita botão que não é o da pessoa
**Gravidade** S2 · **Onde** Como jogar, história e avisos dentro da fase **(só pelo código, menos onde há foto)**.
**Evidência e causa**
- Como jogar mostra teclas fixas (`HowToScene.ts:112-122`, `:241-248`). Quem usou "Trocar botões" vê a tecla antiga aqui e a nova na placa.
- Predefinição 1: a tela ensina só `W` para pular (`:114`); as placas dizem `[ESPAÇO]` (`buttons.ts:35`). As duas funcionam (`controls.ts:83`).
- A história usa `tr()` e não `say()` (`StoryScene.ts:229`): "Segura ATACAR" aparece no celular, onde o botão é ATQ (`lore.ts:644`, `:704`, `:754`…).
  `setButtonDevice` só é chamado em `GameScene.ts:520`, depois da conversa.
- O aviso ao se transformar (`GameScene.ts:3609-3619`) não usa `say()` e tem 16 px do jogo (8,7 em 844×390).
**Proposta** Chips do Como jogar vindos de `actionKey(d, ação)`; na Predefinição 1, `W  Esp`. `setButtonDevice()` em `StoryScene.init` e `HowToScene.init` quando há 1 jogador na história.
`say()` na fala da história e no aviso de transformação, este com `fpx(16)` e 60 ms por letra: `Segure PULAR no ar: voa` · `Encoste na parede: sobe` · `Nada! ▼ mergulha, PULAR sai da água`.

### EXP-10 — Como jogar: regras confusas, desenho do celular errado, linha estourando
**Gravidade** S2 · **Onde** todas as `comojogar_*`, inclusive no computador.
**Evidência** "Um golpe mata. Você também!" parece dizer que você também mata. "5 cenários" é falso em várias fases (a de `placa` mostra 2 bolinhas). "Chegue ao seu fim!" soa como morrer.
`comojogar_toque`: o celular desenhado tem 5 círculos sem nome; o jogo tem 7 botões, com ▼ sob as setas. PULA e PEGA estouram o círculo da legenda.
`comojogar_gestos`: "2 dedos ou botão dir.: defender" encosta na borda do painel, também no computador, e mistura dedo com mouse. Correr e a RESERVA não são ensinados.
**Causa** `HowToScene.ts:266-284`, `:292-310`, `:320-326`; `ui/devices.ts:126-141`.
**Proposta** Regras, com `say()` quando houver 1 jogador:
1. `Um golpe derruba.\nVale para você também!`
2. `DEFENDER bloqueia.\nATACAR na hora: CONTRA!`
3. `Agache: foge de tiros\ne bate embaixo.`
4. `PULAR de novo no ar:\npulo duplo.`
5. `PEGAR em cima de um item:\nvocê vira a criatura.`
6. história `Chegue ao fim da fase,\ndo outro lado.` · versus `Derrubou o rival? Corra\naté o lado dele e vença.`

Desenho do celular: usar as posições e nomes de `touchLayout()`, na proporção do aparelho (em pé, celular em pé). Etiqueta em cápsula, não em círculo.
Rodapé do painel, no lugar de "Celular deitado ou em pé…": toque `Correr: 2× em ◀ ou ▶ e segure.` · teclado `Correr: Shift ou 2× na direção. RESERVA: R.` (Shift só no teclado inteiro; na Predefinição 2 é `,`) ·
controle `LB e RB também defendem. RESERVA: SELECT.`
Gestos no toque: `Arraste: anda (longe, corre)` · `Deslize ↑: pula` · `Arraste ↓: agacha` · `Toque rápido: ataca` · `Segure parado: pega` · `Segundo dedo: defende`.
Com mouse, as três últimas: `Clique: ataca` · `Segure ou botão do meio: pega` · `Botão direito: defende`. Sem rodapé.

### EXP-11 — Girar o aparelho recomeça a conversa
**Gravidade** S2 · **Onde** `historia`, `memoria`, `carregando` **(só pelo código)**.
**Evidência e causa** `main.ts:139-152` reinicia `vn` e `memory` com `lastData`, que não guarda a fala (`StoryScene.ts:79`, `MemoryScene.ts:54`: `index = -1`): quem gira na fala 8 volta à 1.
Com a escolha final aberta, a lista também se perde. `loading` nem está na lista e fica no formato antigo. A saída em `:143` (altura igual) faz a letra de `fpx` não ser recalculada quando
uma janela deitada só muda de tamanho.
**Proposta** Guardar `index` (e `chose`, `ending`) em `lastData` a cada fala e retomar nela já escrita. Incluir `loading`, retomando o tempo que falta. Reorganizar também quando `cssScale()` mudar mais de 10%.

### EXP-12 — História e memória: botões pequenos
**Gravidade** S2 · **Onde** `historia` e `memoria`, celulares e dobrável.
**Evidência** Alvos de 28 a 31 deitado e 22 a 27 em pé. PULAR com 7,2 e PRÓXIMO com 8,4 em 320×568. Em `historia__cel-em-pe-pequeno`, PRÓXIMO encosta na borda da caixa.
Tocar em qualquer lugar avança, então o pior caso é o PULAR, que fica colado no PRÓXIMO.
**Causa** `StoryScene.ts:152-158` (escala 1,3 e 0,85), `:147` (▼ de 22 px); `MemoryScene.ts:111-112`.
**Proposta** Em pé: os dois botões abaixo da caixa, lado a lado, com 44 de altura, e o texto usando a largura toda. Deitado: altura mínima de 40 e 12 de folga entre eles.
No toque, tirar o ▼, que repete o botão. Conferir "Tamanho do texto" em 125%.

### EXP-13 — Setas quase invisíveis
**Gravidade** S3 · **Onde** chips do teclado em `comojogar_teclado` e `comojogar_vs`, círculos de `comojogar_gestos`, `placa`, `fala`; também no computador.
**Evidência** `comojogar_vs__tablet-em-pe`: "← →" vira dois tracinhos no chip. `placa__computador`: a seta de "↑ sobe a escada" é bem mais fina que as letras.
**Causa** As fontes do jogo não têm ↑ ↓ ← →: vem a fonte reserva do sistema, fina (`HowToScene.ts:117-120`, `:267-269`, `level.ts:852`, `shmup.ts:460`).
**Proposta** Usar ▲ ▼ ◀ ▶, já cheias e legíveis nos botões. `buttons.ts:36` (`jump: '↑'`) também.

### EXP-14 — Textos de ajuda dos menus
**Gravidade** S2 · **Onde** `modos` e linhas de ajuda de outras telas. A posição está em MEN-02 e o critério por aparelho em MEN-05; aqui ficam só as frases.
**Evidência** `modos`: três frases fixas, iguais para as 8 opções; "(Q, K, B)" mistura teclado e controle; "Os dois começam como esqueleto" não vale para a História.
**Causa** `MenuScene.ts:379-381`; `select()` (`:596`) não troca a ajuda.
**Proposta** Uma frase, a da opção marcada, trocada em `select()`:
- HISTÓRIA `Recupere os fragmentos da coroa, fase por fase.`
- VERSUS `Um contra o outro. Quem derruba o rival avança até o lado dele.`
- COOP `Dois sentinelas, uma dupla. Um depende do outro.`
- ONLINE `Crie uma sala e mande o código para um amigo.`
- LIVRE `Todas as fases abertas, para treinar.`
- OFICINA `Jogue e crie fases curtas.`
- EDITOR `Monte fases completas. Melhor no computador.`
- CONFIGURAÇÕES `Som, tela, controles e acessibilidade.`

Outras linhas, por `inputMode()`:
- Controles (`ControlsScene.ts:103`) · toque `Toque em ◀ ▶ para trocar.` · teclado `Controle não aparece? Aperte um botão nele.`
- Poderes (`LoadoutScene.ts:80`) · toque `Toque num poder para marcar.` · teclado `P1: W/S e E  ·  P2: ↑/↓ e .  ·  Enter: lutar`
- Diário (`JournalScene.ts:151`) · toque `Toque numa memória para rever.` · teclado `▲ ▼ escolhe  ·  Enter revê`
- Empório (`ShopScene.ts:262`) · toque: sem linha (o botão COMPRAR basta).
- Ajuda "Tamanho do texto" (`SettingsScene.ts`) `Falas, placas e lembranças maiores.` (as placas também crescem.)

## Fora da família
No dobrável em pé sobram faixas vazias no alto e embaixo em todas as telas: `config.ts` limita a altura a 2900, e 344×882 pede 3282. RESERVA e MENU pequenos na fase são do HUD.
Sem foto nesta rodada: balão de fala da fase (`SpeechBubble`, 17 px do mundo; a tela `fala` mostra a dica do voo), falas do coop e o carregamento inicial.

## O que está bom
- As placas já trocam a ação pelo botão certo: `[E]` no teclado e `[PEGA]` no toque, na mesma fase.
- O ▲ aparece no toque perto de escadas e portas, então "▲ sobe a escada" faz sentido.
- Texto da história: 12 px ou mais em 844×390 e 390×844, com quebra equilibrada; avança tocando em qualquer lugar.
- Lembranças e falas soltas já duram pelo tamanho do texto (55 a 58 ms por letra); basta igualar a 60.
- `placa` e `aviso_placa` no computador, e a cor de cada ação no teclado desenhado, são claros e servem de referência.
- Tom das curiosidades e boatos: bom humor e pistas sem entregar a história. Só o tamanho atrapalha.
