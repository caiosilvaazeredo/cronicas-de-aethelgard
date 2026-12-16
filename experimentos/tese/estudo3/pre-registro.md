# Pré-registro: Estudo 3 da tese, intervenção fatorial na topologia do mundo

Versão 1, 2026-12-11. Escrito antes de qualquer sessão com modelo real dos
mundos `t3-*`. O teste do pipeline usou só o provedor simulado, que não conhece
o conteúdo dos mundos. Qualquer mudança depois da primeira sessão real entra
como emenda datada no fim deste arquivo.

## 1. Pergunta e hipóteses

O Estudo 1 (artigo "Narrative Attractors", 44 sessões) mostrou duas camadas na
convergência das histórias:
- a **existência** do atrator de linha única vem da densidade de ligações
  causais;
- o **caminho** (quais linhas se fundem, onde e em torno de quê) segue as
  premissas.

O Estudo 2 reanalisou as mesmas 44 sessões como grafos. A identidade do par de
personagens explicou 38% a 43% da variância do acoplamento causal, contra 5%
ao acaso. A distância no grafo de premissas se correlacionou com o primeiro dia
de acoplamento (ρ mediano 0,37). O λ2 do grafo de contato de duas linhas previu
a fusão no dia seguinte com AUC de 0,82. Mas eram só dois mundos e nenhuma
manipulação. O Estudo 3 manipula a topologia do mundo e testa três coisas: se
ela muda o tempo e o caminho da convergência, se o sinal espectral se replica e
o que fazem a separação da informação e a representação em grafo.

- **H3 (topologia).** Com o conteúdo das premissas fixo, a fiação do grafo de
  mundo muda o tempo até a linha única e o caminho das fusões.
  - Ordem prevista do tempo até a linha única: centralizada < distribuída <
    modular.
  - No mundo modular, os pares do mesmo módulo se acoplam antes dos pares de
    módulos diferentes, e as fusões se concentram no lugar-ponte.
  - No mundo centralizado, as fusões se concentram no lugar do centro.
- **H1 (mundo prevê história).** Em mundos novos, a distância entre dois
  personagens no grafo de premissas prevê o dia em que eles se ligam
  causalmente. No braço com dois modelos, a identidade do par (o mundo)
  explica mais variância do acoplamento do que a interação par × modelo.
- **H2 (sinal espectral).** O λ2 do grafo de contato de duas linhas no dia d
  prevê a fusão delas no dia d+1 melhor que o acaso e melhor que a contagem de
  contatos do mesmo dia.
- **Informação.** Com uma chamada por personagem, cada uma só com o que ele viu
  ou ouviu, a densidade causal cai, a fusão demora mais e o fechamento aumenta.
- **Representação.** Dar aos agentes o grafo de mundo explícito, além da prosa,
  aumenta a aderência do acoplamento à distância no mundo. A direção do efeito
  sobre o tempo não é prevista (teste bilateral).

## 2. Delineamento

Fatorial completo, sem jogador, sem estado das tramas no prompt, 6 agentes, 12
dias, temperatura 0,7 (registrada; o CLI não a aplica), limiar de estabilidade
k = 3, janela de 3 dias.

| fator | níveis |
|---|---|
| topologia | centralizada, distribuída, modular |
| cenário (bloco) | Ilha do Sargaço, Vila do Ferro |
| informação | compartilhada (uma chamada decide todos, como no Estudo 1), separada (uma chamada por personagem) |
| representação | texto (premissas em prosa), grafo (prosa mais a lista de arestas do grafo de mundo) |
| repetição | 3, pareadas por semente (sementes 701, 702, 703 em todas as células) |

São 3 × 2 × 2 × 2 × 3 = 72 sessões com `claude-sonnet-5`
(`campanhas/tese/e3-fatorial.json`).

O braço de robustez tem 18 sessões com `claude-haiku-4-5-20251001`, nos 6
mundos, só nas células compartilhada × texto, com as mesmas sementes
(`campanhas/tese/e3-robustez-modelo.json`).

**Mundos.** Gerados por `analise/tese/gerar_mundos.py`. Os seis personagens, os
seis lugares (cada personagem começa no seu) e os sete tipos de relação (dívida,
rivalidade, testemunha, suspeita, negócio, proteção, promessa) são os mesmos nas
três topologias de cada cenário. Muda só quem se liga a quem e onde as relações
ancoradas acontecem.

| topologia | arestas entre agentes | λ2 (agentes) | modularidade | centralização de grau |
|---|---|---|---|---|
| centralizada | estrela no personagem 0, mais (1,2) e (3,4); todas as âncoras no lugar do personagem 0 | 1,00 | 0,12 | 0,80 |
| distribuída | anel de 6 mais a corda (0,3); âncoras em lugares diferentes | 1,00 | 0,12 | 0,20 |
| modular | dois triângulos ligados pela ponte (2,3); cada módulo com sua âncora, e a ponte num lugar que só ela cita | 0,44 | 0,36 | 0,20 |

**Informação separada.** Detalhe em `core/mundo/motor.ts`, `passoAgentesSeparados`.
- Os personagens são chamados um a um, na ordem fixa dos agentes ativos, todos
  a partir do estado do início do dia.
- O prompt de cada um traz o mundo, as premissas dele, os outros habitantes
  (só os nomes) e os eventos da janela que ele viu ou ouviu.
- Causas fora do que ele conhece são descartadas e contadas
  (`causasDesconhecidas`).
- Os relatos continuam numa chamada única, como no Estudo 1.

**Representação em grafo.** Detalhe em `core/prompts/agente.ts`, `blocoGrafoMundo`.
- O prompt recebe a lista de arestas (`agente --relação--> agente (em lugar)` e
  `agente --começa em--> lugar`) com uma legenda de nomes.
- No modo separado, cada personagem só vê as arestas que ele conhece. Quem é
  alvo de "testemunha" ou "suspeita" não sabe de quem ela vem.

## 3. Desfechos

Calculados por `analise/tese/estudo3.py` a partir da detecção de linhas do
próprio `services/arcos.ts`, refeita dia a dia (`analise/tese/reanalisar.ts`).
- **Dia da linha única:** primeiro dia (≥ 2) em que resta uma só linha nascida
  e não absorvida. Se isso nunca acontece, o valor é 13, por censura em
  dias + 1.
- **Fechamento C/N e fusão F/N:** como na emenda 1 do pré-registro do Estudo 1.
- **Causas por evento:** só eventos depois do dia 1.
- **ρ(distância, primeiro dia):** Spearman, entre os 15 pares de personagens,
  entre a distância no grafo de premissas e o primeiro dia com ligação causal
  entre eventos dos dois. Valor 13 se os dois nunca se ligam.
- **Fora menos dentro (modular):** primeiro dia médio dos pares de módulos
  diferentes menos o dos pares do mesmo módulo.
- **Excesso no lugar-alvo:** fração dos eventos de fusão no lugar-ponte
  (modular) ou no lugar do centro (centralizada), menos a fração de todos os
  eventos da sessão nesse lugar.
- **Pares de linhas (H2):** para cada par de linhas vivas no fim do dia d
  (d ≥ 2), o rótulo é 1 se as duas se fundem no dia d+1. O preditor é o λ2 do
  grafo formado pelos eventos das duas linhas, com as arestas causais e as de
  contato do dia d (mesmo lugar, ou uma testemunha em comum). É idêntico ao do
  Estudo 2.

## 4. Análises confirmatórias

Todas usam as 72 sessões do braço principal. A família primária tem correção
de Holm (α = 0,05):

| id | hipótese | teste | direção |
|---|---|---|---|
| P1 | H3: tempo até a linha única segue a ordem centralizada < distribuída < modular | Spearman entre a ordem prevista e o desfecho, com 5.000 permutações da topologia dentro de cada bloco (cenário × informação × representação × repetição) | unilateral |
| P2 | H1: ρ(distância, primeiro dia) > 0 | Wilcoxon de um grupo sobre as 72 sessões | unilateral |
| P4 | H2: AUC(λ2) > AUC(contato do dia) | diferença pareada de AUC, IC por bootstrap de sessões (2.000) | unilateral |
| P6a | Informação: separada demora mais | Wilcoxon pareado (mesmo mundo, repetição e representação) | unilateral |

Secundárias, sem correção, relatadas todas:
- P3a: fora menos dentro > 0 nos mundos modulares.
- P3b: excesso no lugar-ponte > 0 nos modulares.
- P3c: excesso no lugar do centro > 0 nos centralizados.
- P5a: tempo, grafo × texto (bilateral).
- P5b: ρ(distância, primeiro dia), grafo > texto.
- P6b: fechamento, separada > compartilhada.
- P6c: causas por evento, separada < compartilhada.
- P7: P1 dentro de cada modo de informação.
- H1 mundo × modelo, no braço principal mais o de robustez, só nas células
  compartilhada × texto. Para cada mundo, decompõe o acoplamento do par,
  padronizado na sessão, em par e par × modelo, com nulos por permutação
  (2.000). A previsão é que o excesso médio de η² do par sobre o nulo supere
  o da interação.

A AUC(λ2) > 0,5 de P4 é relatada com IC de 95%.

## 5. Tamanho da amostra

Calculado por simulação (`analise/tese/poder_estudo3.py`) a partir da
distribuição do dia da linha única nas 32 sessões de 12 dias do Estudo 2
(média 6,7, DP 3,7).
- Com 3 repetições (72 sessões), o poder é de cerca de 0,9 para um
  deslocamento de 1,5 dia por nível de topologia.
- O poder é de cerca de 0,8 para um deslocamento de 2 dias com a informação
  separada.
- Com 2 repetições, ficaria abaixo de 0,75 nos dois casos.

As análises por par (P2, P3a, P4) têm muito mais observações (15 pares ou
centenas de pares de linhas por sessão).

## 6. Exclusões e falhas

- Uma sessão só entra se terminar os 12 dias.
- Chamadas com falha de estrutura seguem a política de novas tentativas do
  simulador. Uma sessão com mais de 20% das ações de agentes perdidas
  (`agentesSemAcao`) é refeita com a mesma semente, e isso é registrado. Nada
  é descartado por resultado.
- Se o orçamento acabar antes do fim, analisa-se o que estiver completo, por
  repetição inteira (todas as 24 células da repetição r), e isso é registrado.

## 7. Custo e execução

- O estimador do simulador dá cerca de 4.250 chamadas e US$ 33.
- Pelos custos reais das sessões de Sonnet 5 do Estudo 1 (cerca de US$ 0,07 por
  chamada de ações e US$ 0,03 por relatos), a estimativa é de US$ 120 a 160
  para o braço principal e menos de US$ 10 para o de robustez.
- O orçamento da configuração é US$ 200.

```
npm run campanha -- --config campanhas/tese/e3-fatorial.json            # só estima
npm run campanha -- --config campanhas/tese/e3-fatorial.json --confirmar
npm run campanha -- --config campanhas/tese/e3-robustez-modelo.json --confirmar
python analise/tese/estudo3.py saida/e3-fatorial saida/e3-robustez-modelo
```

## 8. Teste do pipeline (antes da coleta)

Uma campanha de 48 sessões com o provedor simulado
(`campanhas/tese/e3-piloto-simulado.json`) e 18 no braço de robustez simulado
rodaram de ponta a ponta. A análise inteira foi executada sobre elas.

Como o simulado escolhe causas e lugares ao acaso, sem ler as premissas, as
análises que dependem do mundo deram nulas: P1 com p = 0,75, P2 com p = 0,61,
P3a a P3c com p ≥ 0,64. As que dependem só da mecânica deram positivas: P4 e
P6a. É o comportamento esperado de um controle negativo. Esses números não
são resultado.

## Emendas

Emenda 1, 2026-12-15, só de análise: o contador causasDesconhecidas não é exportado para resumo.json. O número de causas descartadas no modo separado será reconstruído de chamadas.jsonl (causas citadas na resposta bruta e ausentes do evento gravado). Nenhuma mudança no simulador durante a coleta.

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

Errata da Emenda 2 (2026-12-16): o texto diz "registrada com 16 de 72 sessões coletadas", mas o commit da emenda (69d8489) foi feito com 18 de 72 sessões concluídas. O texto original fica como estava; esta linha corrige o número. Nenhum desfecho foi calculado até o commit.
