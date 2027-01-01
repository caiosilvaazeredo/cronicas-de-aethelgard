# Rodada 6: CHEFES e Versus (CPU)

Medidor novo: `node scripts/qualidade/chefes.cjs` (começa na arena, quadro a quadro, regras do Padrão). Robôs: **desvia** (prevê 1 s, reage em 200 ms) e **ataca** (só bate).
Medida: 12 lutas, 3 sementes por robô, até 120 s, o mesmo robô no antes e no depois. Sem erro de página nas 144 lutas.

## Chefes: antes e depois (robô que desvia)
| Chefe | quedas/min | vida que sobra (mediana) | vitórias |
|---|---|---|---|
| Minotauro | 6,8 → 3,7 | 0,63 → 0,63 | 0/3 → 0/3 |
| Aranha-Rainha | 4,2 → 3,7 | 0,86 → 0,91 | 0/3 → 0/3 |
| Príncipes | 10,3 → 2,5 | 1,00 → 0,93 | 0/3 → 0/3 |
| Tubarão | 4,3 → 3,2 | 0,89 → 0,61 | 0/3 → 0/3 |
| Rei Gnoll | 4,3 → 3,5 | 0,95 → 0,59 | 0/3 → 0/3 |
| Rei Gnomo | 7,4 → 4,1 | 0,95 → 0,55 | 0/3 → 0/3 |
| Mercador | 4,1 → 1,5 | 0,93 → 0,33 | 0/3 → 0/3 |
| Rei Goblin | 1,7 → 1,7 | 0,58 → 0,33 | 0/3 → 0/3 |
| Rei Lagarto | 3,2 → 3,1 | 0,64 → 0,55 | 0/3 → 0/3 |
| Xamã, mundo 1 | 4,0 → 2,4 | 0,17 → 0 | 1/3 → 2/3 |
| Xamã, mundo 5 | 5,5 → 4,1 | 0 → 0 | 2/3 → 2/3 |
| Xamã, mundo 9 | 5,2 → 7,9 (piorou) | 0,33 → 0,33 | 1/3 → 1/3 |

- O robô **ainda não vence nenhum rei**: a medida serve para comparar golpes, não para dizer se a luta está na dificuldade certa. Falta gente jogando.
- "ataca" quase não mudou (12 a 16 quedas/min): bater sem olhar continua perdendo. Exceção: Xamã mundo 1, 1/3 → 3/3.
- Golpes em que ele caía (quedas/usos): anéis 12/14 → 8/39; adagas 17/35 → 0; bumerangue 14/41 → 1/24; bolotas 18/23 → 0; marreta 15/15 → 10/15; salto do Tubarão 18/20 → 17/25; queda da Aranha 17/38 → 15/36.
- Nenhum golpe em que ele caiu depois fica sem sobrevivente. Os que mais derrubam ainda: salto do Tubarão, marreta e queda da Aranha (aqui ele pula em cima dela já pousada).

## O que mudou
- **CH5-05**: a cor da barra clareia até 3:1 contra o trilho (`src/ui/barcolor.ts`). Antes o Tubarão tinha 1,27.
- **CH5-06**: régua única em `boss.ts` (`HAZARD`, `highY`): onda baixa até 24 px; golpe alto pega em pé (50) e passa sobre quem agacha (33).
- **CH5-07**: os corais somem na morte e nascem 60 px mais longe do ponto de volta. O salto do Tubarão mira o chão, não os pés no ar.
- **CH5-08**: a marca do salto dura até o pouso, com a largura do golpe; capangas ganham marca de 0,5 s e nascem longe de quem renasce.
- **CH5-09**: "PULO DUPLO!" nas 3 primeiras investidas da luta; na investida o chefe baixa a cabeça (contato 75% → 50% da altura).
- **CH5-12**: as teias somem antes da queda, que espera a caveira se soltar; aviso 400 → 550 ms; marca ao descer do teto.
- **Avisos**: mínimo de 300 ms (antes: anéis, garras e feitiços 0; adagas 240; salto do Minotauro 220 na parte III). Linha pontilhada mostra a altura de osso, adagas, língua e anéis.
- **Achados do medidor**: o Xamã matava no ar ao surgir, sem aviso; os anéis vinham mais juntos que um pulo inteiro (560 → 860 ms); bolotas 90 → 110 px entre si; marreta 380 → 540 ms na primeira e mais baixa.

## Versus
- A "fase 2" do teste antigo é uma fase de chave, que o Versus não oferece: o "sempre 7,6 s" não existia para o jogador. O teste agora usa 0, 1 e 12 e recusa fase fora da lista.
- **Choque**: com ATACAR no mesmo quadro, o jogador 2 sempre aparava (ordem da lista). Agora os dois são empurrados. Primeira queda: 14 × 3 a favor do P2 → 30 × 30. **Regra do Versus mudou (vale no online).**
- **SOC-13**: a CPU defende (10/30/50% por nível), agacha do tiro alto, atira de longe, usa o segundo pulo (parede de 2 blocos, vazio) e vai atrás do outro quando ninguém tem a vez.

| CPU × CPU, normal, 60 partidas (fases 0, 1, 12) | antes | depois | meta |
|---|---|---|---|
| P1 vence | 43% | 43% | 45 a 55% |
| mediana | 18 s | 17,7 s | 45 a 120 s |
| dentro de 45 a 120 s | 20% | 17% | |
| sem fim em 240 s | 4 | 0 | 0 |
| mortes no caos | 14% | 8% | até 15% |

- As duas metas **não foram atingidas**. 43% em 60 partidas não se distingue de 50% (margem de ±13).
- Duração: quem derruba corre até o fim em ~8 s. Alongar exige mudar a regra (distância ou renascer), não a CPU. Sugestão: medir a **série** (melhor de 3), não a rodada; 20 a 45 s por rodada parece meta melhor. Decisão em aberto.
- Em 26 fases (3 sementes, medido antes do choque): sem fim 16 de 91 → 6 de 78. Ainda travam às vezes: 54, 55 e 58.
- **SOC-02**: faltava só a coluna da CPU, que ainda obedecia às setas. **SOC-14**: "TESTE" virou "PODERES: MEUS/TODOS", sempre com limite de 3. O sorteio dos poderes da CPU usa o `rand`.
- **SOC-11**: o título encolhe até 780 px (testado com 14 letras W).

## Fora ou não verificado
- CH5-03, CH5-04 (música), CH5-10 e CH5-11 não eram desta tarefa. A tabela da série segue fora da tela dividida.
- A mesma semente às vezes repete com 1 quadro de diferença (fase 0 agora; outras 3 fases já no antes). Causa não achada.
- Avisos, alturas e barras não foram conferidos em captura, só por medida e teste. Choque sem teste unitário e sem teste no online.
