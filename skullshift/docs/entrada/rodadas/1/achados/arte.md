# Rodada 1: arte

Base: pranchas e capturas de `validacao/entrada/rodada-1/` e o código. As fotos são paradas: o que digo sobre movimento
vem só do código. Medidas em "px da foto" foram lidas a olho na captura e são aproximadas.

## Achados, do mais grave ao menos

### 1. Escolha de controle e Como jogar não têm lugar nem personagem
- **Onde:** `controles`, `controles_vs` e `comojogar_*`, nos 10 aparelhos.
- **Evidência:** `src/ui/backdrop.ts:12-28`: céu escurecido a 35% e zigue-zague azul com listras diagonais. Compare
  `controles__computador` com `emporio__computador` e `vila__computador`.
- **Por que atrapalha:** loja, mapa e vila são cenários de Tiny Swords. Aqui há degradê, listras lisas e painel cinza, que
  parecem outro jogo. As listras são o elemento mais contrastado da borda e passam por trás de VOLTAR e CONFIRMAR.
- **Proposta:** tirar o zigue-zague e o véu. Usar o mesmo cenário do título (céu, montanhas, faixa de grama e mar) numa função
  comum às três telas, com a caveira na grama. Em Controles ela fica parada; em Como jogar ela é o ator do achado 2.

### 2. As explicações são ícones soltos, não a ação
- **Onde:** `comojogar_*`, todos os aparelhos; pior em `comojogar_toque__cel-em-pe`.
- **Evidência:** `src/scenes/HowToScene.ts:405-418`. O agachar é o `skull_idle` achatado (`setScale(0.55, 0.36)`), o pulo duplo
  são dois triângulos amarelos, "pegar" são quatro itens empilhados que viram um borrão, e a meta é uma estaca minúscula.
  Em pé, os ícones ocupam uns 50 px da foto ao lado de um painel de texto de uns 940 px de altura.
- **Por que atrapalha:** o critério pede a ação animada com o personagem. Nenhum destes ícones se mexe, e três não se entendem
  sem ler. O achatado também deforma o pixel.
- **Proposta:** um palco de grama com a caveira em laço curto e a tecla ao lado, que afunda junto com a ação. Já existem
  `skull_run`, `skull_attack`, `skull_guard`, a folha de agachar gerada em `src/game/crouch.ts` e `fx/transform.png` para virar
  criatura. Mostrar primeiro mover, pular e atacar; depois defender, agachar e pegar.

### 3. Os aparelhos são vetor liso ao lado de pixel art, em duas famílias
- **Onde:** `controles` e `comojogar_*`, todos os aparelhos.
- **Evidência:** `src/ui/devices.ts:44-165` desenha com `fillRoundedRect` e `fillCircle`. Como jogar troca para silhuetas SVG
  (`src/scenes/BootScene.ts:126-127`, usadas em `HowToScene.ts:284` e `:323`). O teclado é azul com 4 fileiras numa tela e preto
  com bloco lateral na seguinte. O controle do SVG não tem contorno escuro; o de `devices.ts` tem.
- **Por que atrapalha:** o aparelho escolhido muda de desenho entre uma tela e a outra, e nenhum dos dois combina com a caveira
  ou com os ícones da loja.
- **Proposta:** redesenhar teclado, controle, celular, mouse e tecla solta com `Px` e `sheetTexture` (`src/ui/pixelart.ts`), como
  os ícones da loja: contorno `0x1d1a2b`, 3 tons, luz de cima à esquerda, pixel de 2 ou 3 px. Uma textura guardada por aparelho,
  a mesma nas duas telas. Fazer um tamanho próprio para a bandeja em vez de reduzir a 0,3 (`ControlsScene.ts:345`).

### 4. Modos no computador: oito títulos empilhados sobre o cenário
- **Onde:** `modos`, em computador, ultralarga e janela quadrada.
- **Evidência:** `modos__computador`: letra de 36 px com passo de 36 (`MenuScene.ts:34` e `:400`) e contorno de 8. As linhas se
  tocam e passam por cima de árvore, grama, pedra e da caveira (atrás de "OFICINA DE FASES").
- **Por que atrapalha:** vira um bloco só, sem hierarquia. A frase de ajuda, azul-escura, cai solta no mar.
- **Proposta:** cartões da família da loja. HISTÓRIA grande, com a caveira; VERSUS, COOP e ONLINE médios, com personagens do jogo;
  LIVRE, OFICINA, EDITOR e CONFIGURAÇÕES pequenos, numa fileira. A frase vai para dentro do cartão marcado.

### 5. Modos no toque e em pé: tabela de retângulos translúcidos
- **Onde:** `modos`, nos celulares, no dobrável e nos tablets.
- **Evidência:** `MenuScene.ts:390`: `rectangle` com 85% de opacidade e fio creme de 4 px. Casas, árvores e pedras aparecem por
  baixo. Todos têm o mesmo peso, e o VOLTAR logo acima é um botão creme arredondado com base.
- **Por que atrapalha:** canto reto e fundo de vidro não são desta família, e o cenário vira sujeira atrás da letra.
- **Proposta:** os cartões do achado 4, opacos, com contorno escuro e base. Marcado como na loja: borda laranja e um pouco maior.

### 6. Controle em Como jogar: botões miúdos e fios cruzados
- **Onde:** `comojogar_controle`, em computador, ultralarga e aparelhos em pé.
- **Evidência:** `HowToScene.ts:329-337`: seis fios laranja da mesma cor. Em `comojogar_controle__computador`, os de X e B se
  sobrepõem, o de MOVER atravessa o corpo e o analógico direito, e o X azul some no corpo azul. O raio dos botões é 5,2 na
  escala do desenho (`:310-313`).
- **Por que atrapalha:** o fio não deixa saber qual botão é qual, e A, B, X e Y não têm letra no desenho.
- **Proposta:** tirar os fios. Corpo neutro (a cor do jogador fica no número e num detalhe), botões grandes com a letra, e o
  botão da ação mostrada no palco acende e afunda.

### 7. Gestos: as cores do mouse contradizem a legenda
- **Onde:** `comojogar_gestos__computador`, e a mesma arte em `controles`.
- **Evidência:** `devices.ts:158-159` pinta o botão esquerdo de dourado e o direito de azul. Na legenda
  (`HowToScene.ts:349-351`), atacar (clique) é laranja, pegar é dourado e defender (direito) é ciano. As etiquetas são "•",
  "••" e "+".
- **Por que atrapalha:** pela cor, o botão esquerdo parece "pegar", mas ataca. Os sinais não representam gesto nenhum.
- **Proposta:** esquerdo laranja, direito ciano, roda dourada. Trocar os sinais por um mouse pequeno com o botão aceso; no toque,
  por uma mão em pixel art com o rastro do gesto. Mostrar só o mouse ou só o dedo, conforme o aparelho.

### 8. Celular desenhado sem jogo na tela e com letras sobre os botões
- **Onde:** `controles` nos aparelhos de toque; `comojogar_toque` em celulares, dobrável e tablet em pé.
- **Evidência:** `devices.ts:131-141` e `HowToScene.ts:371-387`: retângulo azul com faixa verde. Em
  `comojogar_toque__cel-em-pe`, PEGA e PULA saem dos círculos e se encostam. Em Controles o desenho tem 5 botões, sem o de
  agachar, que aparece em Como jogar.
- **Por que atrapalha:** é o maior desenho da tela no celular e está vazio; os nomes se embolam.
- **Proposta:** pôr na telinha um recorte do jogo (grama, caveira, inimigo) e trocar os nomes por ícones: espada, escudo, seta,
  mão. O nome fica só na legenda. Usar `touchLayout` nas duas telas.

### 9. Título: nove peças disputando e pixels de vários tamanhos em pé
- **Onde:** `titulo`, todos os aparelhos; vazios em celular e dobrável em pé.
- **Evidência:** `titulo__computador`: seis botões quase tão fortes quanto o nome, o do idioma mais largo e encostado na nuvem, e
  o Xamã espremido entre o nome e MÚSICA. Em `titulo__cel-em-pe`, cinco botões ficam acima do nome e o mar ocupa cerca de um
  terço da tela. Em pé, chão em escala 1, caveira 1,5, ovelha 1,65 e casas perto de 1,8 (`MenuScene.ts:159-219`).
- **Por que atrapalha:** o olho vai aos botões antes do nome e do JOGAR. A casa tem pixel visivelmente maior que a grama.
- **Proposta:** juntar som, idioma e ajustes em botões quadrados com ícone de pixel num canto; créditos e editor pequenos no
  rodapé. Em pé, nome maior e no alto, ilha maior, e chão, casas e bichos na mesma escala inteira. O céu não muda.

### 10. Acabamento: teclado torto, ícones de fonte e movimento sem controle
- **Onde:** `controles__computador`, `controles_vs__computador`, título e placa do nome.
- **Evidência:**
  - A barra de espaço cobre a última fileira, e a folga lateral é de 16 px à esquerda e 4,5 à direita (`devices.ts:71` e `:80`).
    Em `controles_vs`, uma coluna de teclas fica metade azul, metade cinza.
  - "⚙" e "✎" são letras de fonte, finas e serrilhadas ao lado do rótulo (`MenuScene.ts:286` e `:330`, `ControlsScene.ts:314`).
  - O JOGAR pulsa sem parar (`MenuScene.ts:338`), e nenhuma das três cenas consulta `motionFx`.
  - O logo só é baixado nos créditos (`CreditsScene.ts:52`), mas o menu o usa se existir (`MenuScene.ts:254`). Pelo código, o
    título muda de cara depois dos créditos. Não há foto desse caso.
- **Por que atrapalha:** são os detalhes que tiram a sensação de capricho.
- **Proposta:** fileiras de 11 teclas com o espaço numa fileira própria e o corte entre teclas; engrenagem, lápis, nota e
  alto-falante em pixel art; um pulso curto do JOGAR a cada poucos segundos, desligado com `motionFx`; um só nome no título,
  sempre o mesmo.

## O que está bom e deve ficar
- O cenário do título: céu, montanhas, casas com sombra, ovelha, caveira e o Xamã na nuvem.
- O botão creme e o amarelo, com contorno e base, e o selo da tecla no canto. Já são a família da loja, do mapa e da vila.
- O amarelo só na ação principal (JOGAR, CONFIRMAR).
- Azul para o jogador 1 e vermelho para o 2, com o número no círculo.
- Uma cor por ação, acesa no teclado e repetida na legenda: é a melhor ideia de Como jogar. Levar para o mouse e o toque.
- A letra do título e das telas, com contorno escuro.

## O que não deu para ver
- Qualquer animação, o clique dos botões e a troca de aparelho.
- O título com o logo dos créditos, o botão INSTALAR, a versão de computador com SAIR e a opção CPU.
- Controle conectado na tela de escolha: em todas as fotos ele aparece apagado ou nem aparece.
- Outros idiomas: as capturas são só em pt-BR.
