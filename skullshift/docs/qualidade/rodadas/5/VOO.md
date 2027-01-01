# Voo · achados da rodada 5 resolvidos (dezembro de 2026)

Pedido do usuário: fazer só o voo (a música fica como está). Medidor novo: `node scripts/voo/medir.cjs --base <url>`
(20 voos em ~1 min, só simulação): **parado** atira sem sair do lugar; **desvia** foge do que vem. "Toques" = vidas perdidas.

| fase | morcego parado | morcego desvia | abelha parada | abelha desvia |
|---|---|---|---|---|
| plane | 0 → 1 | 0 → 0 | 1 → 3 | 1 → 0 |
| skyroute | 0 → 2 | 0 → 0 | 4 → 2 | 0 → 0 |
| stormflight | 2 → 3 | 1 → 1 | 4 → 6 | 3 → 3 |
| duskflight | 1 → 3 | 0 → 0 | 2 → 4 | 0 → 0 |
| flight | 2 → 6 | 1 → 2 | 6 → 11 | 1 → 1 |

O robô que desvia não enxerga os raios da tempestade (daí os 3 da abelha nela).

## Feito

- **VOO-19** leque do morcego ±70 (era ±140); atirador em leque também na rota dele; escudo volta em 20 s com chefe (12 s sem).
- **VOO-20** `duskflight` com mais um par de atiradores e capitão com voadores; pipa-capitão do `skyroute` fica 8 s.
- **VOO-21** quem atira traz o tiro armado na frente, que cresce no aviso; aviso ≥ 450 ms (capitão 500).
- **SEN5-04** com escudo, a colisão é a borda da bolha (r 60); sem ele, o miolo (r 16) marcado por uma brasa no peito; os dois
  acompanham o balanço. **SEN5-05** diagonal não anda mais que a reta; altura analógica no controle (`Intent.fly`).
- **FOR5-04 / VOO-22** ferrão da abelha atravessa até 3 inimigos; esquadrão dela conta com 75% (4 s de cadência); a escolha do
  acordo diz o que cada montaria faz.
- **VOO-13** grito tira 5% da barra e acerta na borda do chefe. **VOO-23** o tiro do morcego clareia ao longe.
- **VOO-04** em pé, tropa a 60% e tiros a 75% da velocidade; nasce mais perto da borda. **VOO-05** não dá mais para colar na direita.
- **VOO-24** sorteio antigo, `shmupSeed` e `shmupDensity` removidos; a abertura da tempestade ensina o raio.
- **AU5-03** só efeitos do voo: aviso, tiro inimigo, queda e grito com sons diferentes (nada da música).
- **VOO-18** o coletor fotografa e mede o voo; a morte no voo entra no mapa de mortes. **TEC-16** a arte do voo é liberada no mapa.
  **TEC-17** Eco sem `Math.random`.
- **QI5-03** a montaria começa mais embaixo, fora do título. **QI5-04** a dica fala o controle certo e sabe do tiro automático.
- **Texto**: V1 (tio), V2 ("O rei deles"), V3 (a sombra vem antes do nome), N24 (a irmã volta aos dois lampejos). 11 idiomas.

## Ficou de fora

- VOO-07 (fases de 35 s → 48 s): o tempo das ondas, dos raios e do vento está casado com as etapas da música; mudar a duração pede
  mexer nela.
- AU5-02, AU5-05, TEC-09, C21 e FOR5-11: são da música.
