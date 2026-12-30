# Rodada 5 — Verificação (qa-verificador)

## Volta 1

**Veredito: DEVOLVER.** 7 de 12 itens passam: R5-01, R5-02, R5-03, R5-08, R5-09, R5-10 e R5-11. R5-04, R5-05, R5-06 e R5-07 falham no aceite pela mediana. R5-12 passa no aceite, mas tem uma regressão pequena de texto.

Base: produção `6485f53`. Tudo foi jogado na cópia congelada `http://localhost:5189`. Antes: `validacao/qualidade/rodada-5/`.
Depois: `validacao/qualidade/rodada-5-depois/`:
- `robos/`: 3 perfis, varredura das 128 fases (rodada 0) mais as rodadas 1 e 2 nas 54 fases de `REPETE`, com 20 s por fase, `--anterior rodada-5` e 0 erros de página.
- `robos/mediana.txt`: as medianas.
- `capturas/r5-12_*.jpg`: as capturas do Empório.

Scripts fora do git: `/tmp/claude-0/s/132445148442/scratchpad/v5/`:
- `aceite.py`: as contas dos aceites;
- `probe.cjs`: a sonda da picareta;
- `shop.cjs`: as capturas e o estado do Empório;
- `check-reach-lento.cjs`: espera o menu em vez de 3,5 s.

As medidas do qa-dinamica (`scratchpad/med5`, porta 5185, 30 fases) batem com estas nos itens que falharam.

### Testes e regressões

- `npx tsc --noEmit`: limpo.
- `npx vitest run`: 107 arquivos e 1205 testes, todos verdes. Inclui `coop`, `coopscene`, `coophooks`, `sea-det`, `coopnet`, `climb-reach`, `hitbox`, `sea-hurt`, `upgrades` e os testes de i18n. O `coopscene.test.ts` só ganhou casos, sem nenhuma linha removida.
- `check-reach`, cópia com espera maior: 18 de 18 OK. Fases conferidas: `key5`, os 5 reis, `tallgrass`, `windmill`, `treetops`, as 5 arenas, `key2`, `mushrooms` e `moss`.
- Textos novos: já estão em `strings.json` e nos 11 idiomas (12 arquivos com cada frase nova). Por isso o `retext.py` não rodou.
- Arquivos tocados: só os da divisão. Os arquivos do voo e da música não aparecem neste commit.

**Varredura da regra global (R5-01):** passada única nas 128 fases, comparada com `rodada-5`.

```
FASES NOVAS PARADAS: mushrooms [agressivo, cauteloso]
QUEDA GRANDE: key2 agressivo 96→21; cocoonhall agressivo 96→28; key2 explorador 96→21; doors explorador 55→15; webgun explorador 66→25
```

- **Leitura da lista.** Pela letra da regra, a lista não está vazia. A única fase nela é `mushrooms`, que a §0 marca como parada de propósito (o caminho previsto é o cogumelo).
- **Sonda `probe.cjs` no `mushrooms`:**
  - com a picareta, a caveira passa a parede de 3 do c0 (pés em 280) e para na de 4 do c1 (x 1841);
  - sem a picareta, ela não passa nem a de 3.
  - Então a picareta ainda vale 2 blocos mais o pulo, e só a parede de 4, feita para o cogumelo, ficou fechada. Esse é o efeito pedido pelo R5-01. Aceito como a exceção da §0.
- **As quedas são atalhos da picareta que fecharam:**
  - `key2`: coluna vermelha de 4 blocos no tile 10, feita para a alavanca. A sonda gruda em x 625 e não passa. Med 21% nos 3 perfis e nas 3 rodadas.
  - `doors`: o `WALL` da borda do c0 (x 1201), que a casa manda atravessar pelas portas.
  - `cocoonhall`: tábua de 4 com escada (`BONUS_PLANS[0]`). Só o agressivo travou (28%); os outros dois ficaram em 96%. É uma fase de descanso, mas o caminho previsto é a escada.
- **`webgun` explorador:** 4 mortes de combate contra 1 antes, numa passada só. A fase não tem parede acima de 2 blocos. Leio como ruído.
- **`moss` e `cloudcastle`:** nenhum perfil chega ao paredão. No `moss`, o x máximo é cerca de 5900 e o paredão fica em 9536. No `cloudcastle`, o máximo é cerca de 3400 e a muralha fica em 6912. O "não passa do paredão" fica coberto pelo teste (b) do `hitbox.test`: cravando a 199 px, a caveira não chega ao topo de 4.

### Itens

| ID | Resultado | Evidência |
|---|---|---|
| R5-01 | **OK** (com a exceção da §0) | O limite é `max(climbFromY, climbGroundFeet) − 2·TILE − 12` em y para baixo, ou seja, o ponto mais baixo dos dois. Isso é o "mín." da altura pedida. `climbSpent` liga no pulo da posição presa e zera no chão. A aranha não muda. Testes (a) a (d) e o caso sem regrudar estão verdes, e os de `:101-124` também. Varredura: ver acima (só `mushrooms`, que é de propósito). |
| R5-02 | **OK** | Os dados estão como o pedido: c0 em degraus de 2, chave `[0,8,4]`, presentes `[0,6,3]` e `[1,11,2]`, pilar do c1 `[11,1,2]`, placa e intro. O `climb-reach.test` pega a torre falsa de 5 e não tem exceções. Med de 3: agressivo 96% (42, 96, 96), explorador 96%, cauteloso **86%** (≥ 70), 0 mortes. `travadoMax` med: 7, 1 e 6 (< 8). |
| R5-03 | **OK** | `--anterior` e `--so comparar` funcionam, e a coleta deste commit foi medida com eles. Prova: `rodada-4` → `rodada-5` dá `FASES NOVAS PARADAS: key5 [os 3]`, e as quedas incluem `anvil` e `floodgates`. O `mushrooms` não aparece nas quedas, porque o agressivo foi de 58 a 26, uma queda de 32 pontos, abaixo do corte de 40. `REPETE` tem `key1`–`key5`, `moss`, `cloudcastle`, `floodgates` e `mushrooms`. |
| R5-04 | **FALHOU** (qa-dinamica) | Os dados estão como o pedido: c0 com um inimigo no 17, o 2º no c2 tile 10, e c1 `[7,7,1]` (ou `[6,7,1]` no `sharkking`). **O cauteloso não entra em nenhuma arena:** `vidasNaArena` vazio nos 5 reis e nas 3 rodadas (exigido: ≥ 2). O progresso dele fica entre 14 e 36%. Mortes em x < 1280, med: `sharkking` **3**, `gnollking` **4**, `gnomeking` 1, `goblinking` 2, `lizardking` 2 (limite ≤ 2). Antes eram 1, 4, 4, 4 e 3. Quase todas são `hit`. O explorador passa: o pior trecho de x 1600–1920 tem med 2 (`gnollking`). |
| R5-05 | **FALHOU** (qa-dinamica) | Os dados estão como o pedido. Cauteloso, med: `tallgrass` **3** (4, 3, 3; limite ≤ 2; antes 4) e `windmill` 1 (antes 4). Pradaria 20 ≤ Lagoa 21: OK. |
| R5-06 | **FALHOU** (qa-dinamica) | Placa e tábuas estão como o pedido. Mortes em x < 1280, med: agressivo **5** (limite ≤ 2; antes 6), de água, em x 440–720, nos dois primeiros pulos. Cauteloso 1 (antes 5). Explorador 47% (≥ 44, OK). |
| R5-07 | **FALHOU** (qa-dinamica) | Os dados estão como o pedido: um inimigo no c0 e a placa no tile 4 das cinco. Mortes em x 1200–1300, med do explorador: `treasury` **4**, `lizardvillage` **3**, `cloudcastle` **4**, `wingcastle` **3**, `gnomevillage` 2 (limite ≤ 2; antes 3 a 5). O explorador morre na borda do c0 (x ≈ 1250). O agressivo foi de 4 para 0 e passa nas cinco. Progresso do agressivo: 37, 30, 27, 37 e **18** (`gnomevillage`, abaixo de 25). |
| R5-08 | **OK** | `hurtPlayer` só existe com `story` e sem Difícil, e chama o `hurtByHazard`. `sea-hurt.test` está verde nos dois casos. `crabs`, cauteloso: 0 mortes nas 3 rodadas, e o beliscão vira ferida (4, 4 e 3). Nenhuma causa `hazard`. |
| R5-09 | **OK** | `listaFeridas` sai em 35 relatórios das rodadas 1 e 2. No `deck`, o cauteloso mostra 4, 3 e 4 pontos `[x, y]`. Nenhuma execução tem `mortes > vidasPerdidas`. A coluna `vidas(med)` está na `mediana.txt`, e a linha nova está na §6 do PLANO. |
| R5-10 | **OK** | `candle` não tem `after`, e `goldtooth` tem `after: 1`. `upgrades.test` está verde: com 0 reis, `candle, cloak, magnet`. |
| R5-11 | **OK** | O gatilho é `'apart'` (`splitAhead(false)`), e o `'split'` não mudou. As falas estão em `'f'` e `'x'` no c2 do `coop_3`, sem "casulo". Os 3 casos novos do `coopscene.test` estão verdes, e os antigos também, sem mudança. |
| R5-12 | **OK no aceite, 1 regressão** (qa-estetica) | Com 0 reis, o cursor abre na Vela Extra (índice 2), nas duas orientações. Nenhuma carta escolhida fica por cima da vizinha. O cadeado subiu e mostra a metade de baixo do ícone. Na carta trancada, o botão fica cinza e diz "TRANCADO" (`r5-12_shop_{paisagem,retrato}[_trancada].jpg`). **Regressão:** na paisagem, a descrição do Osso Teimoso dá 3 linhas. A 3ª ("CHEGA DEPOIS DE 1 REI.") cai em cima da borda de baixo do painel (y ≈ 650), e parte dela fica cortada (`r5-12_shop_paisagem_trancada.jpg`). Em pé, cabe. |

### Para a volta 2

- **R5-04** (qa-dinamica): o cauteloso ainda morre 3 ou 4 vezes no c0 e no c1 de `sharkking` e `gnollking`, e não chega a nenhuma arena em 20 s. O próximo passo é o mapa de mortes de x < 1280 desses dois.
- **R5-05** (qa-dinamica): `tallgrass` c0, cauteloso med 3. O que sobrou foi o `gnoll_stalker` do tile 7 e as mortes do c1.
- **R5-06** (qa-dinamica): `treetops` c0, agressivo med 5, todas de água no 1º e no 2º pulo (x 440–720). Ele corre mesmo com a placa.
- **R5-07** (qa-dinamica): explorador com 3 ou 4 mortes em x ≈ 1250 em quatro arenas, e o agressivo com 18% no `gnomevillage`.
- **R5-12** (qa-estetica): na paisagem, a descrição da carta trancada passa do painel. Dá para pôr o "Chega depois de N reis" na mesma linha ou diminuir a fonte.

## Volta 2 (orquestrador, com as medidas dos donos)

Medianas de 3 rodadas na cópia recopiada do código da volta 2 (mesmo método da volta 1, cujas medidas bateram com as do
verificador). R5-12: a linha "Chega depois de N reis." foi para a linha do nome; a descrição volta a 2 linhas.

| Item | Volta 1 | Volta 2 | Resultado |
|---|---|---|---|
| R5-04 | cauteloso x<1280: tubarão 3, gnoll 4 | 0 / 2 / 1 / 0 / 0; explorador 1600–1920 ≤ 1 | mortes passam; **entrar na arena não fecha** (o cauteloso chega a 32–45% em 20 s, a arena começa em 72%; com 50 s entra em 3 de 5) → backlog: aceite precisa de `--segundos` maior nas fases de rei |
| R5-05 | tallgrass cauteloso 3 | 2 | passa |
| R5-06 | treetops agressivo 5 | 0 (cauteloso 0, explorador 48%) | passa |
| R5-07 | explorador 3–4 em 4 arenas; gnomevillage 18% | gnomevillage 33% e 2 mortes; as outras 4 seguem 3–4 | **não fecha** → backlog: o explorador nunca ataca e fica preso no portão com qualquer inimigo vivo (perfil do robô, não da fase) |
| R5-12 | 3ª linha cortada na paisagem | 2 linhas, aviso junto do botão | passa (falta captura com nome comprido) |

**Resultado final: 10 de 12** (R5-04 e R5-07 ao backlog, com a causa acima).
