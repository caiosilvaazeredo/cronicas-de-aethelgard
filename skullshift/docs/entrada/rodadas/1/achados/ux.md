# Rodada 1: achados de UX

Base: leitura do código e das pranchas da rodada 1. Nada foi executado: o que é dedução do código está dito. As fotos são
todas em pt-BR e nenhuma mostra VERSUS marcado, um save em uso ou um controle conectado.

## O caminho hoje (ações da pessoa, contadas no código)

| Quem | Passos até a tela de carregamento | Total |
|---|---|---|
| Novo, história | JOGAR, HISTÓRIA, dificuldade, CONFIRMAR controle, JOGAR (como jogar), ENTRAR no mapa | 6 (depois, a conversa) |
| Já jogou, história | JOGAR, HISTÓRIA, CONTINUAR, CONFIRMAR controle, JOGAR, sair da Vila, área no mundo, ENTRAR | 8 ou mais |
| Versus | JOGAR, VERSUS, CONFIRMAR controle, JOGAR, LUTAR | 5, mais a fase e os poderes |
| Coop | JOGAR, COOP, (abertura na 1ª vez), CONTINUAR, fase no mapa, (conversa) | 4, mais as conversas |
| Livre | JOGAR, LIVRE, CONFIRMAR controle, JOGAR, área no mundo, ENTRAR | 6 |

## Achados

### 1. Quem já jogou perde o controle escolhido ao sair da Vila (grave: no toque, a fase abre sem botões)
- **Onde:** história com pelo menos uma fase vencida; toque, controle e gestos.
- **Evidência:** `HowToScene.ts:499` manda para a Vila com o controle certo, mas `VillageScene.ts:1135` abre o mundo com
  `devices: ['kb-full']` fixo. `WorldScene.ts:555` e `MapScene.ts:1105` repassam isso à fase. `UIScene.ts:277` só cria os
  botões se o aparelho for `touch`; em pé aparece 'Escolha "Toque na tela" na tela de controles' (`UIScene.ts:248`). O mesmo
  valor fixo está em `VillageScene.ts:305` (Empório) e `DungeonScene.ts:871`. Dedução do código, não reproduzida.
- **Por que atrapalha:** a pessoa confirma o controle e ele não vale na fase. No celular, não dá para jogar.
- **Proposta:** guardar o controle da sessão num lugar só (`soloChoice()` em `controls.ts`) e usá-lo em todo `?? ['kb-full']` e
  nos três valores fixos; sem escolha, `soloDevices()`. Teste: vencer uma fase, passar pela Vila e conferir os botões.

### 2. O controle "aparece", mas não é escolhido, e o A dele confirma o teclado
- **Onde:** escolha de controle, com teclado ou toque marcado e um controle ligado depois.
- **Evidência:** a dica diz "Controle não aparece? Aperte um botão nele." (`ControlsScene.ts:117`). Ao conectar, o código só
  troca escolhas que deixaram de valer (`:157-161`). Depois, o A de qualquer controle chama `confirm()` (`:172`), mesmo que
  ele não esteja em nenhuma coluna.
- **Por que atrapalha:** a pessoa segue a dica, aperta A para avançar e vai para a fase com o teclado.
- **Proposta:** **apertou, entrou.** Em 1 jogador, o último aparelho usado vira a escolha. Em 2, o primeiro botão de um
  aparelho livre ocupa a próxima vaga, e só o botão seguinte confirma. A só confirma se o controle já tiver dono.

### 3. Duas telas inteiras que o jogo já podia ter resolvido, em toda partida
- **Onde:** controle e como jogar, na história; todos os aparelhos.
- **Evidência:** CONTINUAR e NOVO JOGO sempre abrem `controls` (`SlotsScene.ts:271` e `:276`) e o confirmar sempre abre `howto`
  (`ControlsScene.ts:390`), embora `defaults()` já marque um aparelho (`:104`). A escolha não é guardada entre partidas.
- **Por que atrapalha:** são dois toques de confirmação sem decisão nova; quem volta relê as mesmas 6 regras.
- **Proposta:** na história, usar o aparelho em uso e ir direto. "Controle" e "Como jogar" viram botões pequenos na tela de
  saves e continuam no MENU da fase. Como jogar abre sozinho só na 1ª vez de cada aparelho (`markSeen`). No versus a tela de
  controle fica, porque ali há decisão, já com a última dupla marcada.

### 4. Tela de saves mostra 9 botões a quem nunca jogou
- **Onde:** saves vazios, todos os aparelhos (prancha `saves.jpg`).
- **Evidência:** três cartões iguais, cada um com FÁCIL, PADRÃO e DIFÍCIL (`SlotsScene.ts:158-184`). Nenhum tem o amarelo da ação
  principal. Quem volta sempre começa no save 1 (`:55`), embora `currentSlot()` (`progress.ts:195`) saiba o último usado.
- **Por que atrapalha:** a primeira decisão do jogo pede save e dificuldade ao mesmo tempo, sem recomendação.
- **Proposta:** sem nenhum save, pular os cartões: uma pergunta só, com três botões e PADRÃO amarelo e já marcado, gravando
  no save 1. Com saves, abrir no último usado; o cartão vazio mostra só NOVO JOGO e a dificuldade vem depois do toque.

### 5. Menu de modos: oito opções com o mesmo peso, com testes e repetidos no meio
- **Onde:** modos, todos os aparelhos; pior no computador (`modos__computador__pt-BR.jpg`).
- **Evidência:** `MenuScene.ts:23-32`. LIVRE se chama "testes". EDITOR e CONFIGURAÇÕES já estão no título (`:286`, `:330`). No
  computador as linhas têm 36 px de passo para letra de 36 px (`:34`), encostadas; `medidas.json` acusa colisão entre
  HISTÓRIA e VERSUS.
- **Por que atrapalha:** quem chega lê oito nomes para achar um. Oficina e Editor são parecidos e ninguém explica a diferença antes.
- **Proposta:** HISTÓRIA grande e amarela (CONTINUAR, com o progresso, se houver save); VERSUS, COOP e ONLINE em segundo
  nível; "Criar fases" (Oficina e Editor) e Livre num terceiro, menor. Ajustes só no título. O Editor continua à vista.

### 6. Versus no toque: a fase não pode ser escolhida (problema conhecido, com proposta)
- **Onde:** modos, toque, deitado e em pé.
- **Evidência:** soltar o dedo em VERSUS já entra (`MenuScene.ts:383`), e a linha da FASE só aparece com VERSUS marcado (`:679`). Com
  mouse, a linha aparece ao passar por cima, mas some se o ponteiro cruzar outra opção no caminho até as setas (`:378`).
- **Por que atrapalha:** a pessoa joga sempre a mesma fase sem saber que há outras.
- **Proposta:** tirar a FASE do menu e pôr na tela dos poderes, junto de "melhor de 3", com setas do tamanho do dedo. Vale
  igual para os quatro aparelhos.

### 7. "Aparelho em uso" é adivinhado de dois jeitos diferentes
- **Onde:** notebook com tela de toque, e computador com um controle esquecido na tomada.
- **Evidência:** `defaults()` olha só o que existe: controle conectado primeiro, depois `wantsTouchControls()` (`ControlsScene.ts:101-108`),
  que é verdadeiro em qualquer tela de toque (`config.ts:58`). Já os selos de tecla usam o último aparelho mexido
  (`hotkey.ts:45-47`). O coop tem uma terceira regra (`CoopScene.ts:292`).
- **Por que atrapalha:** no notebook com toque, quem veio pelo teclado encontra "Toque na tela" marcado, com selos ESC e ENTER
  nos botões. No versus, os dois jogadores começam no toque.
- **Proposta:** uma função só, usada por controle, coop e `soloDevices`: primeiro o que a pessoa acabou de usar
  (`inputMode()`), depois a última escolha guardada, depois o que existe.

### 8. Voltar não volta um passo, ou não aparece
- **Onde:** poderes do versus (todos) e modos (mouse).
- **Evidência:** nos poderes, VOLTAR, Esc e B vão para o menu de modos (`LoadoutScene.ts:126`, `:166`, `:348`), pulando como jogar e
  controle; a dupla de controles se perde. No menu de modos, o botão VOLTAR só existe no toque (`MenuScene.ts:439`): no
  computador não há botão nem dica de Esc (foto do achado 5).
- **Por que atrapalha:** corrigir um controle errado obriga a refazer o caminho; só com o mouse não se volta ao título.
- **Proposta:** VOLTAR nos poderes abre a escolha de controle com `devices` e `level`. Botão VOLTAR no mesmo canto em todas
  as telas e aparelhos, com o selo da tecla.

### 9. Foco que falta no título e na escolha de controle
- **Onde:** título e controle, com teclado e controle.
- **Evidência:** o título não trata setas nem direcional: só Enter, Espaço, F e uma letra por botão (`MenuScene.ts:347-348`). No
  controle, EDITOR, VOLUME e MÚSICA não têm botão nenhum (`:306`, `:330`). Na escolha de controle, só ◀ ▶ mudam algo e
  nada mostra em qual coluna cada teclado mexe (A/D na 1, setas na 2, `ControlsScene.ts:140-143`); N e M mudam o nome, sem
  aviso. Nos saves em pé, os cartões ficam empilhados, mas o controle só lê esquerda e direita (`SlotsScene.ts:90`).
- **Por que atrapalha:** quem está no sofá não alcança tudo, contra "teclado, controle, mouse e toque fazem tudo".
- **Proposta:** um foco único (moldura amarela) que anda com setas ou direcional por todos os botões, começando em JOGAR; Enter ou A
  aciona. Letras ficam como atalho. Nos saves, ler também cima e baixo.

### 10. Dois jogadores com o mesmo aparelho: o jogo impede sem explicar, e o toque dividido não é mostrado
- **Onde:** controle do versus (`controles_vs.jpg`).
- **Evidência:** opção em uso pelo outro some da lista de ◀ ▶ sem aviso (`ControlsScene.ts:88-99`), e não há "trocar de lado" como no
  coop (`CoopScene.ts:311`). Com toque nos dois, os cartões mostram o mesmo celular inteiro, mas em pé a tela é dividida e
  o P2 fica de ponta-cabeça (`GameScene.ts:821-824`). CPU só aparece girando a lista do P2 e não está na bandeja (`:322-332`).
  Os controles são "o 1º e o 2º da lista" (`controls.ts:105-113`): se o 1º desliga, o 2º vira "Controle 1" e muda de dono.
- **Por que atrapalha:** a pessoa procura um aparelho que sumiu, não sabe como sentar e não descobre que dá para jogar sozinha.
- **Proposta:** mostrar o aparelho ocupado com o número do dono; escolhê-lo troca os dois de lugar. Desenhar a metade de cada
  um no toque. "Jogar contra o computador" como botão visível no P2. Guardar o controle pelo `index` do aparelho.

## O que não deu para ver
- Se o A segurado na tela de saves também confirma a de controle: `prevPad` começa vazio (`ControlsScene.ts:61`, `:166`), ao
  contrário das outras telas, que começam em `true`. O Phaser pode filtrar isso. Começar em `true` é barato e seguro.
- Tempo real do caminho, tela com controle conectado, linha da FASE visível e saves preenchidos: sem foto nesta rodada.

## O que já está bom e deve ficar
- O título tem uma ação principal clara: JOGAR grande e amarelo, em todos os aparelhos.
- Os selos de tecla trocam sozinhos entre teclado, controle e toque, e somem no dedo.
- No menu de modos, dá para arrastar para fora e desistir.
- Girar o celular guarda a escolha nas telas lidas, e o giro espera a caixa do nome fechar.
- APAGAR pede confirmação, e mudar de cartão cancela.
- No toque, a bandeja mostra só o que está ligado; Teclado só aparece no celular depois de uma tecla de verdade.
- Como jogar usa as teclas trocadas pela pessoa e desenha os botões de toque onde o jogo os põe.
- Voltar de como jogar para o controle mantém a escolha.
