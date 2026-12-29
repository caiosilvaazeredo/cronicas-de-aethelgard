# Critérios de responsividade

O jogo é desenhado em 1280 px de largura e o navegador encolhe tudo para caber. Num celular deitado
(844×390) 1 px do jogo mede 0,54 px na tela; em pé (390×844), 0,30. **Todo tamanho aqui é em px de CSS**,
o que o olho e o dedo veem.

| Item | Mínimo | Como conseguir |
|---|---|---|
| Texto de ler (falas, placas, regras, descrições) | 12 px (grave abaixo de 9) | `fpx(base)` de `src/ui/fit.ts` |
| Etiqueta curta (HUD, tecla, número) | 11 px | `fpx(base, 11)` |
| Alvo de toque | 40 px de lado; 44 nos botões de jogar | `tapSize`, área de toque maior que o desenho |
| Margem da borda | 8 px, e fora do entalhe do aparelho | `PORTRAIT.topPad`, `env(safe-area-inset-*)` |

1. Nada cortado, nada por cima de texto, nenhum texto maior que a sua caixa, em nenhum dos 10 aparelhos e 12 idiomas.
2. **Letra maior pede texto menor**: explicação que não cabe é encurtada ou dividida, nunca espremida.
3. Cada aparelho vê só a sua explicação: no toque, os botões da tela; no teclado, as teclas; no controle, os botões dele.
4. Em pé usa a altura toda: nada de painel pequeno no meio de um vazio.
5. Girar o aparelho ou mudar a janela reorganiza a tela sem perder onde a pessoa estava.
6. **O computador em 1280×720 é a referência e não muda de aparência**, salvo defeito apontado.
7. Não muda física, dificuldade, tamanho do mundo visível no Versus/coop online nem o desempenho.
8. Decisões do dono que valem: céu como está, sem "modo leve", alta resolução só no computador, editor de fases
   pensado para o computador (no celular basta abrir, ler e tocar), música intocada.

## Aparelhos (`scripts/responsivo/telas.cjs`)
Celular deitado 667×375 e 844×390, em pé 320×568 e 390×844, dobrável 344×882, tablet 768×1024 e 1024×768, janela
900×860, computador 1280×720, ultralarga 2560×1080.

## Formato do achado
`### <FAM>-NN — título` · **Gravidade** S1 (não dá para usar) / S2 (atrapalha) / S3 (feio) · **Onde** tela e
aparelhos · **Evidência** foto e medida · **Causa** `arquivo:linha` · **Proposta** concreta, com números.
