# Coop v1.4

Fase nova, casulo de verdade e falas por personagem. A música não foi tocada. `PROTO` do online = 4.

## Fase nova: `coop_4`, "A Fenda sem Lua"

Entre a Mata das Teias e o troll. `coop_3` libera as duas: quem já tinha o troll aberto não o perde.

| Cen. | O que tem |
|---|---|
| 0 | Ensina o morcego. |
| 1 | Abismo de 10 tiles: um voa, pousa e devolve as asas. Lento: a alavanca do outro lado acende três pedras. |
| 2 | Escuro: um ilumina, o outro anda, e a tocha troca de mão. |
| 3 | Portão com placas: a tocha passa pela grade. |
| 4 | Os dois passes juntos: a luz mostra a chave, as asas a levam; depois a porta da dupla. |

A tocha não é obrigatória (o escuro só esconde). O passe das asas é, mesmo no caminho lento.
Medidas (`scripts/coop/volta6-fase4.cjs`, robôs): 53 s nos dois papéis com 4 passes; 46 s no caminho lento com 1. O abismo
tem 640 px, e pique com pulo duplo chega a 460 (Pico) e 483 (Bolota).

## Casulo de verdade (`coop_3`, cenário 2)

- Cai sobre quem ficou embaixo, com 1 s de aviso. Preso não anda e não leva dano.
- Solta com a alavanca, um golpe no casulo ou a forma passada. Abre sozinho em 15 s, se o parceiro cai ou se ele espera 2 s
  na saída. Uma vez por tentativa. Regras em `MECANICAS.md` §7.1 a 7.3; medidas em `scripts/coop/volta6-casulo.cjs`.

## Falas

Fala relativa (`x`/`f`) aceita `{pico, bolota}`: cada um fala do seu jeito. Tudo nos 11 idiomas.

## Erro corrigido

Pulo duplo encostado na borda da tela, esperando o parceiro, matava como queda na água (8 de 10 pulos; agora 0 de 10).

## Ficou para depois

- Comparar a duração da `coop_4` com pessoas jogando (só robôs mediram).
- No mapa deitado, a ponta da lança do Pico encosta no título quando ele está na fase 4.
