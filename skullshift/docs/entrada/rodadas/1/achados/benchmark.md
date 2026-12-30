# Benchmark da entrada: 12 princípios (rodada 1)

Princípio, não cópia: nada de arte, texto ou desenho de tela de outro jogo.

- **Fato**: o que está na fonte. **[aberta]** = li a página (algumas por resumo automático); **[busca]** = só vi o trecho no
  resultado da busca, a página não abriu. Confiança menor.
- **Interpretação**: minha leitura para as nossas telas. Nada disso foi testado com jogadores, e não abri o código das cenas.

## Título e menu de modos

### 1. Começar sem atravessar menus
- **Resolve**: quem quer só jogar e se perde antes da primeira fase.
- **Fato** [aberta]: a diretriz pede que o jogo possa começar sem passar por vários níveis de menu e recomenda um início rápido; cita
  Civilization V. [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/allow-the-game-to-be-started-without-the-need-to-navigate-through-multiple-levels-of-menus/)
- **Interpretação**: JOGAR é a única ação grande do título. Primeira vez: vai direto à história, com o aparelho já reconhecido.
  Quem volta: "Continuar" vem marcado, e trocar de modo ou de controle fica a um toque, sem ser etapa obrigatória.

### 2. Pesos diferentes para coisas diferentes
- **Resolve**: 8 opções iguais em lista obrigam a ler todas.
- **Fato** [aberta]: a navegação deve ser lógica e seguir o desenho da tela; confusão no menu pode barrar o jogador logo no começo.
  [XAG 112](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/112)
- **Interpretação** (o agrupamento é proposta minha, não da fonte): História em destaque; Versus, Coop, Online e Livre como
  grupo "jogar"; Oficina e Editor como grupo "criar"; Configurações no canto. O Editor continua visível, como já decidido.

### 3. O título já é o mundo do jogo
- **Resolve**: menu com cara de formulário, separado do jogo.
- **Fato** [aberta]: em Inside, o texto do menu some e o jogador já controla o personagem, sem corte.
  [Game Developer](https://www.gamedeveloper.com/design/inside-teaching-through-level-design)
- **Fato** [busca]: um desenvolvedor descreve o menu de Celeste como muito simples, com a montanha do jogo sempre à vista.
  [Moon Jumpers, devlog](https://chacoolman.itch.io/moon-jumpers/devlog/249952/devlog-menus)
- **Interpretação**: cenário e personagem do próprio jogo atrás dos botões, e passagem curta e contínua entre título e modos.
  Vale o já decidido: céu como está, nada voando ou solto.

### 4. Movimento só com motivo, e nunca atrás de letra
- **Resolve**: tela viva que atrapalha a leitura.
- **Fato** [aberta]: animação atrás de texto distrai parte dos jogadores; a diretriz pede poder desligá-la e sugere fundo opaco sob o
  texto. HyperDot permite parar o fundo dos menus. [XAG 117](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117)
- **Interpretação**: movimento responde ao jogador (foco, confirmar, entrar). Letra em painel opaco. Com "Efeitos de movimento"
  desligado, tudo aparece no estado final, sem perder informação.

### 5. Foco com mais de um sinal
- **Resolve**: não saber o que está selecionado, sobretudo de longe ou com controle.
- **Fato** [aberta]: o foco deve ser muito visível, combinando contorno, tamanho ou peso; brilho sutil pode passar despercebido. The Outer
  Worlds soma contorno, cor de fundo e letra; Fallout 76 soma fundo e um personagem animado.
  [XAG 113](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/113)
- **Interpretação**: um único foco nas três telas: contorno grosso, tom mais claro e pequeno deslocamento em pixels inteiros.
  Nunca só cor.

### 6. Mesma ordem, mesmo lugar, mesma volta
- **Resolve**: reaprender cada tela.
- **Fato** [aberta]: elementos repetidos ficam na mesma ordem; Sea of Thieves mantém selecionar e voltar sempre no mesmo canto. Lista em
  uma direção dá a volta do último ao primeiro; grade em duas direções, não. Se o layout muda, a ordem do foco acompanha.
  [XAG 112](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/112)
- **Interpretação**: voltar fixo no mesmo canto nas três telas. Se os modos virarem grade, tirar a volta automática. Ao girar o
  celular, refazer a ordem do foco e manter a escolha.

## Jogadores e controles

### 7. Apertar é entrar
- **Resolve**: configurar o segundo jogador por listas.
- **Fato** [aberta]: a Xbox dá como exemplos "aperte A para entrar" ou a silhueta de um controle na tela de seleção.
  [XR-115](https://docs.xbox.com/publishing/certification/xr/xr-115)
- **Fato** [aberta]: o Unity traz isso pronto: um aparelho ainda sem dono entra ao apertar um botão, e o jogador fica com ele.
  [PlayerInputManager](https://docs.unity3d.com/Packages/com.unity.inputsystem@1.7/manual/PlayerInputManager.html)
- **Fato** [busca, fontes fracas e divergentes]: guias dizem que em Cuphead o segundo jogador entra apertando um botão; discordam sobre
  em qual tela. [Guia HyperX](https://blog.hyperx.com/article/3170/cuphead-how-to-setup-local-co-op)
- **Interpretação**: dois lugares lado a lado, cada um com personagem, aparelho e nome. O 1 já vem preenchido; o 2 mostra o convite e
  acende com o aparelho que apertou. Aparelho com dono não entra de novo. Sempre há troca manual, pois no toque e no teclado
  dividido "apertar" não diz quem é quem.

### 8. Controle que some não derruba a partida
- **Resolve**: pilha acabou, cabo saiu, Bluetooth caiu.
- **Fato** [aberta]: o jogo deve deixar restabelecer um controle ativo, e a boa prática é pausar.
  [XR-115](https://docs.xbox.com/publishing/certification/xr/xr-115)
- **Interpretação**: na escolha, o lugar volta a "esperando" e guarda o nome. Na partida, pausa e reaproveita o mesmo desenho de
  lugar vazio, aceitando qualquer aparelho livre.

### 9. A dica segue o aparelho e a tecla de verdade
- **Resolve**: mandar apertar uma tecla que o jogador não tem ou já trocou.
- **Fato** [aberta]: ao trocar um comando, dicas e tutoriais devem mostrar o novo.
  [XAG 107](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/107)
- **Fato** [aberta]: a Valve recomenda não guardar o ícone da tecla, e sim consultá-lo sempre; e aceitar controle e mouse juntos, sem
  ignorar um quando o outro aparece. [Steamworks](https://partner.steamgames.com/doc/features/steam_controller/getting_started_for_devs?l=english)
- **Interpretação**: uma só fonte de ícones para as três telas, lida da configuração atual. Trocar a dica só com aperto real, não com
  tremor do mouse ou do analógico, para não piscar. Em dupla, cada lugar mostra as dicas do seu aparelho.

### 10. Toque: bom padrão primeiro, ajuste depois
- **Resolve**: botões que não servem para toda mão ou tela.
- **Fato** [aberta]: Dead Cells no celular (nota 4,8 na loja britânica, 904 avaliações, quando consultei) deixa mudar posição e
  tamanho dos botões e aceita controle externo. [App Store](https://apps.apple.com/gb/app/id1389752090)
- **Fato** [aberta]: a equipe do port diz que, no toque, os controles podem virar a interface, e que deixa cada um escolher.
  [Pocket Gamer](https://www.pocketgamer.com/next-level-gaming/playdigious-interview)
- **Fato** [aberta]: alvo sugerido de 15 mm no celular, espaço entre alvos, arranjos prontos, ação ao soltar o dedo.
  [XAG 107](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/107)
- **Interpretação**: "toque" e "gestos" como duas opções com miniatura animada; ajuste fino fica atrás de "ajustar". Botões de menu
  agem ao soltar, e arrastar para fora cancela. Tamanho mínimo: vale `docs/responsivo/CRITERIOS.md`; os 15 mm são só referência.

## Ensino dos comandos

### 11. Fazer em vez de ler
- **Resolve**: tela de comandos que ninguém lê nem lembra.
- **Fato** [aberta]: tela parada com os comandos "não basta" como tutorial; deve ser interativo ou em vídeo, e poder ser revisto quando
  quiser. [XAG 109](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/109)
- **Fato** [aberta]: praticar pesa menos na memória do que lembrar instruções escritas; a diretriz cita Jamestown e Puzzle Retreat.
  [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/include-interactive-tutorials/)
- **Interpretação**: cada um dos 6 comandos vira uma cena curta com o personagem e a tecla ao lado, que afunda no mesmo instante da
  ação. Se couber, apertar o comando ali faz o personagem repetir e marca como feito. Sem travar a saída. Também aberta pela pausa.

### 12. Pouco por vez, poucas palavras, na hora certa
- **Resolve**: 6 comandos e 6 regras despejados juntos.
- **Fato** [aberta]: George Fan (Plants vs. Zombies, que não é plataforma) recomenda no máximo oito palavras na tela, espalhar o ensino,
  fazer a ação uma vez e só avisar quem está errando.
  [Game Developer](https://gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan)
- **Fato** [aberta]: Inside ensina andar, pular, escalar e arrastar por obstáculos, sem uma palavra.
  [Game Developer](https://www.gamedeveloper.com/design/inside-teaching-through-level-design)
- **Interpretação**: abrir com o essencial (andar, pular, atacar, se forem esses os básicos); os outros comandos na página seguinte;
  as 6 regras à parte, a pedido, uma imagem e uma frase cada. Mirar em oito palavras já em português e conferir nos 11 idiomas.
  O melhor lugar para as regras é a fase em que cada uma aparece, mas isso sai das três telas: decisão do dono.

## Por onde começar (opinião)
1. Título e modos: 1, 2 e 5. 2. Escolha de controle: 7 e 9. 3. Como jogar: 11 e 12.

## Limites da pesquisa
- Muitas regras vêm de guias de plataforma e acessibilidade, não de jogos de plataforma em pixel art: há pouca documentação pública
  sobre os menus deles. Não achei fonte confiável sobre a entrada de jogadores em TowerFall, Shovel Knight, Rayman Legends ou
  Spelunky 2, por isso não os uso.
- Não vi as telas dos jogos em imagem, só texto. As páginas XAG lidas são a versão arquivada; a atual está em docs.xbox.com.
