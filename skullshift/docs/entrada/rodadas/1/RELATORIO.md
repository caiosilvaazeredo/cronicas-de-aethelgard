# Entrada do jogo, rodada 1: relatório

Aprovada na 2ª verificação (`VERIFICACAO.md`). Conceito em `CONCEITO.md`, peças em `KIT.md`.

## O que mudou
- **Título**: JOGAR é a única ação grande; som, idioma e ajustes viram três ícones; créditos e Editor embaixo.
- **Modos**: cartões com desenho e uma frase; História em destaque. Livre, Oficina e Editor no rodapé.
- **Saves, controle, poderes e como jogar**: mesma família de cartão, foco, rodapé e ilha (`src/ui/`).
- **Controle**: só o que existe no aparelho; EM USO marcado; quem desliga e volta recebe o próprio lugar.
- **Como jogar**: a caveira faz cada ação ao lado da tecla de verdade. O básico primeiro, MAIS GOLPES depois.
- **Textos**: placas, dicas e falas que ensinavam errado (contra-ataque, correr, lagoa) corrigidos em 12 idiomas.
- **Peso** (CPU por quadro, processador 4x mais lento, antes -> depois): modos 6 -> 5 ms; controle de 2 jogadores
  22 -> 4; poderes 30 -> 4; como jogar 16 -> 3. As texturas ficam cerca de 11 MB acima, sem crescer.

## Melhorias para uma próxima rodada
- РЕДАКТОР em 8,6 px nos modos (celular pequeno deitado); УДАЛИТЬ e SUPPRIMER em 10,3 px nos saves.
- PONTO entre 9,4 e 10,3 px com dois teclados no celular; título perto do botão FASE nos poderes.
- Placa da fase 1 encosta no item, a da Vila cobre parte da árvore; vazio embaixo de ANDAR e ATACAR.
- Data do save sempre dd/mm/aaaa.

## Não conferido
Aparelhos e controles reais (inclusive religar um controle no meio da tela), Safari, Steam, instalar o app, online
pela internet.
