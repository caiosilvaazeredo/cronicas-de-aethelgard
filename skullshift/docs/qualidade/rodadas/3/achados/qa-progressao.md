# Rodada 3 — qa-progressao (ouro, XP, Empório, recompensas, desbloqueios, coop)

Lentes: **Recompensa** (Schell) e **PENS — autonomia** (Ryan, Rigby, Przybylski), com apoio de **Interesting choices** (Meier).
Fontes: `validacao/qualidade/rodada-3/` (coleta no commit 7212a3c: `dados.json`, `capturas/telas/`, `robos/`), o código atual
(working tree, depois de 34ff4c9 e 40ddceb) e `validacao/coop/v1/`. Não abri o navegador nem rodei o jogo.

**Situação:** a rodada 2 fechou **PR2-01** (nível sugerido pela ordem de entrada): conferido em `src/game/areas.ts:278-292`
(`areaTier` usa o tier gravado ou o próximo livre; `claimTier` roda em `onLevelDone`). Não repito. Os outros itens da economia
(PR2-02…PR2-12) ficaram no backlog (`rodadas/2/PRIORIDADES.md:73,83,87`) e **seguem iguais no código atual**: conferi linha a
linha abaixo. Os commits depois da coleta não tocaram em `upgrades.ts`, `ShopScene.ts`, `DungeonScene.ts`, `progress.ts`
nem nas recompensas da `GameScene` (só nos trechos do coop). As contas e os desenhos fechados da rodada 2 continuam válidos;
aqui eles vêm com a linha atual, para o melhorador aplicar direto. Há **2 achados novos, do coop** (PR3-02, PR3-09).

Números de referência (rodada 2, conferidos contra o `dados.json` da rodada 3: mesmos 7 itens, 305 de ouro no Empório;
10 provas com 143 inimigos): prólogo + provas = **1320 de ouro** antes da 1ª fase da Maré (4,3× o Empório inteiro).

---

### PR3-01 — Empório acaba no começo: 7 itens, 305 de ouro, tudo comprável antes da Maré (era PR2-02)
- Lente: Recompensa / Interesting choices   Camada MDA: dinâmica
- Gravidade: S2   Alcance: Empório, mundos 2–9, Novo Jogo+   Custo estimado: M
- Evidência: `src/game/upgrades.ts:24-81` — 7 itens, sem campo de liberação; `dados.json → empório` (rodada 3) idêntico;
  `capturas/telas/shop_paisagem.jpg`: 7 cartas, todas à venda, nenhuma trancada. Depois disso o único ralo é o Ferreiro
  (`src/game/dungeon.ts:165-172`, só vale na dungeon). `src/game/achievements.ts:55` "Bolso Pesado" (juntar 100) ainda
  premia **não** comprar.
- Por quê: o meta-laço "ouro → Empório" (GDD §4) some no 1º mundo; as moedas que voam até o contador por 8 mundos
  (`GameScene.ts:1771` `flyCoins`) não significam mais nada. Sem compra nova, não há escolha.
- Proposta: aplicar a tabela fechada de PR2-02 (rodada 2) sem mudança: `after?: number` em `Upgrade` (selos quebrados,
  `sealsBroken()`), carta trancada com cadeado e "Chega depois de N reis"; ondas 1 (início: Ímã, Manto, Vela, Dente),
  2 (1 rei: Osso Teimoso, Reflexo 55, Espada), 3 (3 reis: Mapa da Ovelha 120, Bolso Fundo 150), 4 (5 reis: Vela Extra II 180,
  Casca de Osso 220), 5 (7 reis: Paleta Dourada 200, Chapéu da Ovelha 250). Trocar "Bolso Pesado" por "Freguês da Ovelha —
  compre 3 aprimoramentos".   Dono sugerido: mecanica

### PR3-02 — Coop: os 9 presentes "só da dupla" não valem nada, não ficam salvos e não aparecem no fim (novo)
- Lente: Recompensa / PENS (relação e autonomia)   Camada MDA: mecânica
- Gravidade: S3   Alcance: `coop_1`, `coop_2`, `coop_3` (todas as fases de quebra-cabeça do coop)   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:889-890` — no coop a `PuzzleSystem` recebe `giftsBefore: []` e `gift: () => undefined`;
  a vitória ignora a contagem (`:891` `win: () => this.coop?.win()`). `src/game/puzzle.ts:786-788` ainda mostra
  "PRESENTE n/3" ao pegar, e `GameScene.ts:997` fecha com "PASSARAM OS DOIS! · Passaram os dois. · N s", sem presentes.
  `src/game/coopsave.ts:18-24`: o save do coop só tem `done`, `diff`, `seenIntro`, `best` — nada de presentes. O desenho põe
  os 3 presentes de cada fase em galhos que só o **degrau** alcança (`src/game/coopLevels.ts:15-22`; `docs/coop/FASES.md:177`
  "Presentes só da dupla: 3 / 3 / 3"), e o laço da fase no `docs/coop/GDD-COOP.md:57` lista "presentes que só a dupla alcança".
  Hoje o contador promete "1/3" e esquece tudo ao fim (e na próxima vez os presentes voltam como novos).
- Por quê: o presente é o objetivo opcional do coop e a única recompensa por **cooperar além do mínimo** (pilar C1 "um precisa
  do outro"). Uma meta mostrada e nunca paga ensina a ignorá-la; no coop, ainda tira o motivo para repetir a fase juntos.
- Proposta (só coop, sem ouro, respeitando o escopo da v1 que adia "divisão de ouro e Empório do coop"):
  1. `CoopSave.gifts?: Partial<Record<CoopLevelId, number[]>>` (saneado como `best`) e `markCoopGift(id, i)` em `coopsave.ts`;
  2. em `GameScene.ts:889-891`: `giftsBefore: coopGifts(args.level)`, `gift: (i) => markCoopGift(args.level, i)` (no online,
     cada assento grava no próprio save, como o `markCoopDone`), e a vitória passa a contagem ao diretor;
  3. faixa da vitória: "Passaram os dois. · Presentes 2/3 · 84,2 s"; com 3/3, "TRINCA DA DUPLA!".
  Teste em `coopsave.test.ts`: presente gravado sobrevive a JSON ruim e a id desconhecido.   Dono sugerido: mecanica

### PR3-03 — Os dois últimos reis (Diabrete Gigante e Rei das Asas) pagam como fase comum (era PR2-03)
- Lente: Recompensa   Camada MDA: mecânica
- Gravidade: S3   Alcance: `plane` e `flight`, o clímax da campanha   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:4603` `xp = (20 + 8*tier) * (def.boss ? 3 : 1)` e `:4628`
  `addCoins(LEVELS[this.levelIndex].boss ? 15 : 5)`; `dados.json → fases` (rodada 3): `plane` = `['shmup','ember']`,
  `flight` = `['shmup']`, sem `boss` (os outros 7 reis têm). O Rei das Asas paga 5 de ouro e XP ×1; o Rei Tubarão, 15 e ×3.
- Por quê: a maior vitória do jogo tem a menor recompensa de rei.
- Proposta: `isKingLevel(def) = !!def.boss || !!def.shmupBoss` nas duas linhas (4603 e 4628). Teste: `plane` e `flight`
  pagam 15 e XP ×3.   Dono sugerido: mecanica

### PR3-04 — Provas pagam 1000 de ouro antes da 1ª fase de verdade (era PR2-04)
- Lente: Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Pedra das Provas (10 provas), ritmo das primeiras compras   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:4611` `if (first) addCoins(60)` e `:4614` `addCoins(40)` na medalha; texto em
  `src/scenes/VillageScene.ts:755` ("1ª vez: 60 de ouro · medalha … +40"). 10 provas = 1000 + 143 de abate + 50 de conclusão.
- Por quê: recompensa grande cedo desvaloriza as seguintes; mesmo com as ondas de PR3-01, esvazia a pergunta "o que comprar
  primeiro".
- Proposta: 20 na 1ª vez e 15 na medalha (350 nas 10); atualizar o texto de `VillageScene.ts:755`.   Dono sugerido: dinamica

### PR3-05 — Subir de nível promete "mais corações e mais força" que em 2 de cada 3 níveis não vêm (era PR2-05)
- Lente: Recompensa / PENS (competência)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases (o banner aparece nelas), Vila, dungeons   Custo estimado: P
- Evidência: `src/ui/levelup.ts:19` texto fixo "Mais corações e mais força nas dungeons."; `src/game/dungeon.ts:189`
  `heartsFor = 5 + floor(level/3) + …` (+1 coração a cada 3 níveis); a força (`dungeon.ts:304` `playerPower`) depende do
  gap, não do nível. `src/game/progress.ts:466` `MAX_LEVEL = 30`, mas a campanha termina perto do nível 19 (conta da rodada 2);
  `dados.json → xp` lista só até 20. `capturas/telas/village_paisagem.jpg`: barra "NÍVEL 1 · 0/60 XP" sem dizer o que o próximo
  nível dá.
- Por quê: festa que mente quebra a confiança na recompensa; fora da dungeon o nível não muda nada sentido.
- Proposta: `MAX_LEVEL = 20`; 2ª linha do banner pelo efeito real ("+1 coração nas dungeons (agora N)" ou "Próximo coração no
  nível X"); marcos 6/12/18 = +1 vida nas fases de rei (`deathLimit`, `progress.ts:456-461`, só com `isKingLevel`).
  Dono sugerido: mecanica

### PR3-06 — Reflexo de Osso é a compra mais barata e a mais forte; Ímã e Manto quase não mudam nada (era PR2-06)
- Lente: Interesting choices / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: campanha e Versus (`LoadoutScene.ts:27` leva o Reflexo)   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:1904` `p.parryBonus = 110` sobre `contra_janela_ms: 170` (`sensacao.json`, rodada 3)
  = 280 ms por 35 de ouro (`upgrades.ts:52`), fora da meta 150–200 ms do PLANO §6. Ímã (`GameScene.ts:2151-2154`) só muda a
  queda da reserva; Manto (`GameScene.ts:2684`) só dobra a proteção ao renascer.
- Por quê: compra óbvia (tira o timing do pilar P2) ao lado de duas compras inúteis: não há escolha real.
- Proposta: `parryBonus = 50` (220 ms) e preço 55; Ímã: pegar item com reserva vazia guarda a forma atual sem agachar;
  Manto: 500 ms de `protect()` ao trocar de forma; textos `how` nos três.   Dono sugerido: mecanica

### PR3-07 — Presentes da história pagam 3 de ouro: explorar paga menos que lutar (era PR2-07)
- Lente: Recompensa / Curiosidade   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 22 fases de chave (13 de área + 9 áreas bônus), mapa, Diário   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:600` `this.earn(3, …)` por presente; abate paga 1 (`:2402`). Os 3 presentes de uma fase
  = 9, menos que os inimigos de `shore`; as 9 áreas bônus têm 0 inimigos e vivem só disso.
- Por quê: a Descoberta (GDD §6.2) é a 2ª estética do jogo e paga como a pior.
- Proposta: `earn(8)` e, ao completar 3 em `giftsOf(levelId)`, `earn(15)` + `popText('TRINCA DE PRESENTES!')`
  (o mesmo texto que PR3-02 propõe para o coop, para os dois modos falarem igual).   Dono sugerido: dinamica

### PR3-08 — Cair na dungeon obrigatória perde todo o XP e quase todo o ouro (era PR2-08)
- Lente: PENS (autonomia) / Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 9 dungeons (porta do selo de cada rei)   Custo estimado: P
- Evidência: `src/scenes/DungeonScene.ts:784` `kept = floor(rn.gold × 0,15 × smithLevel('purse'))` (0% sem a Bolsa) e
  `:787` "Ouro perdido … Experiência perdida: N".
- Por quê: perder tudo num caminho obrigatório com dados é castigo, não troca; quem perde duas runs cai abaixo do nível
  sugerido, que agora (R2-11) é justo — a queda desfaz esse ganho.
- Proposta: `kept = floor(gold × (0,40 + 0,15 × purse))` e `addXp(floor(rn.xp × 0,5))`; texto "Você trouxe de volta: N de
  ouro e M de XP".   Dono sugerido: dinamica

### PR3-09 — Coop: o melhor tempo é gravado e nunca mostrado; o mapa não diz o que falta em cada fase (novo)
- Lente: Recompensa / PENS (competência)   Camada MDA: estética
- Gravidade: S4   Alcance: mapa do coop (4 fases), faixa de vitória, final   Custo estimado: P
- Evidência: `src/game/coopscene.ts:575` `markCoopDone(this.id, t)` grava `best` (`src/game/coopsave.ts:101-111`), mas
  nenhum arquivo lê `.best` (`grep` em `src/scenes/CoopScene.ts` e `src/game/coopscene.ts`: zero usos). O painel do mapa
  (`CoopScene.ts:539-547`) só mostra título, visto e o resumo; `validacao/coop/v1/volta2/pc-mapa.png`: o painel tem duas linhas
  vazias. A faixa de vitória (`GameScene.ts:997`) mostra o tempo, mas não diz se é recorde. Depois do troll
  (`CoopScene.ts:709-740`, "A DUPLA PASSOU O VAU") não sobra nada para buscar.
- Por quê: sem medida visível, repetir a fase em dupla (o laço de Companheirismo do coop) não tem objetivo; o dado já existe.
- Proposta: no painel do mapa, 2ª linha "Presentes 2/3  ·  Melhor tempo 84,2 s" (com PR3-02) e, na faixa da vitória,
  "NOVO RECORDE!" quando `t < best`. Sem ouro, sem Empório: só mostrar o que o save já guarda.   Dono sugerido: estetica

### PR3-10 — Novo Jogo+ multiplica só abate e presente (era PR2-09)
- Lente: Recompensa   Camada MDA: mecânica
- Gravidade: S4   Alcance: Novo Jogo+   Custo estimado: P
- Evidência: o ×1,5 está só em `earn()` (`src/scenes/GameScene.ts:1762`); a conclusão (`:4628`), as provas (`:4611-4614`)
  e o bônus da dungeon (`DungeonScene.ts:756-760`) usam `addCoins` direto, enquanto os inimigos ganham armadura
  (`GameScene.ts:4705`).
- Por quê: regra que vale para menos da metade do ouro não é sentida.
- Proposta: `storyGold(n)` em `progress.ts` usado em `earn`, na conclusão e no `clearReward` (provas ficam ×1).
  Dono sugerido: mecanica

### PR3-11 — Repetir fase: XP a 25% mas conclusão cheia; e a placa da ovelha nunca aparece na compra (era PR2-10 + PR2-11)
- Lente: Recompensa / Juice   Camada MDA: mecânica (repetição) e estética (placa)
- Gravidade: S4   Alcance: fases já vencidas; Empório   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:4604` corta o XP para 25%, `:4628` paga 5/15 sempre. `src/game/upgrades.ts` tem 7
  textos `sign` que ninguém lê; `src/scenes/ShopScene.ts:332` diz sempre "Ehehe... Negócio fechado, forasteiro!" e
  `biteSign()` (`:352`) só roda após 25 s parado (`:394`). `capturas/telas/shop_paisagem.jpg`: a ovelha dorme ("z").
- Por quê: duas regras para a mesma ação; e o momento da compra perde o texto que o torna único (e conta lore).
- Proposta: se `!first`, conclusão paga 1 (rei 5) e o resumo diz "REPETIÇÃO"; em `buy()`, 1200 ms depois do "Negócio
  fechado", `this.bitten = false; this.biteSign(); this.say(u.sign)`.   Dono sugerido: mecanica (repetição), estetica (placa)

### PR3-12 — O pacote de evidências ainda mede a economia no save do modo livre (era PR2-12)
- Lente: Playcentric (evidência)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: rodadas de qualidade (coletor)   Custo estimado: P
- Evidência: `capturas/telas/village_paisagem.jpg` "NÍVEL 1 · 0/60 XP · OURO: 300" e `shop_paisagem.jpg` "300" (save do modo
  livre); `dados.json` (rodada 3) tem só `config, formas, fases, areas, empório, xp` — nada de ouro/XP por fase, nem marca de
  rei para `plane`/`flight`, nem o save do coop. Os robôs (`robos/rel_*.json`) não registram ouro.
- Por quê: o verificador não tem como medir antes/depois de PR3-01…PR3-11; esta lente refaz as contas à mão desde a rodada 1.
- Proposta (`scripts/qualidade/coletar.cjs`): bloco `economia` no `dados.json` (por fase: `ouroConclusao`, `presentes`,
  `xpPrimeira`, `rei = boss || shmupBoss`; por área: `tier`, `rec`); capturas de Vila/Empório/Mapa com um save de "fim da
  Pradaria" (2 reis, ≈ 585 de ouro, nível 5); captura do mapa do coop com uma fase vencida.   Dono sugerido: dinamica

---

## O que está bom (não estragar)

1. **O nível sugerido agora segue a ordem real das áreas** (R2-11, `src/game/areas.ts:278-292`): o tier fica gravado na 1ª
   fase vencida ou na 1ª dungeon; a fórmula `1 + tier*2` não mudou. Não mexer ao aplicar PR3-05/PR3-08.
2. **O save do coop é separado e tolerante** (`src/game/coopsave.ts`: chave própria, saneamento por lista, memória quando o
   `localStorage` falha). PR3-02 e PR3-09 devem só acrescentar campos saneados do mesmo jeito, sem tocar nos 3 slots da história.
3. **Liberação do coop simples e clara** (`coopUnlocked`, fase a fase; cadeado e visto no mapa em pixel,
   `validacao/coop/v1/volta2/pc-mapa.png`). Não prender o coop a progresso da história.
4. **Vitrine do Empório legível** (`capturas/telas/shop_paisagem.jpg`): preço por carta, descrição `how` concreta, "COMPRAR"
   com tecla; o cadeado das ondas de PR3-01 deve usar o mesmo cartão.
5. **Recompensa da Vila decrescente no dia** (`villagegames.ts`, piso de 25%) e o Ferreiro como ralo de longo prazo com a
   Bolsa Costurada como troca real: PR3-08 soma em cima dela, não a substitui.
