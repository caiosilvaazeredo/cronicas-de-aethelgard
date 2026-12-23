# Pré-registro: Estudo 4 da tese, topologia com tipos de relação sorteados

Versão 1, 2026-12-23. Escrito antes de qualquer sessão com modelo real dos
mundos `t4-*`. O teste do pipeline usou só o provedor simulado, que não conhece
o conteúdo dos mundos. Qualquer mudança depois da primeira sessão real entra
como emenda datada no fim deste arquivo.

## 1. Pergunta e hipótese

**Origem da hipótese.** Ela vem de análises **exploratórias** do Estudo 3, não
de uma previsão anterior aos dados. A ordem pré-registrada no Estudo 3 (P1:
centralizada < distribuída < modular) falhou: os mundos distribuídos
convergiram primeiro. Esse padrão foi visto depois de conhecidos os dados
(`experimentos/tese/estudo3/relatorio.md`, seção 8) e tem dois problemas:

- **Confundimento.** No Estudo 3, cada tipo de relação ficou sempre na mesma
  aresta. A "testemunha", que acopla devagar (dia 9,4 em média), era sempre a
  ponte do mundo modular. Não dá para separar o efeito da topologia do efeito
  do tipo de relação.
- **Desfecho.** Pela definição usada no Estudo 3, uma trama fechada conta como
  viva para sempre. Um único fechamento impede a convergência. Isso explica
  quase toda a lentidão da topologia centralizada.

O Estudo 4 sorteia os tipos de relação entre as arestas e muda o desfecho para
que as tramas fechadas deixem de contar.

- **H4 (topologia).** Com os tipos de relação sorteados entre as arestas, a
  topologia distribuída chega à linha única viva **antes da centralizada e
  antes da modular**.
- **S1 (ponte).** Nos mundos modulares, o par da ponte acopla depois dos pares
  nomeados dentro dos módulos. É o teste direto do confundimento.
- **S2 (tipo).** O tipo de relação muda o dia de acoplamento do par.
- **S3 (estrutura além do texto).** Entre pares sem relação direta, os de
  distância 3 acoplam depois dos de distância 2.
- **S4 (fechamento).** A topologia centralizada fecha uma fração maior de
  tramas do que a distribuída.

Referência do Estudo 3 (informação compartilhada, 12 sessões por topologia),
dia médio da linha única viva, recalculado com o desfecho deste estudo:
distribuída 6,1, centralizada 9,7, modular 11,0.

## 2. Delineamento

| item | valor |
|---|---|
| topologias | centralizada, distribuída, modular (as mesmas arestas do Estudo 3) |
| cenários (bloco) | `sargaco`, `ferro` |
| atribuições de tipos | 21 por cenário: 3 quadrados latinos cíclicos de 7 giros, com ordens sorteadas |
| bloco | cenário + atribuição, com as 3 topologias: **42 blocos** |
| sessões | 42 × 3 = **126**, uma por mundo, sem repetições |
| modelo | `claude-sonnet-5` via `claude-cli` |
| fixos | informação compartilhada, representação em texto, 6 agentes, 12 dias, sem jogador, estado das tramas `nao-informa`, temperatura 0,7 (registrada; o CLI não a aplica), limiar de estabilidade k = 3 |

**Mundos.** Gerados por `analise/tese/gerar_mundos_e4.py` (semente 20261223),
que reaproveita `gerar_mundos.py` sem alterá-lo. O gerador confere que, em cada
cenário e topologia, cada tipo ocupa cada aresta exatamente 3 vezes. Saída:
`mundos/t4-<cenário>-<topologia>-a<NN>.json` (126 arquivos),
`experimentos/tese/estudo4/mundos.json` e `campanhas/tese/e4-principal.json`
(semente-base 800, 1 repetição, orçamento US$ 200). A ordem de coleta é
sorteada: blocos inteiros em ordem sorteada e, dentro do bloco, as três
topologias em ordem sorteada.

**Decisões do desenho.**
- **Uma sessão por mundo.** Repetir o mesmo mundo não acrescenta atribuições
  independentes. A unidade de análise é o bloco.
- **O lugar pertence à aresta, não ao tipo.** Só os tipos testemunha, suspeita
  e negócio citam um lugar no texto. Cada topologia mantém sua regra de
  lugares: um só lugar na centralizada (o do personagem 0), um por módulo mais
  o da ponte na modular, e três lugares diferentes na distribuída.
- **Só informação compartilhada e texto.** A representação não teve efeito
  detectável no Estudo 3, e o modo separado custa quase o dobro.
- **Posição das arestas.** `posicao` 0 a 6 em cada mundo. Nos mundos modulares,
  a ponte é a aresta de `posicao == 6`, que liga os módulos {0,1,2} e {3,4,5}.

## 3. Desfechos

Calculados por `analise/tese/estudo4.py`, com a detecção de linhas do próprio
`services/arcos.ts`, refeita dia a dia (`analise/tese/reanalisar.ts`).

- **Dia da linha única viva (primário).** Primeiro dia, a partir do 2, em que
  resta no máximo uma trama nascida que não se fundiu nem se fechou. Vale 13 se
  isso não ocorre até o dia 12.

  ```python
  def dia_viva(s):
      n = [t for t in s["linhagem"]["tramas"].values() if t["origem"] == "nascimento"]
      vivas = lambda d: sum(t["nasceuEm"] <= d
                            and (t["fundiuEm"] is None or t["fundiuEm"] > d)
                            and (t["fechouEm"] is None or t["fechouEm"] > d) for t in n)
      return next((d for d in range(2, s["dias"] + 1) if vivas(d) <= 1), s["dias"] + 1)
  ```

  Implementação conferida nos dados do Estudo 3: com informação compartilhada,
  reproduz as médias de referência (distribuída 6,08, centralizada 9,67,
  modular 11,0).
- **Dia de acoplamento de um par.** Primeiro dia com ligação causal entre
  eventos dos dois autores (`estudo2.acoplamento`). Vale 13 se os dois nunca se
  ligam.
- **Aresta nomeada.** Cada mundo tem 7 arestas, uma por tipo, com um par de
  personagens, uma posição e um tipo.
- **Fechamento C/N.** Fração de tramas nascidas que fecharam antes de se
  fundir, como no Estudo 3.
- **Distância no mundo.** Distância entre dois personagens no grafo das 7
  relações. Par sem relação direta: distância maior que 1.

## 4. Análises

### Primária

| id | hipótese | teste | direção |
|---|---|---|---|
| H4 | distribuída converge antes da centralizada **e** antes da modular | dois Wilcoxon pareados por bloco (`scipy.stats.wilcoxon(dif, alternative="less", method="approx")`), dif = distribuída − centralizada e dif = distribuída − modular, nos 42 blocos | unilateral |

- A hipótese só é apoiada se os **dois** testes tiverem p < 0,05.
- Como os dois são exigidos, não há correção: relata-se o **maior** p.
- Relata-se também a diferença média de cada par com IC de 95% por bootstrap de
  blocos (5.000 reamostragens).

### Secundárias (família própria, correção de Holm, α = 0,05)

| id | previsão | teste |
|---|---|---|
| S1 | nos mundos modulares, o par da ponte acopla depois dos pares nomeados dentro dos módulos | por sessão, dia da ponte menos a média dos dias das outras 6 arestas; Wilcoxon de um grupo, unilateral (maior que 0), 42 sessões |
| S2 | o tipo de relação muda o dia de acoplamento | dia de acoplamento das 7 arestas nomeadas, centrado na sessão; soma de quadrados entre os 7 tipos; 5.000 permutações dos tipos dentro da sessão; 126 sessões |
| S3 | entre pares sem relação direta, distância 3 acopla depois de distância 2 | por sessão, média do dia de acoplamento dos pares de distância 3 menos a dos de distância 2; Wilcoxon de um grupo, unilateral (maior que 0); só distribuída e modular, 84 sessões |
| S4 | a centralizada fecha uma fração maior de tramas do que a distribuída | Wilcoxon pareado por bloco, unilateral (centralizada maior que distribuída), 42 blocos |

Notas.
- A centralizada não tem pares de distância 3, e por isso fica fora de S3.
- Em S2, a permutação dos tipos dentro da sessão não preserva o balanceamento
  entre posição e tipo do delineamento. O teste é, por isso, conservador para
  um efeito do tipo.
- S1 e S3 não têm correção própria além de Holm sobre as quatro.

### Só descritivos (sem teste)

- O desfecho antigo (tramas fechadas contam como vivas), para comparar com o
  Estudo 3.
- Fração de sessões que convergem (dia ≤ 12), por topologia, e o dia médio
  entre as que convergem.
- Correlação (Spearman) entre a distância no mundo e o primeiro dia de
  acoplamento, por sessão: mediana por topologia.
- Tabela tipo × topologia do dia médio de acoplamento.

### Como ler o resultado

| primário | S1 | leitura |
|---|---|---|
| apoiado | apoiado | A topologia afeta a convergência, e a ponte atrasa por sua posição. |
| apoiado | não apoiado | A distribuída converge antes, mas sem evidência de que a ponte explique a diferença. |
| não apoiado | qualquer | O resultado do Estudo 3 não se confirmou. O IC diz se o efeito é pequeno ou só incerto. O S2 diz se o tipo de relação importa. |

Um p > 0,05 não é tratado como prova de ausência de efeito.

## 5. Tamanho da amostra

Calculado por `analise/tese/poder_estudo4.py` (resultado em
`experimentos/tese/estudo4/poder.json`), por reamostragem dos 12 blocos do
Estudo 3 com informação compartilhada (5.000 repetições de 42 blocos, os dois
Wilcoxon exigidos). "Fração do efeito" desloca as diferenças observadas de modo
que a média caia àquela fração, mantendo o ruído.

| fração do efeito observado no Estudo 3 | poder |
|---|---|
| 1 | 1,00 |
| 1/2 | 1,00 |
| 1/4 | 0,31 |
| 1/10 | 0,13 |

A estimativa é **otimista**: os 12 blocos de origem usavam uma única atribuição
de tipos por mundo, então a variância entre atribuições, que é justamente o que
o Estudo 4 introduz, não entra na conta. Nessas condições, 42 blocos dão poder
alto para um efeito de pelo menos metade do observado no Estudo 3. Se o efeito
real for bem menor, o resultado é inconclusivo, não um nulo.

## 6. Exclusões e falhas

- Uma sessão só entra se terminar os 12 dias.
- Uma sessão com mais de 20% das ações de agentes perdidas (`agentesSemAcao`) é
  refeita com a mesma semente, e isso é registrado em emenda, com o id da
  sessão e o motivo. Nada é descartado por resultado.
- Se a coleta parar antes do fim, analisam-se só os **blocos completos** (as
  três topologias do bloco).

## 7. Custo e execução

- O estimador do simulador dá cerca de 3.650 chamadas e US$ 50, mas subestima.
  No Estudo 3, as sessões com informação compartilhada (as únicas deste
  estudo) custaram em média US$ 1,12 cada (de 0,94 a 1,30; 29 sessões sem
  retomada pelo cache), o que dá cerca de US$ 141 para as 126 sessões (de 118 a
  164). A faixa de planejamento é de **US$ 130 a 165**.
- O orçamento da configuração é US$ 200. **A coleta para em US$ 180 de custo
  real**, somado do cache de chamadas (`.cache-llm/`), porque o orçamento do
  simulador zera a cada retomada.
- Também para a coleta se: mais de 3 sessões precisarem ser refeitas, mais de
  10% das chamadas tiverem falha de estrutura, ou o modelo efetivo não for
  `claude-sonnet-5`.
- Durante a coleta, olha-se só qualidade e custo. Nenhum desfecho é calculado e
  não se muda simulador, mundos, prompts nem análise.
- O limite de uso do CLI pode interromper a coleta. O mesmo comando retoma de
  onde parou, e o cache reaproveita as chamadas já pagas.
- A campanha copia para a pasta de saída o `pre-registro.md` da raiz do
  repositório, que é de outro estudo (a Cidade Viva). Esse arquivo da raiz não
  é alterado. Este pré-registro é copiado à mão para `saida/e4-principal/`.

```
npm run campanha -- --config campanhas/tese/e4-principal.json            # só estima
npm run campanha -- --config campanhas/tese/e4-principal.json --confirmar --saida saida
python analise/tese/estudo4.py saida/e4-principal
```

## 8. Teste do pipeline (antes da coleta)

Uma campanha de 126 sessões com o provedor simulado
(`campanhas/tese/e4-piloto-simulado.json`) rodou de ponta a ponta, sem falhas, e
a análise inteira foi executada sobre ela.

Como o simulado escolhe causas e lugares ao acaso, sem ler as premissas, as
análises que dependem do mundo devem dar nulas. Resultados:

| teste | p |
|---|---|
| primário (maior p dos dois) | 0,79 |
| S1 | 0,94 |
| S2 | 0,94 |
| S3 | 0,86 |
| S4 | 0,0498 (Holm: 0,20) |

S4 fica no limiar sem correção. O simulado não é um controle negativo puro para
o fechamento, que depende da mecânica de detecção (como P4 e P6a no Estudo 3).
Esses números não são resultado.

## 9. Limites que o estudo não resolve

Um só provedor de modelos, 6 personagens, 12 dias, dois cenários, premissas que
nomeiam os pares ligados, e vínculos causais declarados pelo próprio modelo,
cuja validação humana ainda está pendente.

## Emendas

(nenhuma)

Registro, sem mudança de desenho: em 2026-12-23, antes da primeira sessão paga,
Caio Azeredo confirmou o tamanho (126 sessões, 42 blocos, uma sessão por mundo)
e a regra do lugar (o lugar pertence à aresta, não ao tipo).
