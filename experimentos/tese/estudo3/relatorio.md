# Estudo 3: relatório da coleta e da análise pré-registrada

Coleta de 2026-12-14 a 2026-12-21. Análise em 2026-12-21, depois do fim dos dois
braços. Pré-registro: `pre-registro.md`, versão 1, com as Emendas 1 e 2 e a
errata da Emenda 2.

Resultados completos:
- `resultados/resultados.json`: primárias com Holm, secundárias e H1 (braço
  principal; H1 usa os dois braços);
- `resultados-robustez-haiku/resultados.json`: as mesmas estatísticas só no
  braço Haiku;
- `../teoria/resultados/resultados.json`: T1 a T4 da Emenda 2;
- `resultados/emenda1_causas.json`: a reconstrução prevista na Emenda 1;
- `resultados/exploratorio_topologia.json`: análise exploratória, não
  pré-registrada (seção 8).

## 1. Execução

| | braço principal | braço de robustez |
|---|---|---|
| configuração | `campanhas/tese/e3-fatorial.json` | `campanhas/tese/e3-robustez-modelo.json` |
| modelo | claude-sonnet-5 | claude-haiku-4-5-20251001 |
| sessões válidas | 72 de 72 | 18 de 18 |
| início e fim (UTC) | 2026-12-14 21:12 a 2026-12-21 10:43 | 2026-12-21 10:44 a 17:05 |
| chamadas registradas | 3.754 | 410 |
| custo pelos resumos (`custoUsd`) | US$ 97,73 | US$ 14,60 |
| custo real (cache de chamadas pagas) | US$ 122,10 | US$ 14,77 |

**Custo total**
- Pelos resumos: US$ 112,33.
- Real: **US$ 136,88**, em 4.164 chamadas pagas. O teto de parada era US$ 180
  e o orçamento, US$ 200.

**Por que os dois números diferem.** O custo real soma o `custoUsd` de cada
resposta guardada em `.cache-llm/`. Cada chamada paga fica lá uma vez, inclusive
as de execuções interrompidas. O `custoUsd` dos resumos conta como zero as
chamadas que uma sessão retomada reaproveitou do cache.

**Sessões refeitas pela regra de exclusão (seção 6): nenhuma.**
- Todas as 90 sessões chegaram aos 12 dias.
- `agentesSemAcao` foi 0 em todas, `errosDeChamada` foi 0, e houve 0 falhas
  de estrutura em 4.164 chamadas.
- A pasta `_refeitas/` não chegou a ser criada.

**Sessões interrompidas e retomadas com a mesma semente.** Não são exclusões.
- O plano de uso do CLI atingiu o limite várias vezes: são 56 linhas de espera
  nos logs.
- O contêiner da coleta foi reiniciado durante algumas dessas esperas. Isso
  matou as sessões em andamento.
- Ao retomar, cada sessão interrompida recomeçou do início com a mesma semente,
  e as chamadas já feitas vieram do cache. A chave do cache inclui modelo,
  prompt de sistema, prompt do usuário, temperatura, semente, máximo de tokens
  e esquema.
- Conferi que nenhuma resposta do cache foi usada em mais de uma sessão.
- Foram 24 sessões no braço principal e 4 no de robustez (chamadas do cache /
  total):
  - t3-ferro-centralizada, separada: grafo r01 (19/84), texto r01 (54/84),
    texto r02 (29/83), texto r03 (34/82)
  - t3-ferro-distribuida, separada: grafo r01 (62/82), texto r01 (74/83),
    texto r02 (63/83), texto r03 (59/82)
  - t3-ferro-modular, separada: grafo r01 (39/81), texto r01 (55/83),
    texto r02 (57/83), texto r03 (36/82)
  - t3-sargaco-centralizada, separada: grafo r02 (66/85), grafo r03 (69/83)
  - t3-sargaco-distribuida: compartilhada grafo r02 (16/22), compartilhada
    grafo r03 (17/23), separada texto r01 (27/83), separada texto r02 (23/80)
  - t3-sargaco-modular: compartilhada grafo r01 (21/22), compartilhada grafo
    r02 (14/19), compartilhada grafo r03 (15/21), compartilhada texto r01
    (7/21), compartilhada texto r02 (9/23), separada texto r01 (3/83)
  - Haiku, compartilhada × texto: t3-ferro-distribuida r01 (1/19),
    t3-ferro-modular r01 (5/22), r02 (4/22), r03 (2/22)

**Condução da coleta.** Nada disso tocou o simulador, os mundos, as
configurações nem os prompts.
- A partir de 2026-12-16, um supervisor (`saida/_controle/supervisor.sh`)
  reiniciava o mesmo comando da campanha quando o processo morria. Ele também:
  - aplicava as condições de parada: custo real acima de US$ 180, mais de 3
    sessões a refazer, falhas de estrutura acima de 10%;
  - passava ao braço de robustez depois das 72 sessões;
  - fazia backup de `saida/` a cada 30 minutos para a branch
    `claude/instrucoes-md-tzuy31`.
- Nenhuma condição de parada foi atingida.

## 2. Análises primárias (braço principal, n = 72, Holm sobre P1, P2, P4 e P6a)

| id | hipótese | estatística | p bruto | p Holm | previsão |
|---|---|---|---|---|---|
| P1 | tempo: centralizada < distribuída < modular | ρ = −0,168 (5.000 permutações dentro dos blocos); médias do dia da linha única: centralizada 12,13, distribuída 7,29, modular 10,75 | 0,905 | 0,905 | **não confirmada** |
| P2 | ρ(distância, primeiro dia) > 0 | ρ mediano 0,616 (média 0,591); 71 de 72 sessões positivas; Wilcoxon de um grupo | 1,2 × 10⁻¹³ | 4,9 × 10⁻¹³ | **confirmada** |
| P4 | AUC(λ2) > AUC(contato do dia) | 2.093 pares-dia, 254 fusões; AUC(λ2) = 0,871 [0,831; 0,907]; AUC(contato) = 0,863 [0,835; 0,894]; diferença 0,008 [−0,013; 0,030], bootstrap de sessões | 0,222 | 0,443 | **não confirmada** |
| P6a | informação separada demora mais | média 10,44 (separada) contra 9,67 (compartilhada); diferença mediana 0; Wilcoxon pareado, n = 36 pares | 0,071 | 0,213 | **não confirmada** |

Relatado ao lado de P4, como manda a seção 4:
- AUC(λ2) > 0,5, com IC de 95% de [0,831; 0,907].
- AUC da distância no grafo de premissas: 0,649 [0,624; 0,670].

## 3. Análises secundárias (sem correção; todas relatadas)

### Braço principal

| id | estatística | p | direção prevista |
|---|---|---|---|
| P3a: fora menos dentro > 0 (modular) | média 7,64 dias, mediana 8,67; 24 de 24 positivas | 9,1 × 10⁻⁶ | sim |
| P3b: excesso no lugar-ponte > 0 (modular) | média −0,015, mediana −0,047; 7 de 24 positivas | 0,870 | não |
| P3c: excesso no lugar do centro > 0 (centralizada) | média 0,070, mediana 0,103; 14 de 24 positivas | 0,055 | na direção, p > 0,05 |
| P5a: tempo, grafo × texto (bilateral) | 10,50 (grafo) contra 9,61 (texto); diferença mediana 0; n = 36 | 0,127 | sem direção prevista |
| P5b: aderência, grafo > texto | ρ médio 0,602 (grafo) contra 0,579 (texto); n = 36 | 0,289 | não |
| P6b: fechamento, separada > compartilhada | 0,107 contra 0,053; diferença mediana 0; n = 36 | 0,032 | sim |
| P6c: causas por evento, separada < compartilhada | 1,650 contra 1,744; diferença mediana −0,129; n = 36 | 0,00026 | sim |
| P7: P1 com informação compartilhada | ρ = −0,024; médias: centralizada 11,33, distribuída 6,67, modular 11,00 | 0,553 | não |
| P7: P1 com informação separada | ρ = −0,342; médias: centralizada 12,92, distribuída 7,92, modular 10,50 | 0,978 | não |

**H1, mundo × modelo.** Usa o braço principal mais o de robustez, só nas
células compartilhada × texto, com 6 sessões por mundo e 2.000 permutações.
O excesso médio de η² do par sobre o nulo foi **0,568**. O da interação
par × modelo foi **0,064**. A previsão (par > interação) foi **confirmada**.

| mundo | η² par (nulo) | p par | η² par × modelo (nulo) | p par × modelo |
|---|---|---|---|---|
| t3-ferro-centralizada | 0,724 (0,166) | 0,0005 | 0,103 (0,056) | 0,100 |
| t3-ferro-distribuida | 0,570 (0,165) | 0,0005 | 0,179 (0,089) | 0,112 |
| t3-ferro-modular | 0,809 (0,166) | 0,0005 | 0,070 (0,039) | 0,097 |
| t3-sargaco-centralizada | 0,785 (0,166) | 0,0005 | 0,033 (0,043) | 0,802 |
| t3-sargaco-distribuida | 0,704 (0,166) | 0,0005 | 0,231 (0,058) | 0,094 |
| t3-sargaco-modular | 0,815 (0,166) | 0,0005 | 0,088 (0,037) | 0,101 |

O p de 0,0005 é o menor possível com 2.000 permutações.

### Robustez: as mesmas estatísticas só no braço Haiku

Estes números vêm de uma rodada separada de `estudo3.py`, só com
`saida/e3-robustez-modelo`. Não entram na correção de Holm. Esse braço tem só
as células compartilhada × texto, então P5a, P5b, P6a, P6b, P6c e P7 com
informação separada não se aplicam (n = 0).

| id | estatística | p |
|---|---|---|
| P1 | ρ = −0,313; médias: centralizada 13,00, distribuída 8,67, modular 11,50; n = 18 | 0,884 |
| P2 | ρ mediano 0,720; 18 de 18 positivas | 3,8 × 10⁻⁶ |
| P4 | 767 pares-dia, 68 fusões; AUC(λ2) = 0,724 [0,638; 0,809]; AUC(contato) = 0,749 [0,687; 0,810]; diferença −0,025 [−0,069; 0,030] | 0,822 |
| P3a | média 7,31; 6 de 6 positivas | 0,016 |
| P3b | média −0,108; 0 de 6 positivas | 1,000 |
| P3c | média 0,079, mediana 0,000; 3 de 6 positivas | 0,578 |

O `resultados.json` dessa rodada traz um p de 0,0002 em "P7 com informação
separada", calculado sobre n = 0, com ρ = NaN. Esse valor não tem significado
(ver anomalias).

## 4. Testes da teoria (Emenda 2)

**Previsões fixadas antes da análise.** `experimentos/tese/teoria/previsoes.json`
tem sha256
**`32aa4e0c4b7d7341f64c189bc3fce615df6f2d47b104463af14dce466b02c4aa`**.
- O valor confere com o registrado na Emenda 2.
- O arquivo não mudou desde o commit `01dc58a` (2026-12-16 03:26 UTC), feito
  com 18 das 72 sessões coletadas e nenhum desfecho calculado.
- `estudo3_teoria.py` rodou só no braço principal (n = 72), sem correção, como
  manda a Emenda 2.

| teste | resultado | p | previsão |
|---|---|---|---|
| T1a: médias de célula observadas crescem com as previstas (12 células) | ρ de Spearman = 0,113 | 0,361 | **não confirmada** |
| T1b: com informação compartilhada, diferenças entre topologias dentro de ±1,5 dia (TOST) | centralizada − distribuída = 4,67 (p 0,996); centralizada − modular = 0,33 (p 0,161); distribuída − modular = −4,33 (p 0,988); nenhuma equivalente | ver ao lado | **não confirmada** |
| T2: primeiro dia previsto se correlaciona com o observado | ρ mediano 0,559; n = 72 | 8,6 × 10⁻¹⁴ | **confirmada** |
| T2: correlação do modelo maior que a da distância no grafo de premissas | ρ do modelo 0,559 contra 0,616 da distância | 0,99996 | **não confirmada** |
| T3a: excesso no centro > 0 (centralizada, separada) | média 0,006, mediana −0,014; 6 de 12 positivas; previsto +0,087 | 0,558 | **não confirmada** |
| T3b: excesso no centro maior com separada que com compartilhada | 0,006 contra 0,134; previsto 0,087 contra 0,000 | 0,960 | **não confirmada** |
| T4: mais linhas fechadas com separada | 0,107 contra 0,053; previsto 0,101 contra 0,027 | 0,032 | **confirmada** |

Para T1a, as médias previstas e observadas por célula de dia da linha única
(13 = nunca) foram:

| mundo | compartilhada: prevista | compartilhada: observada | separada: prevista | separada: observada |
|---|---|---|---|---|
| ferro-centralizada | 4,9 | 11,8 | 10,4 | 12,8 |
| ferro-distribuida | 4,6 | 6,3 | 10,7 | 8,2 |
| ferro-modular | 4,6 | 9,0 | 10,7 | 8,8 |
| sargaco-centralizada | 4,9 | 10,8 | 10,4 | 13,0 |
| sargaco-distribuida | 4,6 | 7,0 | 10,7 | 7,7 |
| sargaco-modular | 4,6 | 13,0 | 10,7 | 12,2 |

## 5. Emenda 1: causas descartadas no modo separado

Reconstruída por `analise/tese/emenda1_causas.py`, um script novo, só de
análise. Saída em `resultados/emenda1_causas.json`.
- **Universo:** as 36 sessões com informação separada, 2.592 chamadas de ação
  (6 personagens × 12 dias × 36).
- **Método:** para cada chamada, as causas citadas na resposta e ausentes do
  `causadoPor` do evento gravado. Os cortes por `causasMaximas` seriam contados
  à parte, mas foram 0 em todas as sessões.
- **Resultado:** 3.920 causas citadas e **0 descartadas** por serem
  desconhecidas. Nenhum personagem citou um evento fora dos que ele viu ou
  ouviu.

## 6. Emendas e errata

- **Emenda 1** (2026-12-15, só de análise): reconstruir `causasDesconhecidas` a
  partir de `chamadas.jsonl`. Feita, na seção 5.
- **Emenda 2** (2026-12-16): previsões da teoria e testes T1 a T4, registrados
  antes da análise. Feita, na seção 4.
- **Errata da Emenda 2** (2026-12-16): o texto diz 16 sessões, mas o commit da
  emenda foi feito com 18 de 72.
- Nenhuma mudança no simulador, nos mundos, nas configurações, nos prompts ou
  nos scripts `estudo3.py` e `estudo3_teoria.py` durante a coleta.

## 7. Anomalias observadas (só descritas)

1. **Censura do desfecho de tempo.** Muitas sessões nunca chegaram à linha
   única e receberam o valor 13:
   - braço principal: 35 de 72; por topologia, centralizada 19 de 24,
     distribuída 2 de 24, modular 14 de 24;
   - braço Haiku: 11 de 18.

   As médias de P1, P6a, P7 e T1 são, em boa parte, médias de valores
   censurados.
2. **Ações para outros personagens no modo separado.** As respostas por
   personagem às vezes trouxeram ações para mais de um personagem.
   - O simulador manteve a ação do personagem chamado e descartou as outras.
   - Foram 722 ações descartadas (`acoesDescartadas`), todas no modo separado,
     contra 0 no modo compartilhado.
3. **Locais inválidos:** 144 no braço principal (108 no compartilhado, 36 no
   separado) e 84 no braço Haiku. Nesses casos o simulador manteve o personagem
   no lugar anterior.
4. **Custo acima das estimativas.**
   - O estimador interno previa US$ 33 para o braço principal e US$ 2,87 para o
     de robustez.
   - O custo real foi US$ 122,10 e US$ 14,77.
   - Uma sessão Haiku custou cerca de US$ 0,81 em média. Com informação
     separada, uma sessão Sonnet custou cerca do dobro de uma compartilhada
     (US$ 2,3 contra 1,1).
5. **Retomadas pelo cache** (seção 1). Por isso o `custoUsd` dos resumos
   subestima o gasto em US$ 24,55 no total.
6. **Duração da coleta.** A previsão era de cerca de um dia; levou 7, por causa
   das pausas no limite de uso do plano do CLI e dos reinícios do contêiner.
   A ordem de execução das células acompanhou o manifesto da campanha e não
   mudou.
7. **Valor sem sentido no `resultados.json` do braço Haiku.** "P7 com
   informação separada" aparece com p = 0,0002 e ρ = NaN sobre n = 0. Vem da
   permutação de um vetor vazio e não é resultado.
8. **Previsões de tempo da teoria.** A Emenda 2 já registrava que o modelo
   prevê a linha única cerca de um dia antes do observado no Estudo 1. Aqui a
   diferença foi maior: no modo compartilhado as médias observadas por célula
   ficaram entre 6,3 e 13,0, contra 4,6 a 4,9 previstas.

## 8. Análise exploratória da topologia (não pré-registrada)

**Status.** Esta análise **não estava no pré-registro**. Foi definida e
calculada depois de conhecidos os resultados das seções 2 a 4, a partir do
padrão visto em P1. Não confirma nem refuta nenhuma hipótese registrada e não
entra na família de Holm. Deve ser lida como geradora de hipóteses para um
estudo futuro.

**Script e saídas.**
- Script: `analise/tese/figuras_estudo3.py`.
- Lê `resultados/resultados.json` e grava `resultados/exploratorio_topologia.json`.
- Também gera a figura `experimentos/tese/figuras/estudo3_linha_unica.{png,pdf}`.

**Dados.** O braço principal (72 sessões Sonnet), agrupado nos mesmos 24 blocos
do pré-registro: cenário × informação × representação × repetição. Cada bloco
tem uma sessão de cada topologia. O desfecho é o dia da linha única, com
censura em 13.

**Testes.** Friedman entre as três topologias, depois Wilcoxon pareados por
bloco (bilaterais, sem correção).

| comparação | diferença média (dias) | diferença mediana | blocos a mais / a menos / empatados | estatística | p |
|---|---|---|---|---|---|
| Friedman (3 topologias) | | | | χ² = 25,54 | 2,8 × 10⁻⁶ |
| centralizada − distribuída | 4,83 | 5,5 | 21 / 0 / 3 | W = 0 | 5,6 × 10⁻⁵ |
| modular − distribuída | 3,46 | 3,5 | 18 / 4 / 2 | W = 18,5 | 0,0004 |
| centralizada − modular | 1,38 | 0,0 | 10 / 4 / 10 | W = 28 | 0,123 |

Mediana do dia da linha única por topologia: distribuída 7, modular 13,
centralizada 13.

**Sessões que chegaram à linha única até o dia 12:**

| topologia | compartilhada | separada |
|---|---|---|
| distribuída | 11 de 12 | 11 de 12 |
| modular | 4 de 12 | 6 de 12 |
| centralizada | 4 de 12 | 1 de 12 |

**Fechamento médio (C/N) por célula:**

| topologia | compartilhada | separada |
|---|---|---|
| distribuída | 0,021 | 0,014 |
| modular | 0,000 | 0,096 |
| centralizada | 0,139 | 0,210 |

**Leitura descritiva.** A topologia distribuída chegou à linha única mais cedo
e com mais frequência que as outras duas, nos dois modos de informação. Entre
centralizada e modular não houve diferença detectável. Esse padrão é o oposto
da ordem registrada em P1, que previa a centralizada mais rápida.

**Cautelas.**
1. A comparação foi escolhida depois de ver os dados.
2. Em 10 dos 24 blocos, centralizada e modular empataram, quase sempre porque
   as duas foram censuradas em 13. O teste entre elas tem pouca informação.
3. Para valer como resultado, o padrão precisa de um estudo novo, com a
   direção "distribuída mais rápida" registrada antes da coleta.
