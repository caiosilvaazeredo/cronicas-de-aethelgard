# Rodada 1: primeira vez e acessibilidade

Fotos em `skullshift/validacao/entrada/rodada-1/capturas/`; código em `skullshift/src/`.
Base: fotos paradas em pt-BR e leitura do código. Ninguém jogou de verdade; o que cada pessoa "pensa" é a minha leitura.
Os contrastes foram calculados com as cores do código, não medidos na foto.

## O percurso, tela a tela

| Tela | Criança de 8 anos | Nunca pegou num controle | Enxerga mal / não distingue cores | Uma mão no celular |
|---|---|---|---|---|
| Título | Acha JOGAR na hora. | Igual. | JOGAR é grande e tem palavra. | JOGAR fica na metade de baixo: alcança. |
| Modos | Oito opções; "coop", "versus" e "livre · testes" não dizem nada a ela. História já vem marcada. | Pode abrir "testes" ou "oficina" achando que é treino. | No computador, letra encostada em letra sobre a paisagem. | VOLTAR no alto, à esquerda. |
| Saves | "Save" e "vazio" são palavras de quem já joga; nove botões iguais. | Escolhe a dificuldade antes de saber o que é uma vida. | A regra de cada dificuldade é pequena; "VAZIO" é apagado. | Os cartões de baixo ficam perto do polegar. |
| Controle | Toca no desenho "Gestos/Mouse" da bandeja e nada acontece. | Não sabe o que são "botões virtuais". | 1 e 2 têm número além da cor. | Nada diz qual opção serve para uma mão. |
| Como jogar | Seis botões e seis frases de uma vez; aperta JOGAR sem ler. | A linha do X não chega a um botão visível. | Letra branca em etiqueta clara. | Os botões mostrados pedem dois polegares. |

## Achados, do mais grave ao menos

### 1. "Como jogar" é uma folha para ler, e nenhuma ação é mostrada
- **Onde:** Como jogar, todos os aparelhos e controles.
- **Evidência:** `comojogar_toque__cel-em-pe__pt-BR.jpg`; `scenes/HowToScene.ts:207-216` (seis botões e a corrida) e `:393-402` (seis regras). O pulo duplo são dois triângulos (`:416`).
- **Por que atrapalha:** são 12 itens antes do primeiro passo. "[ATQ] na hora: CONTRA!" e "você vira a criatura" só fazem sentido para quem já jogou.
- **Proposta:** abrir com três quadros animados do Ossian: andar, pular, atacar, cada um com a tecla ou o botão real ao lado. Defender, agachar, pegar, correr e reserva ficam em "VER MAIS". JOGAR vale desde o começo.

### 2. A bandeja de aparelhos parece um menu, mas não responde
- **Onde:** Escolha de controle, todos os aparelhos.
- **Evidência:** `controles__cel-em-pe__pt-BR.jpg`; `scenes/ControlsScene.ts:319-358` não tem nenhum `setInteractive`. Só as setas trocam (`:280`).
- **Por que atrapalha:** desenho com nome embaixo é o que uma criança toca primeiro. Sem resposta, ela conclui que o jogo travou. O painel e a bandeja também dizem a mesma coisa duas vezes.
- **Proposta:** uma só fileira de cartões grandes e tocáveis, com o escolhido marcado por moldura e sinal de "certo". Saem o carrossel e a bandeja repetida.

### 3. A tela de saves pede duas decisões difíceis a quem acabou de chegar
- **Onde:** Saves vazios, todos os aparelhos.
- **Evidência:** `saves__computador__pt-BR.jpg`; `scenes/SlotsScene.ts:158-184` (três dificuldades em cada um dos três cartões).
- **Por que atrapalha:** nove botões com o mesmo peso e nenhuma ação principal. "Tudo mata" assusta sem explicar.
- **Proposta:** sem nenhum save, mostrar só a dificuldade: três botões grandes, com PADRÃO marcado e uma frase simples em cada ("Fácil: 10 vidas, para aprender"). O jogo usa o espaço 1. Com save, um cartão CONTINUAR em destaque e os espaços vazios como "NOVO JOGO". Trocar "save" por "jogo salvo".

### 4. No desenho do controle, o botão de atacar some
- **Onde:** Como jogar com controle, jogador 1, todos os aparelhos.
- **Evidência:** `comojogar_controle__cel-em-pe__pt-BR.jpg`: a linha do X termina num ponto sem botão visível. `scenes/HowToScene.ts:312` pinta o X de `0x3f7fd9` e `:323` pinta o corpo de `0x2f86e0`, dois azuis quase iguais. No celular deitado nem há linhas (`:200`), e os botões do desenho não têm letra.
- **Por que atrapalha:** quem nunca pegou num controle precisa saber onde fica o botão, e o que falta é o de atacar. Amarelo, vermelho e verde sem letra também dependem de distinguir cores.
- **Proposta:** corpo do controle neutro, cor do jogador só no número, contorno escuro e letra em cada botão, com o botão da ação aumentado. Em "Mover", trocar "◉" pelo desenho do analógico.

### 5. Quem joga com uma mão não encontra a sua opção
- **Onde:** Escolha de controle e Como jogar, celular em pé.
- **Evidência:** `comojogar_toque__cel-em-pe__pt-BR.jpg` (direções à esquerda, ações à direita); `game/controls.ts:62-63` ("Botões virtuais", "Arrastar, deslizar e tocar"). Nos gestos, defender exige um segundo dedo (`game/gesture.ts:154-155`).
- **Por que atrapalha:** os gestos são o mais próximo de jogar com um polegar, mas a tela não diz isso, e o "/MOUSE" confunde no celular. Mesmo neles, um polegar sozinho não defende.
- **Proposta:** no toque, chamar as opções de "BOTÕES · dois polegares" e "GESTOS · um dedo", sem o mouse no desenho. Só prometer "uma mão" depois de criar uma defesa de um dedo, decisão que passa da entrada e precisa do dono.

### 6. No computador, a lista de modos é um bloco de letras coladas, sem VOLTAR
- **Onde:** Modos, computador, ultralarga e janela quadrada.
- **Evidência:** `modos__computador__pt-BR.jpg`; `scenes/MenuScene.ts:34` (36 px entre linhas) e `:400` (letra de 36 px). `medidas.json` marca colisão entre todas as linhas vizinhas nesses três aparelhos. VOLTAR só existe no toque (`:439`).
- **Por que atrapalha:** quem enxerga mal não separa uma linha da outra sobre casas, grama e pedra. Quem usa só o mouse não tem como voltar ao título.
- **Proposta:** usar no computador os mesmos botões com fundo do toque: HISTÓRIA grande, os modos de dois jogadores num grupo, e oficina, editor e livre num grupo menor. VOLTAR visível sempre.

### 7. Letra branca sobre etiqueta clara
- **Onde:** Como jogar com teclado e com gestos, todos os aparelhos.
- **Evidência:** `comojogar_teclado__computador__pt-BR.jpg`; cores em `scenes/HowToScene.ts:36`, letra branca em `:235`. Contraste calculado: defender 2,1:1; pegar 2,2:1; atacar 2,3:1; pular 2,8:1; mover 2,9:1. Referência comum (WCAG): 4,5:1 para texto normal, 3:1 para grande.
- **Por que atrapalha:** a tecla é a informação mais importante da tela e é a mais difícil de ler. No teclado desenhado as teclas não têm letra: a ligação com a legenda é só pela cor.
- **Proposta:** tecla clara com letra escura e a cor só numa faixa ou na borda. Escrever a letra nas teclas acesas do desenho.

### 8. Em "Como jogar" no toque, os nomes não ficam nos seus botões
- **Onde:** Como jogar com toque, celulares, dobrável e tablet em pé.
- **Evidência:** `comojogar_toque__cel-deitado-pequeno__pt-BR.jpg` e `comojogar_toque__cel-em-pe__pt-BR.jpg`: PEGA sai do círculo e encosta em DEF ou PULA. O deslocamento está em `scenes/HowToScene.ts:383-387`.
- **Por que atrapalha:** a pessoa decora o lugar errado. A legenda ao lado só repete: "PULA: pular", "PEGA: pegar".
- **Proposta:** ampliar só a parte de baixo da tela, onde ficam os botões, com o nome dentro de cada um. Tirar a legenda repetida.

### 9. O nome do jogador disputa atenção com a escolha do controle
- **Onde:** Escolha de controle, todos; pior no celular.
- **Evidência:** `controles__cel-em-pe__pt-BR.jpg`: dois pares de ◀ ▶ no mesmo painel. A dica "Toque em ◀ ▶ para trocar" (`scenes/ControlsScene.ts:122`) não diz qual par. "PADRÃO" é a origem do nome (`:290`), a mesma palavra da dificuldade na tela anterior.
- **Por que atrapalha:** a criança toca no par de baixo e muda o nome, não o controle.
- **Proposta:** no modo história, tirar o nome daqui e deixá-lo nos Ajustes. No versus, um único botão "JOGADOR 1 ✎", sem setas e sem "PADRÃO".

### 10. Letra miúda no computador e movimento que não desliga
- **Onde:** Saves e Como jogar no computador; título em todos.
- **Evidência:** `saves__computador__pt-BR.jpg`, regra da dificuldade com base de 14 px e "VAZIO" em `#8a95a3`, cerca de 2,6:1 sobre o painel (`scenes/SlotsScene.ts:176`, `:182`). Legenda do teclado com base de 15 px (`scenes/HowToScene.ts:247`). "Tamanho do texto" promete só falas, placas e lembranças (`scenes/SettingsScene.ts:72`). JOGAR pulsa sem parar e o Xamã flutua (`scenes/MenuScene.ts:338`, `:244`), sem consultar `motionFx`.
- **Por que atrapalha:** há espaço sobrando nessas telas, e quem enxerga mal não tem como aumentar a letra. Quem se incomoda com movimento desliga a opção e o botão continua pulsando.
- **Proposta:** letra de apoio com pelo menos 20 px no computador, "Tamanho do texto" valendo também aqui, e repouso parado quando "Efeitos de movimento" estiver desligado.

## O que está bom e deve ficar
- JOGAR no título: amarelo, grande, sozinho na água. É o modelo de ação principal para as outras telas.
- História já marcada nos modos, e o aparelho reconhecido na escolha de controle (`scenes/ControlsScene.ts:101-108`).
- No toque, só aparecem os aparelhos que funcionam (`scenes/ControlsScene.ts:334`).
- VOLTAR claro à esquerda e a ação amarela à direita, iguais em Controle e Como jogar.
- Selos de tecla que mudam com o aparelho em uso e somem no toque (`ui/hotkey.ts:92-97`).
- Teclas e botões trocados pelo jogador aparecem em Como jogar (`scenes/HowToScene.ts:255-258`).
- Dificuldades com palavra além da cor, jogadores com número além da cor, e a opção de laranja no lugar do vermelho.
- Apagar um save pede confirmação.

## O que não deu para ver
- Animações, sons, foco ao navegar e tempo de cada passo: só há fotos paradas.
- Outros idiomas: as capturas são só em pt-BR.
- Save já começado: as fotos mostram só os três vazios.
- Tamanho real do toque no dedo e alcance do polegar: não medidos.
- Leitor de tela: não verifiquei.
