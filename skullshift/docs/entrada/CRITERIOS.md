# Entrada do jogo: o que é "bom"

Telas: título e modos (`MenuScene`), escolha de controle (`ControlsScene`), como jogar (`HowToScene`).
Pedido do dono: UI, UX e arte mais modernas, intuitivas e caprichadas, no nível das outras partes já refeitas.

## Já decidido pelo dono (não reabrir)
- Título limpo: nada voando sem motivo, nada enterrado no chão, nenhum fogo solto. O céu fica como está.
- Música do título só com ocarina e violão clássico, sem agudos. Não mexer em música.
- O Editor aparece no menu. A ovelha, a mordida na placa e o segredo dos créditos continuam.
- Só Ossian e o Xamã Hex falam. Nada de "modo leve"; desempenho não muda o visual.

## UI
- Uma ação principal por tela, óbvia em um segundo. O resto tem menos peso.
- Mesma família de botão, painel, título, espaço e cor nas três telas. Letra sempre sobre fundo que garante leitura.
- Cada informação aparece uma vez só. Nada encosta, corta ou cobre outra coisa.

## UX
- Quem nunca jogou chega à primeira fase sem ler parágrafo nem errar de caminho; quem já jogou chega com poucos toques.
- O jogo reconhece o aparelho em uso e já deixa a escolha certa marcada.
- Foco sempre visível; teclado, controle, mouse e toque fazem tudo, na mesma ordem; voltar funciona sempre.
- Dica só da tecla ou do gesto do aparelho em uso.

## Explicações
- Mostrar antes de escrever: a ação animada com o próprio personagem e, ao lado, a tecla de verdade (inclusive trocada
  pelo jogador). No máximo uma frase curta por ação. Primeiro o essencial; o resto depois, a pedido.

## Arte
- Tiny Swords: contorno escuro `0x1d1a2b`, 2 a 3 tons por cor, luz de cima à esquerda, um só tamanho de pixel por tela.
- Moderno aqui é composição, hierarquia, ritmo e movimento bem medido; não é degradê, vidro ou brilho.
- Animação curta e com motivo; respeita a opção "Efeitos de movimento". Nada copiado de outro jogo.

## Técnica
- `fit.ts` para letra e dedo (`docs/responsivo/CRITERIOS.md` vale inteiro): 10 aparelhos, 11 idiomas, girar sem perder a escolha.
- Textura desenhada uma vez e guardada. Nenhuma tela mais pesada que hoje no celular.
