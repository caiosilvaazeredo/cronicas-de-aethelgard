# Rodada 1: explicações

Base: pranchas da rodada 1 (só pt-BR) e leitura do código. Nada foi jogado. Não há foto com tecla trocada, das placas da
fase 1, nem de outro idioma: o que se diz disso vem do código. "Fase 1" aqui são duas: `p_vila` (a primeira de um jogo novo,
`HowToScene.ts:500`) e `shore` (a primeira da Maré).

## Achados

### 1. A primeira fase ensina o CONTRA de um jeito que não funciona
- **Onde:** placa do 3º cenário de `p_vila`, todos os aparelhos.
- **Evidência:** `level.ts:3218`: "Segure DEFENDER. ATACAR na hora do golpe: CONTRA!". `Fighter.ts:355`: `parries()` devolve
  `false` quando `intent.guard` está ligado. Quem segura a defesa e ataca não faz o contra.
- **Por que atrapalha:** é a primeira lição de combate. Quem obedece falha e conclui que errou o tempo. "Como jogar" junta as
  duas ações no mesmo item (`HowToScene.ts:396`) e reforça a confusão.
- **Proposta:** placa `Solte a defesa.\nATACAR na hora\ndo golpe: CONTRA!`. Em "Como jogar", DEFENDER e CONTRA viram duas cenas.

### 2. "Como jogar" é uma folha para ler, não uma demonstração
- **Onde:** `comojogar_*`, 10 aparelhos; pior em `cel-em-pe`, onde as regras ocupam mais da metade da tela.
- **Evidência:** 6 linhas de legenda, 1 rodapé e 6 regras (cerca de 45 palavras) de uma vez. Os ícones são parados
  (`HowToScene.ts:405-418`): dois triângulos para pulo duplo, uma pilha de itens para "vira a criatura", uma estaca para "fim da
  fase". Nenhum se entende sem a frase. O rodapé cita a RESERVA sem dizer o que é.
- **Por que atrapalha:** contraria "mostrar antes de escrever" e "primeiro o essencial". A tela também volta a cada entrada na
  História, até para quem continua um save (`SlotsScene.ts:269-276`, `ControlsScene.ts:390`).
- **Proposta:** 4 cenas em laço com o próprio Ossian e a tecla ao lado: **ANDAR, PULAR (2×), ATACAR, PEGAR** (caveira toca o osso
  e vira Gnoll). DEFENDER, CONTRA, AGACHAR, CORRER e RESERVA ficam em "MAIS GOLPES". Save com fase vencida pula a tela; ela
  continua acessível por um botão em "Escolha o controle". Com "Efeitos de movimento" desligado: 2 quadros parados, antes e depois.

### 3. Nos gestos, várias explicações não valem
- **Onde:** `comojogar_gestos`, placas e dicas; celular, tablet e mouse.
- **Evidência:**
  - Correr é arrastar longe (`gesture.ts:129`, `controls.ts:238`), mas a dica (`tips.ts:25`) e a placa (`level.ts:568`) mandam "2× na direção".
  - "Agachado, PEGAR guarda" (`tips.ts:21`) não sai com o dedo: agachar pede arrasto acima de 55 px e pegar pede menos de 16 px
    (`gesture.ts:130` e `:148`). Só o botão do meio do mouse consegue.
  - Os símbolos "•", "••" e "+" não significam nada; "••" (segurar) parece toque duplo (`HowToScene.ts:349-351`).
  - O desenho mostra tela e mouse juntos, seja qual for o aparelho; em `cel-em-pe` ele fica minúsculo.
  - Placas e regras dizem "DEFENDER" e "PEGAR", sem o gesto (`buttons.ts:69`).
- **Por que atrapalha:** quem escolhe gestos é quem mais precisa ver o movimento, e recebe instrução de outro aparelho.
- **Proposta:** mão animada (celular) **ou** mouse animado (computador), nunca os dois. Texto só com o verbo: ANDAR, PULAR, ATACAR...
  Dar aos gestos palavras próprias em `buttonize`: ATACAR = [TOQUE], PEGAR = [SEGURE], DEFENDER = [2 DEDOS] ou [BOTÃO DIREITO].
  Campo `gesture` nas dicas; esconder a de guardar agachado até existir um gesto para ela.

### 4. No versus, o teclado do jogador 2 não acende DEFENDER nem PEGAR
- **Onde:** `comojogar_vs`, todos os aparelhos; claro em `comojogar_vs__computador`.
- **Evidência:** as etiquetas SHIFT (ciano) e PONTO (dourado) existem, mas nenhuma tecla dessas cores acende. `KEY_AT`
  (`HowToScene.ts:41-44`) não tem Shift, ponto nem vírgula; código sem posição é ignorado (`:281`). O mesmo vale para troca por
  Ctrl, Alt, `/` ou teclado numérico. O rodapé mostra `RESERVA: [,]`, que quase não se lê.
- **Por que atrapalha:** duas das seis ações do P2 somem do desenho, justamente as teclas mais difíceis de achar.
- **Proposta:** completar `KEY_AT`; tecla fora do desenho vira uma tecla solta ao lado. Usar `keyTag` também no rodapé:
  "Ponto", "Vírgula".

### 5. As placas de pulo e corrida não mostram a tecla da pessoa
- **Onde:** Escadaria da Maré (`stairs`), 4 placas; todos os aparelhos.
- **Evidência:** `level.ts:567` escreve "pule" em minúsculas, e a troca por tecla só reconhece `PULAR` (`buttons.ts:18`).
  `level.ts:568` só fala em "2× na direção", mas no teclado inteiro o Shift corre (`controls.ts:76`). Com "Correr com toque duplo"
  desligado (`controls.ts:243`), placa, dica e rodapé (`HowToScene.ts:196`, `:216`) ensinam algo que não funciona.
- **Por que atrapalha:** o vão de 7 tiles só passa correndo (`level.ts:557`): é onde a tecla certa mais importa.
- **Proposta:** `PULAR 2×:\npulo duplo.` e `CORRER e, no fim,\nPULAR 2×.`, com CORRER virando [SHIFT], [2× ▶] ou [ARRASTE LONGE]
  conforme o aparelho e os ajustes.

### 6. No toque, a mesma informação aparece duas vezes e se atropela
- **Onde:** `comojogar_toque`, celulares deitados e em pé.
- **Evidência:** em `cel-em-pe`, "PEGA" encosta em "PULA" e os nomes vazam dos círculos; em `cel-deitado-pequeno`, PEGA, DEF e ATQ se
  tocam. Ao lado, a legenda repete tudo: "PULA PULAR", "PEGA PEGAR". A RESERVA não é citada, embora se use tocando a caixa.
- **Por que atrapalha:** são 12 rótulos para 6 botões que, na fase, já têm o nome escrito.
- **Proposta:** tirar a legenda. O botão de verdade aparece grande ao lado de cada cena do achado 2 e pulsa na hora da ação.

### 7. O contra é repetido quatro vezes; pular e pegar não têm placa no começo
- **Onde:** "Como jogar", `p_vila`, `shore`, dicas.
- **Evidência:** CONTRA está em `HowToScene.ts:396`, `level.ts:3218`, `level.ts:407` e `tips.ts:19`. As placas de `p_vila` são só de combate
  (`level.ts:3217-3218`), mas o caminho já pede pulo (vão em `:3217`, degraus em `:3219`). A primeira placa de pulo duplo está
  na Escadaria, área do Santuário (`areas.ts:149`).
- **Por que atrapalha:** o avançado se repete e o básico depende de ter lido a folha anterior.
- **Proposta:** uma lição por lugar, na hora do uso. `p_vila`: PULAR antes do primeiro vão, ATACAR/DEFENDER, CONTRA, PULAR 2× nos degraus.
  `shore`: trocar o contra por PEGAR, junto do primeiro item (`level.ts:402`). Não verifiquei se o aviso sobre o item já basta.

### 8. As dicas de carregamento ignoram o que a pessoa já viu
- **Onde:** `carregando`, todos os aparelhos.
- **Evidência:** `tipsFor` (`tips.ts:81-86`) sorteia entre 44 gerais; a tela mostra uma só (`LoadingScene.ts:81`, `hold: true`). O prólogo não tem
  dica própria: a primeira de todas pode ser sobre Empório, maré ou versus. "Aranhas penduradas..." quebra e deixa "correndo."
  sozinho em `computador` e `cel-deitado`.
- **Por que atrapalha:** gasta a única frase da tela com algo que ainda não existe para o jogador.
- **Proposta:** `area: 'prologo'` com 3 dicas básicas; dica de versus só no versus; dica de mecânica só depois da área dela; não
  repetir as últimas 5. Alvo de 50 letras por dica (hoje o teste aceita 84, `explicacoes.test.ts:20`).

### 9. Título e escolha de controle explicam o óbvio e usam palavra técnica
- **Onde:** `titulo` e `controles`.
- **Evidência:** em `titulo__computador`, o selo ENTER e, logo abaixo, "Enter: jogar" (`MenuScene.ts:345`). "Predefinição 1/2" e
  "Botões virtuais" (`controls.ts:58-62`) não dizem nada a quem nunca jogou. "Controle não aparece?" continua para quem já está
  usando um controle (`ControlsScene.ts:122`).
- **Por que atrapalha:** texto que não ajuda a decidir ensina a ignorar os textos que ajudam.
- **Proposta:** ver a lista abaixo; a frase do controle só aparece quando nenhum está conectado.

### 10. Uma placa, três lições
- **Onde:** placa da chave (`level.ts:858`), a única fotografada; pior em `cel-em-pe-pequeno`.
- **Evidência:** em `placa__cel-em-pe-pequeno` a tábua sai cortada na borda direita na chegada. Ela junta pegar, levar e subir.
  "▲ sobe a escada" cita um botão que não está visível na foto do toque (não verifiquei se surge perto da escada).
- **Por que atrapalha:** não se lê inteira sem andar, e o ▲ não é encontrado.
- **Proposta:** `PEGAR a chave.\nLeve à PORTA.`; a escada ganha só um ▲ desenhado nela.

## Lista de textos e proposta mais curta

### Como jogar (`HowToScene.ts`)
| Hoje | Proposta |
|---|---|
| Mover / Pular / Agachar / Defender / Atacar / Pegar item | ficam; "Pegar" em todos os aparelhos |
| Um golpe derruba. Vale para você também! | Um golpe derruba. Você também! |
| DEFENDER bloqueia. ATACAR na hora: CONTRA! | duas cenas: "Bloqueia." e "Na hora do golpe: CONTRA!" |
| Agache: foge de tiros e bate embaixo. | Foge de tiros. |
| PULAR de novo no ar: pulo duplo. | 2×: pulo duplo. |
| PEGAR em cima de um item: você vira a criatura. | Pegue o item: vire a criatura. |
| Chegue ao fim da fase, do outro lado. | Vá até o fim ▶ |
| Derrubou o rival? Corra até o lado dele e vença. | Derrube e corra para o lado dele. |
| Correr: {0} ou 2× na direção. RESERVA: [{1}]. | cena CORRER com a tecla; RESERVA em "MAIS GOLPES" |
| Correr: 2× em ◀ ou ▶ e segure. | a mesma cena, com o dedo |
| LB e RB também defendem. | sai |
| Arraste: anda (longe, corre) | Arraste. Longe: corre. |
| Deslize ▲: pula / Arraste ▼: agacha | gesto animado + PULAR / AGACHAR |
| Toque rápido: ataca / Clique: ataca | gesto animado + ATACAR |
| Segure parado: pega / Segure ou botão do meio: pega | gesto animado + PEGAR |
| Segundo dedo: defende / Botão direito: defende | gesto animado + DEFENDER |
| O computador joga sozinho. Corre para o seu lado, luta, contra-golpeia e pega itens. | O computador joga sozinho. |

### Placas da fase 1 (`level.ts`)
| Linha | Hoje | Proposta |
|---|---|---|
| 3217 | ATACAR golpeia. DEFENDER bloqueia. | fica (com um "PULAR" antes do vão) |
| 3218 | Segure DEFENDER. ATACAR na hora do golpe: CONTRA! | Solte a defesa. ATACAR na hora do golpe: CONTRA! |
| 407 | ATACAR na hora do golpe: CONTRA! | sai; no lugar, "PEGAR o item: vire a criatura." no 1º cenário |

Citadas nos achados, fora da fase 1: 567, 568 e 858 (achados 5 e 10).

### Dicas de carregamento (`tips.ts`)
| Linha | Proposta |
|---|---|
| 19 | ATACAR na hora do golpe: CONTRA! Devolve até tiros. |
| 20 | A defesa só protege a frente. |
| 21 | Agachado, PEGAR guarda o item na RESERVA. (não mostrar nos gestos) |
| 22 | {0} solta o item da RESERVA. / toque: Toque na RESERVA: o item cai do céu. |
| 23 | Trocou de forma? A antiga vai para a RESERVA. |
| 24 | Ao renascer, a RESERVA cai perto de você. |
| 25 | Certos vãos só passam correndo. (a tecla fica na placa) |
| 26 | O segundo pulo é um pouco mais baixo. |
| 27 | Morcego e abelha: segure PULAR para voar. |
| 28 | Tubarão: ▼ mergulha, PULAR salta. |
| 29 | Item piscando vai sumir. Pegue logo! |
| 30 | Fase de chave esconde 3 presentes. |
| 31 | Na maré alta, caixote vira plataforma. |
| 32 | Gêiser borbulhou? Espere o fogo passar. |
| 33 | Elites usam armadura: um golpe não basta. |
| 34 | Chefes avisam antes de atacar. |
| 35 | Na pausa: música, tremor da tela e cores. |
| 36 | No escuro, siga as tochas. |
| 37 | Folhas de lírio afundam. Não pare! |
| 38 | Pontes de teia rompem. Não pare! |
| 39 | sai da história; no versus já está em "Como jogar" |
| 40 | Gaste seu ouro no Empório. |
| 41 | Osso Teimoso: o golpe fatal só desfaz a forma. |
| 42 | A dona do Empório responde por placas. E cobra caro. |
| 43 | Dizem que a ovelha já conhecia a caveira. |
| 45 | A música do jogo é tocada pelo próprio código. |
| 46 | A caveira vira 11 criaturas. E faz piada de cada uma. |
| 47 | Gnolls roem ossos antigos. Daí a transformação. |
| 48 | O Minotauro martela tanto que a lava esfriou. |
| 49 | Os gnomos plantam uma bolota por visitante expulso. |
| 50 | Tocha azul nas minas: ouro por perto. |
| 51 | Os arpões vêm de navios afundados. |
| 52 | Os Príncipes brigam desde o ninho. |
| 53 | Lagartos guardam a pele velha como troféu. |
| 54 | fica |
| 55 | Nenhum rei domou as ovelhas. Só obedecem a placas. |
| 56 | A Aranha-Rainha tece um casulo a cada lua. Para quê? |
| 58 | Dizem que o Xamã nunca saiu da ilha central. |
| 59 | Antes dos reis, a ilha do meio não tinha céu escuro. |
| 60 | Uma coroa em nove? Os reis diziam guardar outra coisa. |
| 61 | Quando um rei cai, uma corrente arrebenta ao longe. |
| 62 | O Xamã sabe o nome de cada rei. Nunca diz o próprio. |
| 63 | Dizem que a caveira já teve rosto. E casa. |
| 64 | Estranho "fragmento", que pulsa como um coração. |
| 66 | Caranguejo com chave? Acerte e ela cai. |
| 67 | O farol acende quando um rei cai. Ninguém mora lá. |
| 68 | Estouro da manada: suba no alto! |
| 69 | O moinho da pradaria mói ossos, não trigo. |
| 70 | Lagarto cospe em arco. Chegue pelo alto. |
| 71 | Aranha no teto? Passe correndo. |
| 72 | A lava sobe em ondas. Olho na crista! |
| 73 | Cogumelo grande é mola. Peso na placa abre portão. |
| 74 | Poeira no teto: lá vem pedra. |
| 75 | O vento sobe. No alto, segure PULAR para planar. |
| 76 | A montaria depende do acordo com os Príncipes. |
| 77 | fica |

### Título, modos e controle
| Hoje | Proposta |
|---|---|
| Enter: jogar / A: jogar | sai (o selo já diz) |
| Recupere os fragmentos da coroa, fase por fase. | Recupere a coroa. |
| Um contra o outro. Quem derruba o rival avança até o lado dele. | Derrube o rival e avance. |
| Dois sentinelas, uma dupla. Um depende do outro. | Um depende do outro. |
| Crie uma sala e mande o código para um amigo. | Mande o código a um amigo. |
| Todas as fases abertas, para treinar. | Todas as fases abertas. |
| Jogue e crie fases curtas. / Monte fases completas. Melhor no computador. / Som, tela, controles e acessibilidade. | ficam |
| Teclado · Predefinição 1 / 2 | Teclado · Esquerda / Direita |
| Lado esquerdo: WASD + F / Lado direito: setas + Enter | WASD + F / Setas + Enter |
| Botões virtuais | Botões na tela |
| Arrastar, deslizar e tocar | Sem botões na tela |
| Joga sozinho contra você | Contra você |
| Controle não aparece? Aperte um botão nele. | fica, só sem controle conectado |
| Toque em ◀ ▶ para trocar. ✎ muda o nome. | sai (as setas já dizem) |

Os textos novos precisam entrar nos outros idiomas, mantendo em maiúsculas as palavras de ação que `buttonize` reconhece.

## Já está bom e deve ficar
- Regras e placas em maiúsculas trocam a ação pelo botão do aparelho; pelo código, também o trocado pelo jogador (`buttons.ts:46-85`).
- Uma cor por ação, igual na tecla do desenho e na etiqueta (teclado inteiro e lado esquerdo).
- Controle: letras e cores dos botões iguais às do controle de verdade, com linha até a ação.
- O desenho do toque usa a posição real dos botões (`touchLayout`) e acompanha deitado ou em pé.
- "Qualquer tecla", "qualquer botão" ou "toque" para pular, conforme o aparelho.
- Placas curtas, de até 3 linhas, no lugar do perigo; DICA, CURIOSIDADE e BOATO com cores diferentes.
- O humor: ovelha, Diabrete que "comeu brasa demais", moinho de ossos.
