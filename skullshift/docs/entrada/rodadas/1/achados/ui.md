# Achados de UI, rodada 1

Fotos em `validacao/entrada/rodada-1/capturas/`, código em `src/`. Só vi fotos paradas e em pt-BR: animação, foco em
movimento e os outros 10 idiomas não foram avaliados. Contrastes citados são conta feita com as cores do código.

## 1. Modos, computador: lista espremida, sem fundo, por cima do cenário
- **Evidência:** `modos__computador`, `modos__ultralarga`, `modos__janela-quadrada`. Letra de 36 px com contorno de 8 em
  passo de 36 px (`MenuScene.ts:34`, `:400`, `:403`): os contornos se tocam, e o til de "CONFIGURAÇÕES" entra na linha de cima.
  A lista cruza árvore, casas, grama e pedra; a caveira passa por trás de "OFICINA DE FASES".
- **Por que atrapalha:** oito linhas viram um bloco só. É a tela mais fraca do conjunto, e no aparelho com mais espaço.
- **Proposta:** usar botões com fundo também no computador, com pelo menos 12 px entre eles. Acabar com o ramo só de texto
  (`cards === false`).

## 2. Modos, todos os aparelhos: oito opções com o mesmo peso
- **Evidência:** `modos.jpg`; `OPTIONS` (`MenuScene.ts:23-32`) é desenhado num laço único (`:387`). HISTÓRIA só se destaca
  por estar marcada; ao mover o foco, perde o destaque. "LIVRE · TESTES" vale o mesmo que HISTÓRIA.
- **Por que atrapalha:** fere "uma ação principal por tela". Modo de jogo, ferramenta e ajuste aparecem misturados.
- **Proposta:** três níveis. HISTÓRIA em cartão grande e amarelo; VERSUS, COOP e ONLINE em cartões médios iguais; LIVRE,
  OFICINA, EDITOR e CONFIGURAÇÕES numa faixa de botões pequenos. Deitado: HISTÓRIA à esquerda, três modos à direita, faixa
  embaixo. Em pé: a mesma ordem, empilhada. O foco é uma moldura à parte, que não muda o tamanho de ninguém.

## 3. Escolha de controle, todos: a mesma escolha aparece duas vezes, e a bandeja parece botão mas não é
- **Evidência:** `controles__computador`, `controles__cel-em-pe`. O aparelho está no painel e de novo na bandeja, com o mesmo
  desenho e o número do jogador. `buildTray` (`ControlsScene.ts:319-358`) não tem nenhum `setInteractive`; só as setas trocam.
- **Por que atrapalha:** repete informação, ocupa altura e convida a um toque que não faz nada.
- **Proposta:** a bandeja vira a escolha. Cartões grandes lado a lado (em pé, empilhados ou 2 por linha), toque marca, e o
  escolhido recebe moldura e número do jogador. Somem o carrossel e a frase "Toque em ◀ ▶ para trocar". No versus, cada
  jogador tem sua fileira. Controle desligado fica cinza, com "aperte um botão nele" dentro do próprio cartão.

## 4. Como jogar, todos: tela lotada, cada ação explicada até três vezes
- **Evidência:** `comojogar_toque__cel-em-pe`: PULA está no desenho, na legenda ("PULA PULAR") e na regra ("[PULA] de novo no
  ar"). São 6 linhas de legenda, 1 de rodapé e 6 regras (`HowToScene.ts:207-216`, `:393-402`). Em `comojogar_vs__cel-em-pe`
  são dois painéis mais as regras, todos encostados.
- **Por que atrapalha:** nada é principal; o olho não sabe onde começar. Os ícones das regras são pequenos e os dois
  triângulos não dizem "pulo duplo".
- **Proposta:** uma grade única de cartões: ação animada, tecla e nome curto. Primeiro mover, pular, atacar e defender; o
  resto em "VER MAIS". Tirar a legenda separada e o painel de regras.

## 5. Como jogar, toque no celular: nomes dos botões batem uns nos outros
- **Evidência:** `comojogar_toque__cel-em-pe`: "PEGA" encosta em "PULA", e os dois saem do círculo.
  `comojogar_toque__cel-deitado-pequeno`: "PEGA" fica fora do botão e cola em "DEF". O código empurra o nome à mão
  (`HowToScene.ts:383-387`).
- **Por que atrapalha:** não dá para saber qual nome é de qual botão, justo na tela que ensina isso. Na fase
  (`placa__cel-em-pe`) os nomes cabem dentro.
- **Proposta:** no desenho pequeno, só ícone ou cor dentro do círculo, repetido no cartão da ação. Nome escrito só se couber.

## 6. Título, todos: cinco ou seis botões iguais disputam com o logo
- **Evidência:** `titulo__computador`: 3 botões de cada lado, na altura do logo; a coluna esquerda não tem largura comum
  (190 e 330, `MenuScene.ts:264`, `:316`) e o Xamã fica apertado entre o logo e MÚSICA. `titulo__cel-em-pe`: duas fileiras de
  botões antes do logo, com o do idioma mais baixo que os vizinhos (escala 1,45 contra 1,75).
- **Por que atrapalha:** no celular em pé a primeira coisa lida é CRÉDITOS, não o nome do jogo.
- **Proposta:** uma linha de botões quadrados com ícone, do mesmo tamanho, no canto superior direito: som, idioma e ajustes.
  O botão de som liga e desliga; o ajuste fino já existe em AJUSTES. CRÉDITOS e EDITOR descem para o rodapé, menores.
  O logo sobe e ganha o espaço.

## 7. Entre as telas: três famílias de botão e dois mundos visuais
- **Evidência:** o título usa `pillButton` creme, arredondado e com relevo; os modos no toque usam retângulo reto, azul, com
  linha fina (`MenuScene.ts:390`); os modos no computador usam texto solto. Título e modos têm cenário; controle e como jogar
  têm degradê com zigue-zague (`backdrop.ts:12-28`). O foco é azul com amarelo nos modos e moldura amarela nos saves.
- **Por que atrapalha:** cada passo parece de outro jogo. O Empório (`emporio__computador`) mostra o nível a alcançar: um
  lugar, cartões da mesma família, um foco só e um botão amarelo.
- **Proposta:** um cartão comum em `src/ui/`, com o contorno, o canto e o relevo do `pillButton`, e estados normal, foco e
  desligado; foco sempre em moldura amarela. Levar o cenário do título, parado e escurecido, para as outras duas telas.
  Como `backdrop` também serve a outras telas, criar uma variante em vez de mudar a atual.

## 8. Escolha de controle, todos: o nome do jogador pesa tanto quanto o controle
- **Evidência:** `controles__computador`: a barra escura é o maior contraste do painel e encosta em "WASD ou setas". Junta
  "PADRÃO", ◀, nome, ▶ e ✎ (`ControlsScene.ts:283-314`), com setas iguais às de trocar o controle, logo acima.
- **Por que atrapalha:** dois carrosséis no mesmo painel; o secundário chama mais que o principal.
- **Proposta:** mostrar só o nome e um ✎ pequeno, ao lado do número do jogador. A origem do nome (padrão, Steam, novo) fica
  dentro da caixa que o ✎ abre.

## 9. Modos e título: frase de ajuda solta na água, longe da opção
- **Evidência:** `modos__tablet-em-pe`: a pedra passa atrás de "FASE". `modos__cel-em-pe-pequeno`: a frase quebra e deixa
  "FASE." sozinha. `modos__computador`: a frase fica abaixo da ilha, longe da linha marcada (`MenuScene.ts:433-435`). Em
  `titulo__computador`, "Enter: jogar" repete o selo ENTER do botão logo acima (`:341-346`).
- **Por que atrapalha:** a cor escura contrasta com a água, mas o fundo se mexe e tem pedras; e a ajuda não parece ligada à
  opção.
- **Proposta:** frase curta dentro do cartão, sob o nome do modo; nos pequenos, só o nome. Apagar "Enter: jogar" do título.

## 10. Alinhamento, voltar e letra das etiquetas
- **Evidência:**
  - Modos no computador não tem VOLTAR na tela: o botão só é criado no toque (`MenuScene.ts:439`).
  - VOLTAR fica no alto nos modos do celular e embaixo nas outras duas telas.
  - Deitado, VOLTAR e CONFIRMAR/JOGAR cobrem a borda em zigue-zague (`controles__computador`, `comojogar_toque__cel-deitado-pequeno`).
  - Como jogar no computador: painel de 520 sobre faixa de 1080, sem borda em comum; o número 1 encosta no teclado.
  - Etiquetas com letra branca sobre ciano, dourado e laranja (`HowToScene.ts:36`): contraste perto de 2:1.
- **Por que atrapalha:** o voltar muda de lugar, nada segue a mesma margem e as teclas são o texto mais difícil de ler.
- **Proposta:** VOLTAR sempre embaixo à esquerda e a ação amarela sempre embaixo à direita, nos três passos e em todos os
  aparelhos, dentro de uma margem comum que não toque a borda. Nas etiquetas, letra escura `0x1d1a2b`.

## Já está bom e deve ficar
- JOGAR no título: grande, amarelo, sozinho sobre a água. O amarelo como cor da ação principal já vale nas três telas.
- O cenário do título e o contorno grosso do logo, que se lê sobre céu, nuvem e montanha.
- O `pillButton`: contorno, relevo e afundar ao apertar. É a base certa para a família única.
- O selo da tecla no canto do botão, que some no toque.
- O número do jogador em azul e vermelho, igual na escolha e no como jogar.
- O teclado do como jogar com a tecla acesa na cor da ação, inclusive as teclas trocadas pelo jogador.
- Em pé, os botões de ação ficam embaixo, perto do polegar, nas telas de controle e como jogar.
