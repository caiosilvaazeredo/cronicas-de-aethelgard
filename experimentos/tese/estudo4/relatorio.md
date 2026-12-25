# Estudo 4: relatório da coleta e da análise pré-registrada

Coleta de 2026-12-23 17:34 UTC a 2026-12-25 03:37 UTC. Análise em 2026-12-25,
depois da última sessão. Pré-registro: `pre-registro.md`, versão 1, sem emendas.

Resultados completos: `resultados.json` (primário, S1 a S4, descritivos e as
126 sessões). Poder: `poder.json`.

## 1. Execução

| | |
|---|---|
| configuração | `campanhas/tese/e4-principal.json`, 126 mundos, uma sessão por mundo |
| modelo | `claude-sonnet-5` (único modelo efetivo em todas as chamadas pagas) |
| sessões válidas | 126 de 126 (42 blocos completos) |
| chamadas pagas | 2.740 |
| custo pelos resumos (`custoUsd`) | US$ 128,91 |
| custo real (cache de chamadas pagas desde o início da coleta) | **US$ 133,68** |

**Os dois custos.** O custo real soma o `custoUsd` de cada resposta gravada em
`.cache-llm/` depois do início da coleta (o cache também guarda as chamadas do
Estudo 3). Ele inclui as chamadas feitas por execuções interrompidas, que o
`custoUsd` dos resumos conta como zero nas sessões retomadas. Ficou abaixo do
teto de parada (US$ 180) e na faixa de planejamento (US$ 130 a 165).

**Sessões refeitas pela regra de exclusão: nenhuma.**
- Todas as 126 sessões chegaram aos 12 dias.
- `agentesSemAcao` foi 0 em todas, `errosDeChamada` foi 0, e houve 0 falhas de
  estrutura em 2.740 chamadas.
- Nenhuma condição de parada foi atingida: custo, sessões a refazer, falhas de
  estrutura e modelo efetivo ficaram dentro dos limites.

**Interrupções e retomadas.** Não são exclusões.
- A campanha foi iniciada 3 vezes: 23/12 17:34, 24/12 17:07 e 25/12 02:58 UTC.
  As duas últimas foram reinícios do contêiner, que matou o processo. O
  supervisor religou a campanha em 1 segundo cada vez.
- O log registra 12 avisos de limite de uso do CLI, com esperas de 52 a 184
  minutos.
- 8 sessões foram interrompidas no meio e recomeçaram com a mesma semente. As
  chamadas já feitas vieram do cache: `t4-ferro-distribuida-a06` (16 chamadas
  do cache), `t4-ferro-modular-a04` (13), `t4-ferro-centralizada-a06` (16),
  `t4-ferro-modular-a06` (7), `t4-sargaco-distribuida-a07` (19),
  `t4-sargaco-centralizada-a20` (7), `t4-sargaco-distribuida-a20` (5) e
  `t4-ferro-centralizada-a04` (16).
- Nada disso tocou o simulador, os mundos, as configurações, os prompts nem o
  script de análise.

**Conduta da coleta.** Durante a coleta olhou-se só qualidade e custo, nas
checagens de 4, 16, 28, 40, 52, 64, 76, 88, 100 e 112 sessões. Nenhum desfecho
foi calculado antes do fim. Um supervisor (`saida/_controle4/supervisor.sh`)
reiniciava a campanha, aplicava as condições de parada e fazia backup de
`saida/` a cada 30 minutos para a branch `claude/instrucoes-md-tzuy31`.

## 2. Desvios do pré-registro

- **Análise:** nenhum. `analise/tese/estudo4.py` está idêntico ao do commit
  `ff0c470`, anterior à primeira sessão paga, e foi rodado uma única vez sobre
  os dados completos.
- **Pré-registro:** depois de `ff0c470`, o único acréscimo foi o registro de que
  o Caio confirmou o tamanho e a regra do lugar (commit `fa2a329`, antes da
  coleta). Não houve emenda.
- **Poder:** o valor citado no planejamento (cerca de 0,78 para metade do efeito)
  não foi reproduzido. O pré-registro traz os números de
  `analise/tese/poder_estudo4.py` (seção 7).

## 3. Teste primário (42 blocos, sem correção; p é o maior dos dois)

H4: a distribuída chega à linha única viva antes da centralizada **e** antes da
modular. Desfecho: dia da linha única viva (13 = nunca).

| comparação (distribuída menos...) | diferença média (dias) | IC 95% (bootstrap de blocos) | blocos a menos / a mais / empatados | p (Wilcoxon unilateral) |
|---|---|---|---|---|
| centralizada | -1,05 (mediana -1,5) | [-2,50; +0,48] | 24 / 15 / 3 | 0,0896 |
| modular | -1,55 (mediana -2,0) | [-2,69; -0,38] | 26 / 14 / 2 | 0,0085 |

**p maior: 0,0896. A hipótese primária não foi apoiada.**

Leitura, pela tabela do pré-registro (primário não apoiado, S1 apoiado: "o
resultado do Estudo 3 não se confirmou"):
- A distribuída ficou à frente da modular, com IC que exclui o zero, mas com
  cerca de 31% da diferença observada no Estudo 3 (-1,55 contra -4,92 dias).
- Contra a centralizada, a direção é a prevista, mas o IC vai de -2,5 a +0,5
  dia. O efeito estimado é cerca de 29% do do Estudo 3 (-1,05 contra -3,58).
- O IC desse contraste não separa um efeito pequeno de um efeito nulo. O poder
  calculado para um quarto do efeito do Estudo 3 era 0,31 (seção 7 do
  pré-registro), então o estudo não decide entre "pequeno" e "inexistente" para
  distribuída contra centralizada. O resultado é inconclusivo para esse par.

## 4. Secundários (família de 4, correção de Holm)

| id | previsão | estatística | p bruto | p Holm | leitura |
|---|---|---|---|---|---|
| S1 | a ponte acopla depois dos pares dentro dos módulos | 42 sessões modulares; diferença média +2,88 dias (mediana +2,92); 27 sessões a mais, 15 a menos | 0,00094 | 0,0019 | **apoiado** |
| S2 | o tipo de relação muda o dia de acoplamento | 126 sessões; SS entre tipos = 3.675; 5.000 permutações | 0,0002 | 0,0006 | **apoiado** |
| S3 | distância 3 acopla depois de distância 2, entre pares sem relação direta | 84 sessões (distribuída e modular); diferença média +1,20 dia (mediana +1,33); 59 a mais, 13 a menos, 12 empates | 1,2 × 10⁻⁷ | 4,8 × 10⁻⁷ | **apoiado** |
| S4 | a centralizada fecha mais tramas que a distribuída | 42 blocos; fechamento médio 0,069 (centralizada) contra 0,047 (distribuída); 10 blocos a mais, 6 a menos, 26 empates | 0,125 | 0,125 | não apoiado |

Notas.
- O p de S2 (0,0002) é o menor possível com 5.000 permutações (1/5.001).
- S2 é conservador por construção (nota na seção 4 do pré-registro).
- **S2, médias do dia de acoplamento centradas na sessão, por tipo (dias):**
  testemunha +3,19, proteção +2,74, dívida -1,19, promessa -0,91, rivalidade
  -0,50, suspeita -0,35, negócio -2,98. O tipo "testemunha" é o mais lento, e
  foi justamente o que ficou sempre na ponte no Estudo 3.
- S3 mostra que a estrutura do grafo age além dos pares que o texto nomeia: os
  pares sem relação direta acoplam mais tarde quanto mais longe estão.

## 5. Descritivos (sem teste)

**Dia da linha única viva, média por topologia, e referência do Estudo 3**
(informação compartilhada, 12 sessões por topologia):

| topologia | Estudo 4 (42 sessões) | Estudo 3 (referência) |
|---|---|---|
| distribuída | 6,57 | 6,1 |
| centralizada | 7,62 | 9,7 |
| modular | 8,12 | 11,0 |

A distribuída praticamente não mudou. A centralizada e a modular convergiram
2,1 e 2,9 dias mais cedo do que no Estudo 3. A comparação é entre estudos, sem
teste, e os 12 blocos do Estudo 3 tinham uma só atribuição de tipos.

**Desfecho antigo** (tramas fechadas contam como vivas), média por topologia:
centralizada 8,40, distribuída 7,36, modular 8,69. No Estudo 3 (informação
compartilhada): 11,33, 6,67 e 11,00.

**Convergência (dia ≤ 12):**

| topologia | sessões que convergem | dia médio entre as que convergem |
|---|---|---|
| centralizada | 35 de 42 (83%) | 6,54 |
| distribuída | 38 de 42 (90%) | 5,89 |
| modular | 37 de 42 (88%) | 7,46 |

**Correlação entre distância no mundo e primeiro dia de acoplamento**, ρ
mediano por sessão: centralizada 0,66, distribuída 0,59, modular 0,78.

**Dia médio de acoplamento, tipo × topologia (dias):**

| tipo | centralizada | distribuída | modular |
|---|---|---|---|
| negócio | 2,71 | 2,14 | 2,31 |
| dívida | 4,60 | 3,88 | 4,07 |
| promessa | 4,43 | 4,55 | 4,40 |
| suspeita | 5,02 | 5,07 | 4,95 |
| rivalidade | 5,57 | 4,19 | 4,83 |
| testemunha | 7,33 | 10,81 | 7,52 |
| proteção | 8,45 | 8,07 | 7,81 |

Só descritivo: "testemunha" acoplou mais tarde na distribuída (10,8) do que nas
outras duas (7,3 e 7,5). Isso não foi testado e fica como observação para um
estudo futuro.

## 6. Anomalias (só descritas)

1. **Locais inválidos.** Foram 738 em 126 sessões (5,9 por sessão): centralizada
   7,8, distribuída 5,4, modular 4,3. No Estudo 3, as sessões Sonnet com
   informação compartilhada tiveram 3,0 por sessão. Quando isso acontece o
   simulador mantém o personagem no lugar anterior. Não foi analisado.
2. **Censura.** Só 16 sessões não chegaram à linha única viva (centralizada 7,
   distribuída 4, modular 5). No Estudo 3, 35 de 72 sessões não chegaram pelo
   desfecho antigo.
3. **Retomadas pelo cache** (seção 1): 8 sessões. O `custoUsd` dos resumos
   subestima o gasto em US$ 4,77.
4. **Poder.** O número de planejamento para meio efeito (0,78) não pôde ser
   reproduzido. O de `poder_estudo4.py` é 1,00 para meio efeito e 0,31 para um
   quarto, otimista por usar uma só atribuição de tipos por mundo.
5. **S4 no piloto simulado.** Deu p = 0,0498 sem correção, e na coleta real deu
   p = 0,125. O simulado não é um controle negativo puro para o fechamento.

## 7. Limites que o estudo não resolve

Um só provedor de modelos, 6 personagens, 12 dias, dois cenários, premissas que
nomeiam os pares ligados, e vínculos causais declarados pelo próprio modelo,
cuja validação humana ainda está pendente. Uma sessão por mundo: a variância
entre atribuições entra no erro dos blocos, mas não há repetição do mesmo mundo.
