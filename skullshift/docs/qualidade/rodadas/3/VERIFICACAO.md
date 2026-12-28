# Rodada 3 — Verificação (qa-verificador)

Jogo: commit `d990d9c`, servidor congelado em `http://localhost:5178`. Antes: `validacao/qualidade/rodada-3/` (7212a3c),
`validacao/coop/v1/` e `validacao/arte/rodada-2-depois/coop/`. Depois: `validacao/qualidade/rodada-3-depois/`.

## Base

- `npx tsc --noEmit`: sem erros. `npx vitest run`: **88 arquivos, 917 testes, todos verdes**. Entre eles estão `coopnet`, `sea-det`,
  `coop`, `coopscene`, `coopbalance`, `coophooks`, `buttons`, `controls`, `lore-ordem`, `locales` e `dinamica-r3`.
- `check-reach` no `reef`: ok 1, falhas 0. Rodei uma cópia do script no scratchpad, só com espera maior pelo menu (o original
  lê a cena antes de ela existir neste contêiner).
- Arquivos: as mudanças do jogo ficam dentro da divisão do §2. `coopsave.ts`, `scripts/coop/*` e `scripts/multiplayer/*` são da
  outra equipe, como o §0 já dizia. Nenhuma mudança em `src/net/*`.
- Robôs (20 s por fase, 3 perfis, 128 fases solo): `rodada-3-depois/robos/resumo.txt`. Nenhum erro de página. A lista
  "pouco progresso e parado" está vazia (antes: 16 fases, entre elas `coop_1` e `coop_3`), e a linha `coop: medido por
  scripts/coop` está no resumo. Repetições em `rodada-3-depois/robos-repeticao/`.

## Itens

| ID | Veredito | Evidência |
|---|---|---|
| R3-01 | **APROVADO** | Capturas `coop/r3-01-toque-deitado-touch+touch.png` e `-em-pe-touch+touch.png`, mais as variantes `touch+kb-right`. Botões lidos do `TouchPad` em jogo: PASSA deitado em (494,584,r32) e espelhado em 786. Nenhum par de botões fica a menos de r1+r2+6, e todo topo deitado fica em y ≥ 528. Em pé, PASSA em (486,2081,r64), sem sobreposição. O selo "PASSA: R" / "PASSA: ," aparece sob os retratos e some para o toque. Testes de `buttons`/`controls` verdes: layout de história e versus igual, 1 quadro de `reserve`, `actionKey` com a troca de botões. |
| R3-02 | **APROVADO** | `coopscene.ts:590-616` (`formSources`) e `hash()` com `srcIdle`/`srcArmed` (`:666`). O prazo dos itens soltos pelo diretor conta passos (`GameScene.ts:960-968`, `:3171-3173`). Os 4 testes do critério (a)–(d) passam, e `coopnet`/`sea-det` também. |
| R3-03 | **APROVADO** | `coop.ts:700-704` (`lastEdge`, `PARRY_GAP 18`), cópia `:340` e `coopValues :376`. Os 4 testes do critério passam, `coopbalance` verde e `PARRY` sem mudança. |
| R3-04 | **APROVADO** | Build de produção (`vite build` no scratchpad, servido à parte e já parado). A tela da dupla só oferece `kb-left`/`kb-right` (sem toque nem controle conectados) e não mostra "Computador (CPU)". Uma dupla salva `['kb-left','cpu']` volta para `kb-left+kb-right`. No DEV (5178) a CPU continua na lista. Capturas `coop/r3-04-prod-dupla*.png` e `coop/r3-04-dev-dupla*.png`. |
| R3-05 | **APROVADO** | Trilha por fase (`coopLevels.ts:577`, `GameScene.ts:534`), `bossMusic`, `bossFighting` do troll (`GameScene.ts:4363`). `COOP_SFX` com `catch/drop/deny/guard/slam/wall/rock/defeated`, e o teste de `coophooks` cobre todas as chaves. Uma vinheta só (`coopWin` sem `jingle`), `lose` e `death 0.7`. A placa ficou "PASSE joga a forma: tecla / sob o retrato ou PASSA.": 3 linhas, com o toque incluído e EN no `i18n-qa-mecanica.json`. É diferente do texto pedido, mas melhor; aceito. Dependência com o R3-01: os dois entraram. |
| R3-06 | **DEVOLVER** | Quase tudo certo. Espera: 1 balão no máximo em `coop_2` c1 e c2, sem a faixa grande e com a contagem 3·2·1 pequena (`coop/r3-06-coop2-c1-espera-*.png` e `-c2-*`). Arena com uma vida perdida: sem "Vidas da dupla" (`coop/r3-06-arena-vida-perdida-*.png`). Fala do troll com etiqueta e sem "Troll:". O "!" não toca a etiqueta. **Falha:** a fala do troll e a legenda com chefe ficam em `y = worldView.y + 130` (`GameScene.ts:1000`). O balão medido vai de y = 118 a 212 e de x = 956 a 1246. A barra do troll vai até y 148 e x 974–995, então a etiqueta "TROLL DO VAU" encosta na ponta direita da barra (`coop/r3-06-arena-fala-troll-2.png`). O critério pede nenhum balão com y < 175 com a barra na tela. Correção: descer a âncora para ≈ +190, de modo que o topo da etiqueta fique em y ≥ 175. |
| R3-07 | **DEVOLVER** | Com o chefe, o título fica fora das marcas I/II/III (`coletor/fases/capturas/finale/c0_entrada.jpg`). Fora de luta, o `shore/c0` continua igual. O contraste fica ≥ 4,5:1 (teste), o aviso do balão tem anel e seta na borda (teste), e o texto em creme com escudinhos aparece nas capturas. **Regressão:** com a faixa descida (`UIScene.ts:246-247`, `titleDy 120` / `subDy 82`), o título "REI TUBARÃO-ARPÃO LUTA AO SEU LADO!" cobre a etiqueta "OSSIAN" do balão de fala do `finale` c0. A faixa da frase também passa por cima da borda direita do balão: é texto sobre texto, e antes não havia. Correção sugerida: deitado com chefe, o título no vão entre a barra (fim em ~148) e o balão (topo em ~262), por exemplo `titleDy ≈ 190` e `subDy ≈ 150`, ou o título em 1 linha menor. Depois, conferir de novo `finale/c0`. |
| R3-08 | **APROVADO** | `coop_3` c3: `coop_vision` aparece com alpha 0,85 (depth 1,5, 48×52) enquanto a legenda "Longe, do outro lado da ilha: uma nuvem roxa baixa…" está aberta. Depois some em ~600 ms (`coop/r3-08-coop3-c3-visao.png` e o zoom `-zoom.png`: Hex encapuzada sobre a nuvem roxa, com a caveira embaixo). A legenda está em PT e nos 12 arquivos de idioma. |
| R3-09 | **DEVOLVER** (a medida não fecha) | A mudança entrou como pedida (`level.ts:1391`: fica só o `[0,11,0]`), o teste `dinamica-r3` passa e o `check-reach` também. Os robôs não fecham. Cauteloso no `reef`: 6, 4, 4 e 5 mortes (pede ≤ 3). Explorador: 4, 3, 4 e 5 (pede ≤ 3). A Maré do explorador ficou em 23 (pede ≤ 21). As mortes seguem concentradas em x 640–960, o pouso do c0: água da maré e o coral que ficou. Dono: qa-dinamica, mas a decisão é do coordenador, porque o §1 proíbe mexer na maré (`level.ts:1380`, `high 70`) e tirar um coral não bastou. |
| R3-10 | **APROVADO** (ressalva) | `lore.ts:1357-1358` e `:1363` com o texto exato, e `lore-ordem.test.ts` proíbe "Cadê o Portão". O EN está em `en.json`. Nos outros idiomas a chave entrou com o texto EN, e no `pt-PT` não entrou, porque vale o original. Ressalva: em pé, "O portão só dava aqui…" quebra em **3** linhas na caixa da história (deitado, 2). A caixa comporta 3, e a fala `:1361`, que já existia, também tem 3. Fica no backlog do P4. |
| R3-11 | **DEVOLVER** (parcial) | Passa: o voo tem progresso > 0 nos 3 perfis (`plane` 46/45/46%, `flight`, `skyroute`, `stormflight` e `duskflight` 38–47%). O agressivo não teve nenhuma morte em x < 1280 no `forgegate` (mortes em 1920–3200). Não há `coop_*` na varredura nem em "parado", o progresso fica limitado a 100% e o `TELAS` capturou `menu_modos`, `coop_dupla`, `coop_mapa` e `pausa` nas 2 resoluções (`coletor/capturas/telas/`). **Falha:** o cauteloso nas Teias. `cave` 22% e `cocoons` 24% passam. `nest` ficou em 5, 23 e 13%, `queen` em 8, 23 e 11% e `princes` em 12, 27 e 28%, e o critério pede ≥ 20% em todas. Agora o cauteloso anda, mas morre "por golpe" de 2 a 4 vezes por fase (`bot.cjs:74-91`: depois de 6 turnos defendendo, ele dá um passo para dentro do inimigo). Dono: qa-dinamica. |
| R3-12 | **APROVADO** | `MECANICAS.md:203-206` e `:485` dizem a regra (um golpe derruba; invencibilidade só ao renascer, reanimar e passar a forma). |

## Regressões e observações

- Tirando o R3-07 (`finale/c0`), não achei texto sobre texto nas telas novas (`menu_modos`, `coop_dupla`, `coop_mapa`, `pausa`) nem
  nas capturas do coop.
- Fora do critério, com custo baixo, para o backlog:
  1. Em `coop_2` c2, a faixa "Vidas da dupla: N" (fora da arena) e o "Esperando Bolota… N" do HUD saem na mesma altura (y ≈ 96)
     e se sobrepõem (`coop/r3-06-coop2-c2-espera-2.png`). Os dois já existiam; o caso só aparece quando alguém morre durante a espera.
  2. O anel do balão no canto de cima à direita cobre a borda de um balão de fala aberto (`coop/r3-06-coop2-c1-espera-0.png`).
- Robôs: no total, o explorador foi de 195 para 236 mortes e o agressivo de 299 para 237. O perfil explorador não lê o estado e,
  nos dados das fases, só o `reef` mudou. Por isso leio a alta como variação de corrida (uma amostra por fase), não como regressão.
  Na rodada 4, convém rodar 2 vezes as fases de aceite.
- O 404 de recurso no console já aparecia antes (`rodada-3/erros.txt`).

## Veredito

**DEVOLVER**: R3-06 (qa-mecanica), R3-07 (qa-estetica), R3-09 (qa-dinamica e coordenador) e R3-11 (qa-dinamica).
Aprovados: R3-01, R3-02, R3-03, R3-04, R3-05, R3-08, R3-10 (com ressalva) e R3-12.

## Volta 2 (servidor congelado em `http://localhost:5180`)

Mudanças conferidas: `GameScene.ts:1000` (âncora +200), `coopscene.ts` `lifeLost` (popText durante a espera), `UIScene.ts:241-294`
(faixa com chefe), `level.ts` `reef` (c0 todo no h1, coral `[0,11,1]`, tubarão no tile 19) e `bot.cjs` (cauteloso).
- `tsc` sem erros. `vitest`: 88 arquivos e **919 testes verdes**. Na 1ª passada, 2 testes de `src/net/match.test.ts` falharam por
  tempo (32 s), com os robôs rodando ao mesmo tempo. Sozinho o arquivo passou (41/41), e a suíte inteira também, depois.
- `check-reach` no `reef`: ok 1, falhas 0.
- Evidências em `validacao/qualidade/rodada-3-volta2/`: `coop/`, `coletor/fases/` e `robos/`.

| ID | Veredito | Evidência |
|---|---|---|
| R3-06 | **APROVADO** | Fala do troll: topo do balão em y = 188–193, abaixo da barra (fim em y 148). Nas 44 amostras da arena com uma vida perdida, nenhum balão nem faixa ficou com y < 175 (`coop/r3-06-arena-*.png`). Em `coop_2` c2 a vida caiu durante a espera da câmera: saiu o popText "Vidas da dupla: 6", sem faixa e sem bater no "Esperando Bolota…" (`coop/r3-06-coop2-c2-espera-3.png`). O c1 segue com 1 balão no máximo. Observação S3: o popText sobe pela altura da etiqueta P1 e passa por baixo dela no fim da subida. Isso é comum a todo popText (contagem, "NÃO"). Fica no backlog. |
| R3-07 | **APROVADO** | `finale/c0`: título em 40 px de y ≈ 155 a 198 (marcas I/II/III até ~142) e frase em uma linha de 212 a 252. O balão de Ossian (topo em ~258) fica livre, com a etiqueta "OSSIAN" visível (`coletor/fases/capturas/finale/c0_entrada.jpg`). `shore/c0` igual ao de antes. |
| R3-09 | **APROVADO** (backlog no c1) | Cauteloso no `reef`: 1, 3 e 3 mortes (≤ 3). Explorador no c0 (x < 1280): 0, 0 e 1 morte nas 3 corridas (antes: até 5 em x 640–960). No total o explorador teve 2, 3 e 4 mortes; as do c1 (x 1600–2240) ficam no backlog, como o orquestrador combinou. Agressivo, só referência: 4, 5 e 5, quase todas no c1 (1600–1920). |
| R3-11 | **DEVOLVER** (cave) | Cauteloso, 3 corridas (5 em `cave` e `princes`). `nest`: 44, 44 e 44%. `queen`: 44, 41 e 35%. `cocoons`: 24, 28 e 28%. `princes`: 60, 15, 30, 59 e 31%. **`cave`: 3, 21, 23, 23 e 4%**. Em 2 de 5 corridas o robô morre cedo no c0 (x 320–640, 1 a 2 mortes) e fica parado. Em `princes`, 1 de 5 ficou abaixo de 20% (3 mortes em 320–640). O critério pede ≥ 20% nas 3 corridas, e o `cave` falha. Dono: qa-dinamica (`bot.cjs`, cauteloso: falta tratar o que mata no começo da `cave` e do `princes`). Os outros pontos do R3-11 já estavam aprovados na volta 1. |

### Veredito da volta 2

**DEVOLVER** só o R3-11 (qa-dinamica: o cauteloso no `cave`, 2 de 5 corridas abaixo de 20%). Aprovados na volta 2: R3-06, R3-07 e R3-09.
Com isso, a rodada 3 fica com 11 de 12 itens aprovados.
