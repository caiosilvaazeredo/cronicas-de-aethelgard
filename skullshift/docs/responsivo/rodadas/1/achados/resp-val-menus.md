# Rodada 1 — família `menus`

Fotos em `validacao/responsivo/rodada-1/capturas/<tela>__<aparelho>__pt-BR.jpg`; código em `src/scenes/`. "px do jogo" é a medida
no canvas; o resto é px de CSS. Achados marcados **(só pelo código)** não aparecem em nenhuma foto: confirmar ao corrigir.
As capturas são só em pt-BR, com saves vazios e sem a aba AJUDA: outros idiomas, save preenchido e AJUDA não foram vistos.

### MEN-01 — INSTALAR nasce em cima de VOLUME (e SAIR também)
**Gravidade** S1 · **Onde** `titulo`: todo iPhone/iPad fora do app e todo navegador que oferece instalar; SAIR na versão de computador.
**Evidência** (só pelo código) INSTALAR e VOLUME usam o mesmo ponto (W-120, 124), mesma largura e escala: um cobre o outro inteiro. Em pé,
INSTALAR ocupa x 924-1256 e MÚSICA 702-978: 54 px do jogo sobrepostos. O auditor não dispara o convite de instalar, por isso não há foto.
**Causa** `MenuScene.ts:303-304` contra `:289-293`.
**Proposta** Deitado: INSTALAR/SAIR em (W-120, 272), quarto da coluna. Em pé: no canto de baixo à direita, (W-190, HH-110), par do EDITOR;
no tablet em pé a dica dessa faixa sai (MEN-05). Auditar com `beforeinstallprompt` simulado.

### MEN-02 — Lista de modos: ajuda por cima das opções e alvos finos demais
**Gravidade** S1 no tablet em pé, S2 nos celulares e tablet deitado · **Onde** `modos`.
**Evidência** `modos__tablet-em-pe`: "Na próxima tela..." escrito sobre CONFIGURAÇÕES; a linha "FASE n" do Versus (y 1330) cai na mesma faixa.
Distância entre opções: 19 px (667×375), 20 (844×390), 23 (320), 24 (344), 27 (390), 29 (tablet deitado). As áreas de toque se
sobrepõem, então o dedo escolhe a vizinha. O auditor só acusou como "colisao", não como "dedo". Deitado, a lista cruza casas, grama e pedra.
**Causa** `MenuScene.ts:32-33` (36 e 90 fixos), `:341` (início fixo) e `:377` (ajuda centrada no mar, sem olhar o fim da lista).
**Proposta** No toque, opções como botões com fundo. Deitado: grade 2×4, botões de 560×80 px do jogo, passo 92, primeira linha em y 250,
logo reduzido em y 90. Em pé: passo `tapSize(90, 44)` (144 em 390×844, 176 em 320×568), limitado a `(HH - 520 - 260) / 8`.
A ajuda começa abaixo da última opção e da linha FASE. No computador, manter a lista atual.

### MEN-03 — No toque não há como voltar de `modos` ao título
**Gravidade** S1 · **Onde** `modos`, todos os aparelhos de toque.
**Evidência** (código e fotos) Nenhum botão VOLTAR na prancha. Só Esc ou B voltam. Depois de JOGAR, idioma, créditos e instalar ficam
inacessíveis até recarregar a página: as outras telas voltam para `modes`.
**Causa** `MenuScene.ts:400` e `:580`; não há `pillButton` no estágio `modes`.
**Proposta** `◀ VOLTAR` com selo ESC/B: deitado em (120, 50); em pé em (190, 110 + topPad), escala 1,75. Altura mínima de 40 px.

### MEN-04 — Configurações deitado: ajuda ilegível e controles pequenos
**Gravidade** S2 · **Onde** `config_0` a `config_4`, celulares deitados; alvos também no tablet deitado.
**Evidência** `config_0__cel-deitado-pequeno`: ajuda 7,3 px, DESLIGADO/LIGADO 8,9, valor 9,4; alvos: chave 23 px, − e + 23, ◀ ▶ 26
(tablet deitado: 35). O "100%" do Tremor fica em cima da borda do painel, inclusive no computador.
**Causa** `SettingsScene.ts:247` e `:271-279` (linha de 110 com letra 14 e chave de 44), `:311` (valor 30 px abaixo da trilha), `:314`, `:325`.
**Proposta** No `compact()`, duas colunas dentro da linha: à esquerda rótulo 24 e ajuda `fpx(14)` (23), largura 480, até 2 linhas; à direita
o controle, 360 de largura e 77 de altura. Slider vira `− valor +`, com botões de 77. Encurtar a ajuda que passar de 2 linhas
("Cronômetro e fantasma do recorde."). No computador, só subir o valor do slider para dentro do painel.

### MEN-05 — Dicas de teclado e controle para quem só tem toque
**Gravidade** S2 · **Onde** `titulo`, `modos`, `controles` e `controles_vs` em todo aparelho de toque; `saves`, `config_*` e `botoes` deitado.
**Evidência** "Enter · Espaço · botão A · toque" no título; "DEFESA no botão (Q, K, B)" em modos; "(teclas N / M, botão X)" em controles;
"Q / E (LB / RB) aba" a 7,8 px. Contraria o critério 3 e ocupa a faixa que falta para os botões.
**Causa** Textos fixos em `MenuScene.ts:320` e `:379-381`, `ControlsScene.ts:103`, `SlotsScene.ts:53`, `SettingsScene.ts:138`, `RemapScene.ts:61`
(o `if (!P)` olha a posição da tela, não o aparelho).
**Proposta** Escolher por `inputMode()`: no toque, sem dica no título, saves, configurações e trocar botões; em controles, só "Toque em ◀ ▶ para
trocar. ✎ muda o nome."; em modos, uma frase sobre a opção marcada (≤ 60 letras). No teclado e no controle, só os botões daquele aparelho.

### MEN-06 — Trocar botões: linhas e setas miúdas, abre no teclado e não acompanha o giro
**Gravidade** S2 · **Onde** `botoes`, todos os aparelhos de toque.
**Evidência** ◀ ▶ com 14 a 19 px nos celulares (28 a 33 nos tablets); linhas com 20 e 21 px deitado, 27 a 32 em pé, com quase metade da tela
vazia embaixo (`botoes__cel-em-pe`). Abre em "Teclado · história", inútil sem teclado. Ao girar, a cena não é refeita **(só pelo código)**.
**Causa** `RemapScene.ts:162` (teto de 110 e 46), `:168-172` (setas sem padding), `:25` (`t = 0`); `main.ts:149` não lista `remap`.
**Proposta** Setas com área `tapSize(56)`. Em pé: teto da linha 170 e `fpx(40)`. Deitado no toque: 2 colunas de 5, linhas de 84 px do jogo, painel
de 1160. Sem `hasKeyboard()`, abrir em Controle; sem controle também, avisar "Conecte um teclado ou controle". Incluir `remap` em `main.ts`,
guardando alvo e linha.

### MEN-07 — Idioma em pé: lista e VOLTAR minúsculos sobre meia tela vazia
**Gravidade** S2 · **Onde** `idioma`: celulares em pé e dobrável; deitado, linhas de 27 e 28 px.
**Evidência** `idioma__cel-em-pe`: linha 21 px, letra 10,1, botão ◄ 21 px. Em 320×568: 17 px, 8,3 e 17 px. Metade de baixo vazia.
**Causa** `LanguageScene.ts:24-28` (uma coluna, teto de 78 em pé e 62 deitado) e `:44` (botão sem `setScale` em pé).
**Proposta** Em pé: 2 colunas de 580, passo `min(180, (HH - 480) / 6)`, primeira linha em y 300, letra 48. Deitado no toque: passo 84,
altura 77, último centro em y 570. VOLTAR em pé com escala 1,8 e texto "◀  VOLTAR", como nas outras telas.

### MEN-08 — Rótulos longos saem do painel em Configurações
**Gravidade** S2 · **Onde** `config_3`: dobrável e celular em pé.
**Evidência** `config_3__dobravel-em-pe`: "BOTÕES DE TOQUE: OPACIDADE" perde o E fora da tela e "TAMANHO" cruza a borda; no 390×844 a última letra
passa da borda. É o único "cortado" da família, e nomes maiores em outros idiomas pioram.
**Causa** `SettingsScene.ts:272`: a letra cresce com `k` (até 1,84, 74 px do jogo) e não há limite de largura.
**Proposta** `fitInto(rotulo, pw - 60)` após criar e teto de 56 px na letra (17 px em 390×844). Encurtar para "Botões: opacidade" e "Botões: tamanho".

### MEN-09 — Tablet em pé: painel cobre TROCAR BOTÕES e ajuda encosta no rótulo
**Gravidade** S2 · **Onde** `config_0`, `config_3`, `config_4` no tablet em pé.
**Evidência** `config_0__tablet-em-pe`: o topo do botão some sob o painel; as colisões "rótulo × ajuda" se confirmam (as letras se tocam).
**Causa** `SettingsScene.ts:244-247`: o vão é de 667 px do jogo, mas o piso de 200 por linha pede 800 + 30. Em `:273` a ajuda fica em 64·k, dentro
da altura do rótulo quando k = 0,8.
**Proposta** Com HH < 1900, os três botões de baixo numa linha só (escala 1,2; 360 + 360 + 276 de largura), o que libera 170 px, e recalcular
`free`. Posicionar a ajuda em `rotulo.y + rotulo.height + 4`, não em fração da linha.

### MEN-10 — Escolha de controle: nome, setas e bandeja pequenos; ▶ do P1 encosta em ◀ do P2
**Gravidade** S2 · **Onde** `controles`, `controles_vs`: todos os celulares e tablet deitado; as setas coladas em todos os deitados, também no computador.
**Evidência** ◀ ▶ ✎ do nome com 18 a 23 px; "PADRÃO" 6,6 a 8,3; rótulos da bandeja 7,3 (6,5 no dobrável). No Versus as setas do meio ficam a 30 px do jogo
uma da outra e se cruzam: tocar numa pode mexer no outro jogador. Em pé com 1 jogador sobra vazio acima e abaixo.
**Causa** `ControlsScene.ts:249` (±285 com colunas a ±300), `:265-287` (placa de 36, letra 14 e 18), `:323` e `:332` (15 px × 0,9).
**Proposta** Setas grandes em ±212, dentro do painel. Placa do nome com 77 px do jogo de altura no `compact()`, setas e ✎ com `tapSize(40)`,
dividindo pela escala do painel em pé. No toque deitado, tirar da bandeja o que não está ligado e usar `fpx(15, 11)`.

### MEN-11 — Saves deitado: regra da dificuldade ilegível, botões baixos
**Gravidade** S2 · **Onde** `saves`: celulares deitados; notas também em 320×568, dobrável, 390×844 e janela 900×860.
**Evidência** "10 vidas · perigos do mar ferem" com 7,3 e 7,6 px deitado, 8,0 a 10,7 em pé, 9,8 na janela; "Novo jogo" 8,9; botões com 29 a 35 px.
O save preenchido deitado tem data de 15 px do jogo (7,8) **(só pelo código)**.
**Causa** `SlotsScene.ts:154-159` (letras 17 e 14, botão a 0,78), `:149` e `:207`.
**Proposta** No `compact()`: cartão de 460 de altura (a dica de teclado saiu), "Escolha a dificuldade:" a 23 e botões de 330×77 com a regra dentro,
em duas linhas ("FÁCIL" 24 / "10 vidas" 23). Em pé: `fpx(18)` e regra curta ("10 vidas", "6 vidas", "3 vidas · tudo mata").

### MEN-12 — Créditos: aviso de 7 px e final que o toque não consegue pular
**Gravidade** S2 no final, S3 na versão curta · **Onde** `creditos`, celulares.
**Evidência** "qualquer tecla ou toque para pular" com 6,5 a 8,1 px; deitado, cinza-claro sobre as pedras, quase some. No final **(só pelo código)**
o aviso diz "Esc para pular" e o toque só acelera. Ao girar, a tela não é refeita, pois `credits` não está em `main.ts:149`.
**Causa** `CreditsScene.ts:87`, `:150-156`.
**Proposta** `fpx(15)`, contorno `#10223a` de 5 e, no toque, "Toque para pular". No final, botão PULAR de 40 px no canto e aviso "Segure para acelerar".
No giro, refazer a versão curta e, no final, manter a altura da rolagem.

### MEN-13 — Título da tela ignora o entalhe, e no 320×568 o logo encosta nos botões
**Gravidade** S2 · **Onde** cabeçalho das telas com `backdrop` em pé; `titulo` no 320×568.
**Evidência** `titulo__cel-em-pe-pequeno`: SKULLSHIFT encosta em VOLUME e MÚSICA. Cabeçalho **(só pelo código)**: em 390×844 começa a cerca de 26 px do topo;
com entalhe de 47 px fica embaixo dele. As capturas não têm entalhe.
**Causa** `ui/backdrop.ts:25` (y 130 fixo, sem `PORTRAIT.topPad`); `MenuScene.ts:256` (mínimo de 500 sem contar o topPad de 144).
**Proposta** `y = Math.max(130, PORTRAIT.topPad + 50)` no cabeçalho, descendo junto os inícios fixos (`TAB_Y` 270, 260, 250, 300, 230). Logo em
`Math.max(500, 250 + topPad + 190, HH * 0.22)`. VOLUME e MÚSICA (30 px de altura) com escala 1,75 e `tapSize`.

### MEN-14 — Girar o aparelho em `controles` desfaz a escolha
**Gravidade** S2 · **Onde** `controles`, `controles_vs`; em grau menor `idioma` (seleção) e `config_*` (linha marcada).
**Evidência** (só pelo código) O giro refaz a cena com `lastData`, que guarda os dados de entrada: a troca feita na tela volta ao padrão. Contraria o critério 5.
**Causa** `main.ts:150`; `ControlsScene.ts:45` e `:171`; `LanguageScene.ts:30`; `SettingsScene.ts:103`.
**Proposta** Em `cycle()`, atualizar `this.lastData = { ...this.lastData, devices: [...this.choice] }`; o mesmo com `sel` e `row` nas outras duas.

## O que está bom
- Computador e ultralarga: hierarquia clara, selo de tecla em quase todo botão, foco visível (cartão amarelo, linha azul, setas em modos).
- Os selos de tecla somem no toque; JOGAR é grande e fica na zona do polegar em todos os aparelhos.
- Saves em pé: cartões largos com três botões lado a lado, bem aproveitados. Tablet em pé é o melhor aparelho em `saves`, `idioma` e `botoes`.
- Abas de Configurações em pé: três por linha, sem corte; ÁUDIO e TELA legíveis em 390×844.
- Controle conectado no meio da tela atualiza a escolha, e aparelho ausente aparece cinza.
- As demais "colisões" do auditor são falsas: área de toque da linha sob o próprio controle, e caixa do título em `botoes`.
