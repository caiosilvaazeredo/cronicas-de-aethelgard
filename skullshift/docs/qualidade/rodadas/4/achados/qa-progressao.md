# Rodada 4 — qa-progressao (ouro, XP, Empório, recompensas, desbloqueios, coop)

Lentes: **Recompensa** (Schell) e **PENS — autonomia** (Ryan, Rigby, Przybylski), com apoio de **Interesting choices** (Meier).
Fontes: `validacao/qualidade/rodada-4/` (coleta no commit 0091dcb: `dados.json`, `capturas/telas/`, `robos/`) e o **código atual**
(working tree: commit 2664fed da arte rodada 3 + coop v1.2 ainda não commitado). Não abri o navegador nem rodei o jogo.

**Situação:** nenhum item de economia entrou na rodada 3 (todos PR3-01…PR3-12 foram ao backlog, `rodadas/3/PRIORIDADES.md` §4,
linhas "S2 G", "S3" e "S4"). Conferi o código atual linha a linha: **nada mudou** em `upgrades.ts`, `ShopScene.ts`, `DungeonScene.ts`,
`progress.ts`, `levelup.ts`, `achievements.ts` nem nas recompensas da `GameScene`. O diff do coop v1.2 (`git diff --stat`: 36 arquivos,
`coop.ts`, `coopscene.ts`, `coopLevels.ts`, `CoopScene.ts`, `coophud.ts`…) não toca em presentes, recorde nem save do coop
(`git diff src/game/coopscene.ts src/scenes/CoopScene.ts src/game/coopLevels.ts` sem nenhuma linha com gift/best/presente).
As linhas da `GameScene` andaram ~+34; abaixo vão os números **de hoje**, para o melhorador aplicar direto. Os desenhos
fechados continuam os da rodada 2/3 (não reabro a conta): só atualizo evidência e junto o que a rodada 4 mostrou.

Números de referência (conferidos contra o `dados.json` da rodada 4: mesmos 7 itens do Empório, soma 305; mesma tabela de XP até
o nível 20; `plane` e `flight` ainda sem `boss`): prólogo + provas ≈ **1320 de ouro** antes da 1ª fase da Maré (4,3× o Empório).

---

### PR4-01 — Empório acaba no começo: 7 itens, 305 de ouro, tudo comprável antes da Maré (era PR3-01 / PR2-02)
- Lente: Recompensa / Interesting choices   Camada MDA: dinâmica
- Gravidade: S2   Alcance: Empório, mundos 2–9, Novo Jogo+   Custo estimado: M
- Evidência: `src/game/upgrades.ts:18-81` — 7 itens com só `price` (60/70/40/35/30/25/45), sem campo de liberação; `:90-91` compra
  sem outra condição. `dados.json → empório` (rodada 4) idêntico ao da rodada 3. `capturas/telas/shop_paisagem.jpg`: 7 cartas,
  nenhuma trancada. `src/game/achievements.ts:55` "Bolso Pesado — Junte 100 de ouro de uma vez" ainda premia **não** comprar.
  O voo das moedas até o contador (`src/scenes/GameScene.ts:1798` `flyCoins`) segue por 8 mundos sem nada para comprar.
- Por quê: o meta-laço "ouro → Empório" (GDD §4) some no 1º mundo; sem compra nova não há escolha nem antecipação.
- Proposta: a tabela de ondas fechada em PR2-02 (rodada 2), sem mudança: `after?: number` em `Upgrade` (selos quebrados),
  carta trancada com cadeado e "Chega depois de N reis"; ondas 1 (início: Ímã, Manto, Vela, Dente), 2 (1 rei: Osso Teimoso,
  Reflexo 55, Espada), 3 (3 reis: Mapa da Ovelha 120, Bolso Fundo 150), 4 (5 reis: Vela Extra II 180, Casca de Osso 220),
  5 (7 reis: Paleta Dourada 200, Chapéu da Ovelha 250). Trocar "Bolso Pesado" por "Freguês da Ovelha — compre 3
  aprimoramentos". Textos novos em `rodadas/4/i18n-mecanica.json`.   Dono sugerido: mecanica

### PR4-02 — Coop: os 9 presentes "só da dupla" contam "1/3" e são esquecidos no fim (era PR3-02; o v1.2 não mexeu)
- Lente: Recompensa / PENS (relação e autonomia)   Camada MDA: mecânica
- Gravidade: S3   Alcance: `coop_1`, `coop_2`, `coop_3`   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:895-897` — no coop a `PuzzleSystem` recebe `giftsBefore: []` e `gift: () => undefined`, e a
  vitória é `win: () => this.coop?.win()` sem contagem. `src/game/puzzle.ts:790` mostra "PRESENTE n/3" ao pegar.
  `src/game/coopscene.ts:674-675` grava só o tempo (`markCoopDone(this.id, t)`) e fecha com "Passaram os dois.";
  `GameScene.ts:1024` faixa "PASSARAM OS DOIS! · Passaram os dois. · N s", sem presentes. `src/game/coopsave.ts:18-24`: o save só
  tem `done`, `diff`, `seenIntro`, `best`. O coop v1.2 manteve os presentes nos galhos do degrau (`src/game/coopLevels.ts:15`,
  `:96`, `:192`, `:247`), ou seja, a meta opcional continua lá e continua sem pagar.
- Por quê: o presente é a única recompensa por cooperar além do mínimo (pilar C1). Meta mostrada e nunca paga ensina a ignorá-la
  e tira o motivo de repetir a fase juntos.
- Proposta (igual à rodada 3, sem ouro — a v1 adia ouro/Empório do coop):
  1. `CoopSave.gifts?: Partial<Record<CoopLevelId, number[]>>` saneado como `best` (`coopsave.ts:77-81`) e `markCoopGift(id, i)`;
  2. `GameScene.ts:895-897`: `giftsBefore: coopGifts(args.level)`, `gift: (i) => markCoopGift(args.level, i)` (no online, cada
     assento grava no próprio save, como `markCoopDone`); apresentação fora do hash (regra §0 do coop);
  3. faixa da vitória: "Passaram os dois. · Presentes 2/3 · 84,2 s"; com 3/3, "TRINCA DA DUPLA!".
  Teste em `coopsave.test.ts`: presente gravado sobrevive a JSON ruim e a id desconhecido.   Dono sugerido: mecanica

### PR4-03 — Os dois últimos reis (Diabrete Gigante e Rei das Asas) pagam como fase comum (era PR3-03)
- Lente: Recompensa   Camada MDA: mecânica
- Gravidade: S3   Alcance: `plane` e `flight`, o clímax da campanha   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:4637` `xp = (20 + 8*tier) * (def.boss ? 3 : 1)` e `:4662`
  `addCoins(LEVELS[this.levelIndex].boss ? 15 : 5)`. `dados.json → fases` (rodada 4): `plane` (i 11) = `['shmup','ember']`,
  `flight` (i 15) = `['shmup']`, sem `boss`.
- Por quê: a maior vitória do jogo tem a menor recompensa de rei.
- Proposta: `isKingLevel(def) = !!def.boss || !!def.shmupBoss` nas duas linhas (4637 e 4662). Teste: `plane` e `flight` pagam
  15 e XP ×3.   Dono sugerido: mecanica

### PR4-04 — Provas pagam 1000 de ouro antes da 1ª fase de verdade (era PR3-04)
- Lente: Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Pedra das Provas (10 provas), ritmo das primeiras compras   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:4645` `if (first) addCoins(60)` e `:4648` `addCoins(40)` na medalha; texto em
  `src/scenes/VillageScene.ts:755` ("1ª vez: 60 de ouro · medalha abaixo de {0}s: +40").
- Por quê: recompensa grande cedo desvaloriza as seguintes e, com PR4-01, ainda esvazia a 1ª onda do Empório.
- Proposta: 20 na 1ª vez e 15 na medalha (350 nas 10); atualizar o texto de `VillageScene.ts:755` (e as 12 línguas pelo roteiro).
  Dono sugerido: dinamica

### PR4-05 — Subir de nível promete "mais corações e mais força" que em 2 de cada 3 níveis não vêm (era PR3-05)
- Lente: Recompensa / PENS (competência)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases, Vila, dungeons   Custo estimado: P
- Evidência: `src/ui/levelup.ts:19` texto fixo "Mais corações e mais força nas dungeons."; `src/game/dungeon.ts:189`
  `heartsFor = 5 + floor(level/3) + …`; `src/game/progress.ts:466` `MAX_LEVEL = 30`, mas `dados.json → xp` (rodada 4) vai só até
  o 20 e a campanha acaba perto do 19. `capturas/telas/village_paisagem.jpg`: "NÍVEL 1 · 0/60 XP" sem dizer o que o próximo dá.
- Por quê: festa que mente quebra a confiança na recompensa; fora da dungeon o nível não muda nada sentido.
- Proposta: `MAX_LEVEL = 20`; 2ª linha do banner pelo efeito real ("+1 coração nas dungeons (agora N)" ou "Próximo coração no
  nível X"); marcos 6/12/18 = +1 vida nas fases de rei (`deathLimit`, `progress.ts:456`, só com `isKingLevel` de PR4-03).
  Dono sugerido: mecanica

### PR4-06 — Reflexo de Osso é a compra mais barata e a mais forte; Ímã e Manto quase não mudam nada (era PR3-06)
- Lente: Interesting choices / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: campanha e Versus   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:1931` `p.parryBonus = 110` sobre `contra_janela_ms: 170` (`sensacao.json`, rodada 4) =
  280 ms por 35 de ouro (`upgrades.ts:53`), fora da meta 150–200 ms do PLANO §6. O qa-combate (C17, rodada 4) mostra que com o
  Reflexo um toque a cada 310 ms deixa a janela aberta 90% do tempo. Ímã e Manto seguem como na rodada 3 (só queda da reserva e
  proteção dobrada ao renascer).
- Por quê: compra óbvia (tira o timing do P2) ao lado de duas inúteis: não há escolha real.
- Proposta: `parryBonus = 50` (220 ms) e preço 55; Ímã: pegar item com reserva vazia guarda a forma atual sem agachar; Manto:
  500 ms de `protect()` ao trocar de forma; textos `how` nos três. Combina com a trava de 400 ms do C17 (não substitui).
  Dono sugerido: mecanica

### PR4-07 — Presentes da história pagam 3 de ouro: explorar paga menos que lutar (era PR3-07)
- Lente: Recompensa / Curiosidade   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 22 fases com presentes (13 de área + 9 áreas bônus)   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:603-606` `giftsBefore: giftsOf(levelId)` … `this.earn(3, …)` por presente; um abate paga 1.
  Os 3 presentes de uma fase = 9, menos que os 11 inimigos de `shore` (`dados.json`, rodada 4).
- Por quê: a Descoberta (GDD §6.2) é a 2ª estética do jogo e paga como a pior.
- Proposta: `earn(8)` e, ao completar 3 em `giftsOf(levelId)`, `earn(15)` + `popText('TRINCA DE PRESENTES!')` (o mesmo nome de
  PR4-02, para história e coop falarem igual).   Dono sugerido: dinamica

### PR4-08 — Cair na dungeon obrigatória perde todo o XP e quase todo o ouro (era PR3-08)
- Lente: PENS (autonomia) / Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 9 dungeons (porta do selo de cada rei)   Custo estimado: P
- Evidência: `src/scenes/DungeonScene.ts:784` `kept = floor(rn.gold × 0.15 × smithLevel('purse'))` (0% sem a Bolsa) e `:787`
  "Ouro perdido … Experiência perdida: N".
- Por quê: perder tudo num caminho obrigatório com dados é castigo, não troca; duas runs perdidas deixam abaixo do nível sugerido.
- Proposta: `kept = floor(gold × (0.40 + 0.15 × purse))` e `addXp(floor(rn.xp × 0.5))`; texto "Você trouxe de volta: N de ouro
  e M de XP".   Dono sugerido: dinamica

### PR4-09 — Coop: o melhor tempo é gravado e nunca mostrado; o painel do mapa tem uma linha vazia (era PR3-09)
- Lente: Recompensa / PENS (competência)   Camada MDA: estética
- Gravidade: S4   Alcance: mapa do coop (4 fases), faixa de vitória   Custo estimado: P
- Evidência: `src/game/coopsave.ts:105-107` grava `best`; `grep "\.best"` em `src/scenes/CoopScene.ts`, `src/game/coopscene.ts` e
  `src/ui/coophud.ts`: zero leituras (também no código do v1.2). `capturas/telas/coop_mapa_paisagem.jpg` (rodada 4): o painel
  "FASE 1 · A TOCA DA FRONTEIRA" tem título e uma linha de resumo, e a metade de baixo vazia. `GameScene.ts:1024` mostra o
  tempo sem dizer se é recorde. O jogo já tem o texto "NOVO RECORDE!" traduzido (`GameScene.ts:4573`, `MakerScene.ts:487`).
- Por quê: sem medida visível, repetir a fase em dupla não tem objetivo; o dado e o texto já existem.
- Proposta: no painel do mapa, 2ª linha "Presentes 2/3 · Melhor tempo 84,2 s" (com PR4-02); na faixa da vitória,
  `tr('NOVO RECORDE!')` quando `t < best` (ler `best` **antes** de `markCoopDone`, `coopscene.ts:674`).   Dono sugerido: estetica

### PR4-10 — Novo Jogo+ multiplica só abate e presente (era PR3-10)
- Lente: Recompensa   Camada MDA: mecânica
- Gravidade: S4   Alcance: Novo Jogo+   Custo estimado: P
- Evidência: o ×1,5 está só em `earn()` (`src/scenes/GameScene.ts:1783-1789`); a conclusão (`:4662`), as provas (`:4645-4648`) e
  o bônus da dungeon (`DungeonScene.ts:756-760`) usam `addCoins` direto.
- Por quê: regra que vale para menos da metade do ouro não é sentida.
- Proposta: `storyGold(n)` em `progress.ts` usado em `earn`, na conclusão e no `clearReward` (provas ficam ×1).   Dono sugerido: mecanica

### PR4-11 — Repetir fase: XP a 25% mas conclusão cheia; e a placa da ovelha nunca aparece na compra (era PR3-11)
- Lente: Recompensa / Juice   Camada MDA: mecânica (repetição) e estética (placa)
- Gravidade: S4   Alcance: fases já vencidas; Empório   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:4638` corta o XP para 25%; `:4662` paga 5/15 sempre. `src/scenes/ShopScene.ts:332` diz
  sempre "Ehehe... Negócio fechado, forasteiro!"; `biteSign()` (`:352`) só roda após 25 s parado (`:394`); os 7 textos `sign`
  de `upgrades.ts` ninguém lê na compra.
- Por quê: duas regras para a mesma ação; e a compra perde o texto que a torna única (e conta lore).
- Proposta: se `!first`, conclusão paga 1 (rei 5) e o resumo diz "REPETIÇÃO"; em `buy()`, 1200 ms depois do "Negócio fechado",
  `this.bitten = false; this.biteSign(); this.say(u.sign)`.   Dono sugerido: mecanica (repetição), estetica (placa)

### PR4-12 — O pacote de evidências ainda mede a economia no save do modo livre (era PR3-12, no backlog do coletor)
- Lente: Playcentric (evidência)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: coletor das rodadas   Custo estimado: P
- Evidência: `dados.json` (rodada 4) tem só `config, formas, fases, areas, empório, xp`; `capturas/telas/village_paisagem.jpg`
  "NÍVEL 1 · 0/60 XP · OURO: 300" (save do modo livre); `robos/rel_*.json` só têm `lv, id, causas, progresso, mortes, terminou,
  travadoMax, forma, erros` — nada de ouro/XP. `capturas/telas/coop_mapa_paisagem.jpg` com nenhuma fase vencida (não mostra
  visto nem recorde). É a 4ª rodada em que esta lente refaz as contas à mão.
- Por quê: o verificador não tem como medir antes/depois de PR4-01…PR4-11.
- Proposta (`scripts/qualidade/coletar.cjs`): bloco `economia` no `dados.json` (por fase: `ouroConclusao`, `presentes`,
  `xpPrimeira`, `rei = boss || shmupBoss`; por área: `tier`, `rec`); capturas de Vila/Empório/Mapa com um save de "fim da
  Pradaria" (2 reis, ≈ 585 de ouro, nível 5); mapa do coop com uma fase vencida.   Dono sugerido: dinamica

---

## O que está bom (não estragar)

1. **O nível sugerido segue a ordem real das áreas** (`src/game/areas.ts`, `areaTier`/`claimTier`): não mexer na fórmula ao aplicar
   PR4-05/PR4-08.
2. **Save do coop separado e tolerante** (`src/game/coopsave.ts`: chave própria, saneamento por lista em `:77-81`): PR4-02 e PR4-09
   só acrescentam campos saneados do mesmo jeito, sem tocar nos 3 slots da história.
3. **Liberação do coop fase a fase, sem depender da história** (`capturas/telas/coop_mapa_paisagem.jpg`: nó 1 aberto, 2/3/troll com
   cadeado, "PADRÃO · 8 VIDAS DA DUPLA" na linha de baixo). Manter.
4. **Vitrine do Empório legível** (`capturas/telas/shop_paisagem.jpg`): preço, `how` concreto e "COMPRAR" com tecla por carta; o cadeado
   das ondas de PR4-01 deve usar o mesmo cartão.
5. **Recompensa da Vila decrescente no dia** (`villagegames.ts`, piso de 25%) e o Ferreiro com a Bolsa Costurada como ralo de longo
   prazo: PR4-08 soma em cima da Bolsa, não a substitui.
