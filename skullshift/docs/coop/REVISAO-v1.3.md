# Coop v1.3

Fecha o que sobrou da v1.2 e das rodadas 4 e 5 de qualidade. A música não foi tocada.

## Regras (iguais nos dois aparelhos; `PROTO` do online passou a 3)

| Item | O que mudou |
|---|---|
| Degrau (SEN5-07) | Pisar na cabeça do parceiro repõe o pulo duplo (`Fighter.springJump`), estica quem sobe e achata a base. A altura do degrau é a mesma. |
| Guarda do troll (SEN5-10) | Bater nela empurra quem está a menos de 120 px (160 px/s). Tiro de longe não empurra. |
| Reanimar (SEN5-12) | Perto do balão, o 1º aperto de ATAQUE já é de reanimar: não sai golpe junto. |
| Alvo dos inimigos (C15) | Só troca de jogador se o outro estiver 60 px mais perto, depois de 600 ms, e nunca no meio do golpe. |
| Meia-volta (C4b) | O pulo de volta curto da história vale no coop. |
| Caixote da maré (D3) | O passo do caixote era somado duas vezes; em quadros de 100 ms a dupla caía dele. |

## Apresentação

- Aparar estala e bater na guarda soa pedra; passe, queda do passe, reanimar, pedra e parede têm som próprio.
- Troll: um clarão por golpe (nenhum com os clarões desligados), "!" sobre quem está no caminho da investida, e uma
  derrota de verdade (três estouros e ele sai pela direita).
- Cores para daltonismo em Bolota, no nó, no balão, no arco e nas vidas; nome do balão de fala em tinta escura sobre
  placa clara; letra grande vale na conversa e no selo PASSA.
- Presentes e melhor tempo ficam no save, no mapa e na vitória. JOGAR ONLINE fica cinza sem servidor e, com ele, leva a
  fase e a dificuldade escolhidas. A pausa sai para o mapa do coop (no jogo local).

## Fases e textos

- `coop_3` cen. 3: sem aranha e com um mirante fixo (tile 12, h2). Cen. 4: a CHAVE foi para um galho (tile 7, h3,5).
- Falas do passe saem de quem recebe a forma; "Goblin volta, lembra?" só na luta do troll; final novo ("Deixa aberta" / "Aberta. Junto."); a fala do troll na parte 2 ensina o pulo duplo. Tudo nos 11 idiomas.

## Medidas

| Medida | Antes | Depois |
|---|---|---|
| Pés − topo do caixote, quadro de 100 ms (`volta5-caixote.cjs`) | −64 a +26 px, 38 quadros caído | 0 px, nenhuma queda |
| Idem, 16,7 ms | até 1,6 px | 0 px |
| Galho da chave, h 224 px (`volta5-chave.cjs`) | — | sozinho chega a 190 px; com o degrau pousa nele |
| Troll com dois robôs (`volta4-chefe.cjs simples`) | — | Fácil 66 s e Padrão 81 s de jogo, na 1ª tentativa |

`scripts/coop/capturar.cjs --saida <pasta>` tira uma captura por cenário das quatro fases, do mapa e da derrota do troll.

## Ficou para depois

- Casulo com a Bolota de verdade, texto por personagem, formas novas (FOR5-10), ouvintes de rede (TEC-12).
- Gatilho `split` com forma (D1d) e perdão do toque duplo curto (SEN5-01, mudaria a física da história).
