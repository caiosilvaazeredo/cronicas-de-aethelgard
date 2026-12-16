### Emenda 2, 2026-12-16: previsões da teoria (antes de qualquer análise)

Registrada com 16 de 72 sessões coletadas. Nenhum desfecho do Estudo 3 foi
calculado ou olhado. Até aqui só se conferiu a qualidade dos dados: dias
completos, ações perdidas, erros e custo.

**O que muda.** Acrescenta-se uma família de testes da teoria da tese. As
análises P1 a P7 e H1 continuam como estavam.

**O modelo.** É o modelo de coalescência sobre o grafo de mundo
(`analise/tese/coalescencia.py`, com detecção de linhas pelo próprio simulador
em `analise/tese/linhas_sinteticas.ts`).
- Cada agente produz um evento por dia.
- O evento cita o do próprio agente e os de outros agentes com probabilidades
  que dependem de três coisas: terem estado no mesmo lugar, terem relação no
  grafo de mundo e haver informação compartilhada.
- Os lugares seguem uma cadeia de Markov guiada pelo grafo de mundo.
- Com informação separada, só o encontro liga dois agentes.
- Todos os parâmetros foram estimados com o Estudo 1, nunca com o Estudo 3.
- No Estudo 1, o modelo prevê a linha única cerca de um dia antes do observado
  (mediana 4 contra 5 a 5,5) e com dispersão menor. Isso fica registrado como
  limitação conhecida.

**As previsões.** Estão gravadas em `experimentos/tese/teoria/previsoes.json`.

| | compartilhada | separada |
|---|---|---|
| dia médio da linha única (13 = nunca) | 4,6 a 4,9 nas três topologias | 10,4 a 10,7 |
| sessões que chegam à linha única até o dia 12 | 89% a 92% | 45% a 47% |
| fração de linhas fechadas | 0,02 a 0,03 | 0,10 |
| excesso de fusões no lugar do centro (centralizada) | 0,00 | +0,09 |

A teoria prevê que **o tempo depende da informação, não da topologia**. Isso
contraria a ordem de P1: no modo compartilhado, as diferenças entre topologias
ficam abaixo de 0,4 dia. Já **o lugar das fusões depende da topologia
sobretudo quando a informação é separada**.

**Testes.** Todos rodam com `analise/tese/estudo3_teoria.py`, no braço
principal, e são todos relatados. Não há correção, porque é uma família nova e
separada:
- **T1a.** As 12 médias de célula (mundo × informação) crescem com as
  previstas. Spearman unilateral, com permutação das células.
- **T1b.** Com informação compartilhada, toda diferença entre topologias fica
  dentro de ±1,5 dia. TOST, α de 0,05 por lado.
- **T2.** Por sessão, o primeiro dia de acoplamento previsto para os 15 pares
  se correlaciona com o observado (Wilcoxon unilateral sobre os ρ). Essa
  correlação também supera a da distância no grafo de premissas (Wilcoxon
  pareado).
- **T3.** Nos mundos centralizados com informação separada, há excesso de
  fusões no lugar do centro (maior que zero, Wilcoxon unilateral), e esse
  excesso é maior do que com informação compartilhada (Wilcoxon pareado).
- **T4.** Há mais linhas fechadas com informação separada (Wilcoxon pareado). A
  magnitude prevista é relatada ao lado da observada.
