# Rodada 2 — qa-progressao (ouro, XP, Empório, recompensas, desbloqueios)

Lentes: **Recompensa** (Schell), **PENS — autonomia** (Ryan, Rigby, Przybylski), apoio de **Interesting choices** (Meier).
Fontes: `validacao/qualidade/rodada-2/` (dados.json, capturas/telas/) e `src/`. O jogo não foi rodado.

**Situação:** a rodada 1 não mexeu na economia (R1-01…R1-12 são pulo, avisos, HUD, voo, som e texto). PR-01…PR-11 seguem
abertos no código atual. Aqui eles voltam **com números fechados e o desenho da mudança**, para o melhorador aplicar direto.
Há 2 achados novos (PR2-03, PR2-09). Contas feitas a partir do `dados.json` da rodada 2 e das fórmulas do código
(simulação em Python, mesma usada na rodada 1; os totais batem com ela).

Ouro de hoje (todos os inimigos mortos, sem repetir fase, dungeon com o bônus de vitória + ~2 eventos de ouro):

| Ponto | Ouro acumulado | Empório (305) |
|---|---|---|
| Prólogo (10 sonhos) | 127 | — |
| Prólogo + 10 provas | **1320** | comprado 4× antes da 1ª fase da Maré |
| Fim da Maré (sem provas) | 342 | comprado |
| Fim da Pradaria | 585 | — |
| Fim da campanha | ≈ 3040 (+ 1193 das provas, + 126 das áreas bônus) | — |

---

### PR2-01 — Ordem livre dos mundos 3–8: nível sugerido por posição do jogador, com o tier "carimbado" na 1ª entrada (era PR-01)
- Lente: PENS (autonomia) / Fluxo   Camada MDA: dinâmica
- Gravidade: S2   Alcance: Lagoa, Teias, Forja, Bosque, Minas, Céu (60 fases, 6 dungeons, 6 reis)   Custo estimado: P
- Evidência: sem mudança desde a R1. `src/game/areas.ts:241-250` — `areaTier` = índice fixo em `AREAS`,
  `recommendedLevel = 1 + tier*2`; `dados.json → areas`: as 6 áreas têm `"unlock": "after-pradaria"`. O tier entra no XP
  das fases (`src/scenes/GameScene.ts:4148`), no mapa da dungeon (`src/game/dungeon.ts:200-202`, colunas), na armadura e
  nos dados (`dungeon.ts:281-298`), no ouro dos eventos (`DungeonScene.ts:53`) e na sugestão da Vila (`VillageScene.ts:824`).
  Simulação (XP de fases + dungeon, nível ao **entrar** na dungeon; gap = sugerido − jogador):

  | Ordem | 3º mundo | 4º | 5º | 6º | 7º | 8º |
  |---|---|---|---|---|---|---|
  | Lista (hoje) | Lagoa −2 | Teias −2 | Forja −2 | Bosque −1 | Minas −1 | Céu −1 |
  | Céu primeiro (hoje) | **Céu +7** | Minas +2 | Bosque −2 | Forja −5 | Teias −9 | **Lagoa −12** |
  | Céu primeiro (proposta) | Céu −2 | Minas −2 | Bosque −2 | Forja −1 | Teias −1 | Lagoa −1 |

  Gap +7 = 3 camadas de armadura, 2 corações por golpe (`dungeon.ts:422`, `gap >= 6`) e dado com 37%; gap −12 = salas a
  50% de XP (`dungeon.ts:310`) e o jogador ganha `power` 2 (`dungeon.ts:303`): tédio.
- Por quê: GDD §7 "Mundos 3–7 em qualquer ordem: cada um sozinho é justo". O mapa oferece escolha, mas só a ordem da lista
  é justa: autonomia de fachada. (Nota: o GDD fala "3–7"; o código tem seis áreas livres, 3–8 — o Céu também.)
- Proposta (desenho fechado):
  1. Save ganha `tiers: Record<string, number>` (vazio por padrão).
  2. `areaTier(a)`: se `a.unlock !== 'after-pradaria'` ou modo livre → índice (como hoje). Senão, `tiers[a.id]` se existir;
     se não existir, devolve o **próximo** tier livre = `2 + Object.keys(tiers).length` (só para mostrar no mapa).
  3. `claimTier(a)` grava esse valor na 1ª vez que o jogador **entra** numa fase ou na dungeon da área
     (`GameScene` ao iniciar fase de história e `startRun`). Depois disso o tier da área não muda mais (o XP de uma área não
     oscila no meio dela; duas áreas começadas em paralelo recebem tiers diferentes, na ordem de entrada).
  4. Migração: save antigo com alguma fase da área concluída e sem `tiers[a.id]` recebe o índice atual (nada muda para quem já jogou).
  5. Teste (`progress.test.ts`): Céu como 3ª área → `recommendedLevel = 5`; Lagoa como 8ª → 15; Reino continua 17.
  A fórmula (`1 + tier*2`, XP, `roomXp`) **não muda**: só qual tier cada área recebe.   Dono sugerido: dinamica

### PR2-02 — Empório em 5 ondas presas aos selos (lista, preços e efeitos fechados) (era PR-02 + PR-10)
- Lente: Recompensa / Descoberta   Camada MDA: dinâmica
- Gravidade: S2   Alcance: Empório, mundos 2–9, Novo Jogo+   Custo estimado: M
- Evidência: `src/game/upgrades.ts:24-81` — 7 itens, 305 no total (`dados.json → empório` igual). A tabela do topo: o ouro
  de prólogo + provas compra tudo antes da Maré; depois disso o único ralo é o Ferreiro (`dungeon.ts:165-172`, 3150, só
  vale nas dungeons). `capturas/telas/shop_paisagem.jpg`: 7 cartas, todas à venda, nenhuma "em breve".
  `src/game/achievements.ts:46` "Bolso Pesado" (guardar 100) ainda premia não comprar.
- Por quê: o meta-laço "ouro → Empório" (GDD §4) acaba no começo; as moedas voando até o contador continuam por 8 mundos sem
  significar nada nas fases.
- Proposta: campo `after?: number` (selos quebrados, `sealsBroken()` de `areas.ts:253`) em `Upgrade`; a carta trancada mostra
  cadeado + "Chega depois de N reis" (`ShopScene.select`). Ondas:

  | Onda | Abre com | Itens (preço) | Onde liga no código |
  |---|---|---|---|
  | 1 | início | Ímã 25 · Manto 30 · Vela Extra 40 · Dente de Ouro 45 | como hoje |
  | 2 | 1 rei | Osso Teimoso 60 · Reflexo de Osso **55** (ver PR2-06) · Espada Rebatedora 70 | como hoje |
  | 3 | 3 reis | **Mapa da Ovelha** 120 — mostra no mapa presentes/segredos que faltam em cada fase · **Bolso Fundo** 150 — a caixa de reserva guarda 2 itens | `MapScene.ts:668-672` já conta presentes; `getReserve/setReserve` |
  | 4 | 5 reis | **Vela Extra II** 180 — +1 vida (soma com a Vela) · **Casca de Osso** 220 — 1º golpe de cada fase de rei não tira vida | `progress.ts:421` (`deathLimit`); `protect()` no início da fase com `def.boss` |
  | 5 | 7 reis | **Paleta Ossian Dourado** 200 · **Chapéu da Ovelha** 250 (só estética) | tint do `skull` |

  Total novo 1120; Empório completo 1445. Com as mudanças de PR2-04/PR2-07 o jogador junta ≈ 4390 na campanha
  (3448 das fases e dungeons + 543 das provas + 396 das áreas bônus); Empório 1445 + Ferreiro 3150 = 4595 → o ouro **sempre
  tem destino** e ainda falta um pouco no fim (o Novo Jogo+ com ×1,5 fecha a conta). Trocar "Bolso Pesado" por
  **"Freguês da Ovelha — compre 3 aprimoramentos"** (`ownedUpgrades().length >= 3`).   Dono sugerido: mecanica

### PR2-03 — Os dois últimos reis (Diabrete Gigante e Rei das Asas) pagam como fase comum: 5 de ouro e XP ×1 (novo)
- Lente: Recompensa   Camada MDA: mecânica
- Gravidade: S3   Alcance: `plane` (rei do Céu) e `flight` (rei do Reino), o clímax da campanha   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:4148` `xp = (20 + 8*tier) * (def.boss ? 3 : 1)` e `:4173` `addCoins(def.boss ? 15 : 5)`.
  `src/game/level.ts:943-955` (`plane`) e `:736-747` (`flight`) são `shmup: true, shmupBoss: …` **sem** `boss`.
  `dados.json → fases`: `plane` e `flight` não têm `boss` nos mecanismos, ao contrário de `sharkking`, `gnollking`,
  `lizardking`, `queen`, `volcano`, `gnomeking`, `goblinking`. Conta: Rei das Asas dá 84 XP e 5 de ouro; o Rei Tubarão (1º rei)
  dá 60 XP e 15 de ouro — o último rei paga 1/3 do ouro do primeiro, e o XP é 1/3 do devido (252).
- Por quê: a maior vitória do jogo tem a menor recompensa de rei. Lente da Recompensa: o tamanho da recompensa deve
  acompanhar o tamanho do feito.
- Proposta: um helper `isKingLevel(def) = !!def.boss || !!def.shmupBoss` usado nas duas linhas (4148 e 4173). Efeito:
  +168 XP e +10 de ouro em cada um. Teste: `plane` e `flight` pagam 15 e XP ×3.   Dono sugerido: mecanica

### PR2-04 — Provas pagam 1000 antes da Maré: baixar para 20 + 15 de medalha (era PR-03)
- Lente: Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Pedra das Provas (10 provas), ritmo das primeiras compras   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:4154-4160` — 1ª vitória 60, medalha +40 (sem mudança). As provas (`t_*` em `dados.json`)
  têm ainda 11–19 inimigos cada = +143 de abate, mais 5 de conclusão. Prólogo + provas = **1320** (tabela do topo), 4,3× o
  Empório de hoje, tudo antes da 1ª fase de verdade.
- Por quê: com o estoque em ondas (PR2-02) o excesso não compra mais tudo, mas ainda esvazia o Ferreiro e a escolha "o que
  comprar primeiro". Uma recompensa grande cedo desvaloriza as seguintes.
- Proposta: `addCoins(20)` na 1ª vez e `addCoins(15)` na medalha → 350 nas 10 (543 com abates). Texto da Pedra
  (`VillageScene.ts`, onde fala do prêmio) com os valores novos.   Dono sugerido: dinamica

### PR2-05 — Nível: teto 20, banner honesto e 3 marcos que valem nas fases (era PR-04)
- Lente: Recompensa / PENS (competência)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases (o banner aparece nelas), Vila, dungeons   Custo estimado: P
- Evidência: `src/game/progress.ts:427` `MAX_LEVEL = 30`, curva `30·L·(L−1)`; simulação: a campanha termina com ≈ 10 400–10 700 XP
  = **nível 19** (nível 20 = 11 400; nível 30 = 26 100). `dados.json → xp` lista só até 20. `src/ui/levelup.ts:19` diz sempre
  "Mais corações e mais força nas dungeons", mas `heartsFor` (`dungeon.ts:186`) só dá +1 coração **a cada 3 níveis** e a força
  (`playerPower`, `dungeon.ts:301-304`) depende do gap, não do nível. Fora da dungeon o nível só aumenta inimigos da arena
  (`villagegames.ts:62`).
- Por quê: festa (jingle + estrela) que promete algo que, em 2 de cada 3 níveis, não acontece.
- Proposta:
  1. `MAX_LEVEL = 20` (alcançável com provas/áreas bônus; a barra do Mestre Rufo enche no fim).
  2. `levelUpBanner(scene, level)` escreve a 2ª linha pelo efeito real: se `level % 3 === 0` →
     "+1 coração nas dungeons (agora N)"; senão → "Próximo coração no nível X".
  3. Marcos nas fases, mostrados no banner: **níveis 6, 12 e 18 = +1 vida nas fases de rei** (`deathLimit` soma
     `Math.floor(getLevel()/6)` só quando `isKingLevel`, máx. +3). Pequeno, sentido onde dói, não mexe nas fases comuns.   Dono sugerido: mecanica

### PR2-06 — Reflexo de Osso: +110 ms → +50 ms e preço 55; Ímã e Manto ganham 1 efeito cada (era PR-05)
- Lente: Interesting choices / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: campanha e Versus (Loadout)   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:1562` `parryBonus = 110` sobre 170 ms (`sensacao.json → contra_janela_ms: 170`) =
  280 ms por 35 de ouro; meta do PLANO §6 150–200 ms. Ímã (`GameScene.ts:1802`) só muda a queda da reserva; Manto
  (`GameScene.ts:2326`) só dobra a proteção ao renascer. `LoadoutScene.ts:30` leva o Reflexo para o Versus.
- Por quê: a compra mais barata é a mais forte e tira o timing do pilar P2; dois itens viram compra inútil.
- Proposta: `parryBonus = 50` (→ 220 ms, ainda +29%) e `price: 55` (vai para a onda 2 de PR2-02). Ímã: ao pegar um item
  com a reserva vazia, a forma atual vai para a reserva (sem agachar). Manto: 500 ms de `protect()` ao trocar de forma.
  Texto `how` atualizado nos 3.   Dono sugerido: mecanica

### PR2-07 — Presentes: 3 → 8 de ouro e +15 pela trinca (era PR-06)
- Lente: Recompensa / Curiosidade   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 22 fases de chave (13 de área + 9 áreas bônus), mapa, Diário   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:564-567` `earn(3)` por presente (sem mudança). 66 presentes = 198 no jogo todo;
  os 3 de uma fase = 9, menos que os 11 inimigos de `shore` (`dados.json`). As 9 áreas bônus (`hollowtree` … `featherspire`)
  têm 0 inimigos: o presente é a única renda delas (9 + 5 de conclusão).
- Por quê: explorar (Descoberta, GDD §6.2) paga menos que lutar; a área bônus escondida paga menos que uma fase comum.
- Proposta: `earn(8)`; quando `giftsOf(levelId).length` chega a 3, `earn(15)` + `popText('TRINCA DE PRESENTES!')`.
  Efeito: fase de chave com trinca = 39 (era 9); áreas bônus somam 396 (eram 126). GDD §4: "presentes escondidos nas
  fases de chave e nas áreas bônus" (é o que o jogo faz).   Dono sugerido: dinamica

### PR2-08 — Cair na dungeon perde tudo: guardar 40% do ouro e 50% do XP por padrão (era PR-07)
- Lente: PENS (autonomia) / Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 9 dungeons obrigatórias (selo do rei, `areas.ts:233-238`)   Custo estimado: P
- Evidência: `src/scenes/DungeonScene.ts:780-788` — na queda, `kept = floor(gold × 0,15 × purse)` (0% sem a Bolsa, 45% no
  máximo) e o XP inteiro é perdido ("Experiência perdida: N"). A dungeon é porta obrigatória para cada rei.
- Por quê: perder tudo num caminho obrigatório com dados é castigo, não troca; quem perde 2 runs fica abaixo do nível e o
  gap de PR2-01 piora.
- Proposta: `kept = floor(gold × (0,40 + 0,15 × purse))` (máx. 85%) e `addXp(floor(rn.xp × 0,5))`; o texto passa a
  "Você trouxe de volta: N de ouro e M de XP". A Bolsa Costurada continua valendo (troca real). GDD §4: citar o selo da
  dungeon no laço do mundo.   Dono sugerido: dinamica

### PR2-09 — Novo Jogo+ multiplica só abate e presente: conclusão, rei, provas e dungeon ficam em ×1 (novo)
- Lente: Recompensa   Camada MDA: mecânica
- Gravidade: S4   Alcance: Novo Jogo+ (todas as fases)   Custo estimado: P
- Evidência: o ×1,5 está só dentro de `earn()` (`src/scenes/GameScene.ts:1421`). A conclusão (`:4173`) e as provas
  (`:4156-4159`) usam `addCoins` direto; o bônus de vitória da dungeon também (`DungeonScene.ts:760`). Enquanto isso, os
  inimigos ganham armadura `+min(2, ngPlus())` (`GameScene.ts:4245`). A regra "NG+ paga 1,5×" vale para ~45% do ouro.
- Por quê: regra que só vale às vezes não é sentida; o NG+ fica mais duro sem pagar à altura.
- Proposta: `storyGold(n) = ngPlus() ? ceil(n × 1,5) : n` em `progress.ts`, usado em `earn`, na conclusão (4173) e no
  `clearReward` da dungeon. (Provas ficam em ×1: são uma vez só.)   Dono sugerido: mecanica

### PR2-10 — Repetir fase: XP vai a 25% mas a conclusão paga cheio (era PR-08)
- Lente: Recompensa   Camada MDA: mecânica
- Gravidade: S4   Alcance: fases já vencidas   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:4149` corta o XP; `:4173` paga 5/15 sempre; abate 1 sempre (`:2049`). A Vila também
  tem renda infinita com piso de 25% (`villagegames.ts:38-41`), então o cultivo nas fases não é necessário para ninguém.
- Por quê: duas regras para a mesma ação; com as ondas de PR2-02 presas a selos, o cultivo ainda adianta o Ferreiro.
- Proposta: se `!first`, conclusão paga 1 (rei 5); abate continua 1; resumo da vitória mostra "REPETIÇÃO".   Dono sugerido: mecanica

### PR2-11 — Empório: a placa da ovelha (`sign`) continua sem aparecer (era PR-09)
- Lente: Recompensa / Juice   Camada MDA: estética
- Gravidade: S4   Alcance: Empório   Custo estimado: P
- Evidência: `src/game/upgrades.ts:31…79` — 7 textos `sign`; nenhum arquivo lê `u.sign`. `src/scenes/ShopScene.ts:258`
  escreve sempre "Ehehe... Negócio fechado, forasteiro!". `ShopScene.ts:279` `biteSign()` existe, mas só roda depois de 25 s
  parado (`:321`). `capturas/telas/shop_paisagem.jpg`: a ovelha dorme ("z") enquanto o Mercador fala na lousa.
- Por quê: a compra é o momento de recompensa da loja e o texto que a torna única (e conta lore) está escrito e perdido.
- Proposta: em `buy()`, depois do "Negócio fechado", `this.time.delayedCall(1200, () => { this.bitten = false; this.biteSign(); this.say(u.sign); })`.
  Nos itens novos de PR2-02, um `sign` curto cada (ex.: Mapa da Ovelha "Béé. (Eu sei onde fica tudo.)").   Dono sugerido: estetica

### PR2-12 — Pacote de evidências ainda mede a economia no save do modo livre (era PR-11)
- Lente: Playcentric (evidência)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: rodadas de qualidade (coletor)   Custo estimado: P
- Evidência: `capturas/telas/village_paisagem.jpg` "NÍVEL 1 · 0/60 XP · OURO: 300" e `shop_paisagem.jpg` "300" = save do modo
  livre (`progress.ts:196`). `dados.json` (rodada 2) tem `config, formas, fases, areas, empório, xp` — nada de ouro/XP por fase,
  e `fases[].mecanismos` não distingue rei de voo (`plane`/`flight` sem marca de rei, ver PR2-03).
- Por quê: sem medida, o verificador não consegue comparar antes/depois de PR2-01…PR2-10; este relatório refez tudo à mão.
- Proposta (orquestrador, `scripts/qualidade/coletar.cjs`): bloco `economia` no `dados.json` com, por fase, `ouroConclusao`,
  `presentes`, `xpPrimeira` e `rei: true/false` (`boss || shmupBoss`); por área, `tier` e `rec`; e capturas de Vila/Empório/Mapa
  com um save de "fim da Pradaria" (2 reis, ≈ 585 de ouro, nível 5).   Dono sugerido: dinamica

---

## O que está bom (não estragar)

1. **A curva de XP na ordem da lista continua bem ajustada**: o jogador chega a cada dungeon 1–3 níveis acima do sugerido
   (tabela de PR2-01, linha "Lista"). PR2-01 só muda *qual* tier cada área recebe, não `1 + tier*2` nem `xpForLevel`.
2. **Cada aprimoramento age com aviso visível** ("OSSO TEIMOSO!", ouro dobrado, reserva caindo reta) e a descrição `how` é
   concreta (`upgrades.ts`). Manter esse padrão nos itens novos.
3. **Vitrine legível** (`shop_paisagem.jpg`): preço vermelho quando falta, "COMPRADO" verde, "Faltam N" na lousa
   (`ShopScene.ts:263`). O cadeado das ondas deve usar o mesmo cartão.
4. **Ferreiro como ralo de longo prazo** (5 trilhas, 3150, `dungeon.ts:165-172`) e a Bolsa Costurada como troca real —
   PR2-08 soma em cima dela, não a substitui.
5. **Recompensa da Vila decrescente no dia** (`villagegames.ts:38-41`, piso 25%) evita cultivo pesado sem bloquear quem
   quer treinar.
