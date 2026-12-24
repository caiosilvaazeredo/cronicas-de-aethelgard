# Rodada 1 — qa-progressao (ouro, XP, Empório, recompensas, desbloqueios)

Lentes: **Recompensa** (Schell), **PENS — autonomia** (Ryan, Rigby, Przybylski), apoio de **Interesting choices** (Meier).
Fontes: `validacao/qualidade/rodada-1/` (dados.json, robos/, capturas/telas/) e `src/`. O jogo não foi rodado.

Os robôs não terminam quase nenhuma fase (agressivo 1/128, cauteloso 0, explorador 0 em `robos/rel_*.json`) e
não registram ouro nem XP. Por isso a economia abaixo foi **calculada a partir do código e do `dados.json`**:
ouro por fase = inimigos da fase × 1 (`GameScene.ts:2029`) + 5 por conclusão (15 no rei, `GameScene.ts:4128`)
+ 3 por presente (`GameScene.ts:555`). Conta por área (todos os inimigos mortos, sem presentes):
Maré 155 · Pradaria 154 (acumulado 309) · Lagoa 141 · Teias 147 · Forja 140 · Bosque 149 · Minas 146 · Céu 137 · Reino 122 → **≈ 1291 de ouro na campanha**,
mais 1000 das provas, ≈ 810 de bônus das dungeons e até 198 dos presentes. O Empório inteiro custa **305**.

---

### PR-01 — A ordem livre dos mundos 3–7 é punida: o nível sugerido e a armadura seguem a ordem da lista
- Lente: PENS (autonomia) / Fluxo   Camada MDA: dinâmica
- Gravidade: S2   Alcance: Lagoa, Teias, Forja, Bosque, Minas, Céu (6 dungeons e 6 selos de rei)   Custo estimado: P
- Evidência: `dados.json → areas`: Lagoa, Teias, Forja, Bosque, Minas e Céu têm `"unlock": "after-pradaria"` (abrem juntas).
  Mas `src/game/areas.ts:241-250` dá `areaTier` = índice fixo na lista e `recommendedLevel = 1 + tier*2`
  (Lagoa 5 … Céu 15). Na dungeon, `src/game/dungeon.ts:285-304` e `:396-407` somam armadura `ceil(gap/3)`,
  +1 inimigo por tela se `gap>0` e chance dos dados `0,62 − 0,035×gap`; `src/scenes/DungeonScene.ts:492`
  avisa "cada golpe tira 2 corações" com `gap ≥ 6`. Simulação com o XP do código (`GameScene.ts:4101-4103`,
  `dungeon.ts:307-319`): na ordem da lista o jogador sempre chega 1–2 níveis **acima** do sugerido (bom);
  quem escolhe o Céu logo depois da Pradaria chega no nível 8 para uma dungeon de nível 15 (**gap +7**: 3 camadas
  de armadura, 2 corações por golpe, dado com 37%), e depois a Lagoa fica 11 níveis abaixo (golpe em dobro, tédio).
- Por quê: GDD §7 promete "Mundos 3–7 em qualquer ordem: cada um sozinho é justo; picos só no rei". A escolha
  oferecida no mapa (autonomia) vira armadilha: a "escolha certa" é seguir a lista — escolha sem troca, só castigo.
- Proposta: para as áreas `after-pradaria`, calcular o tier pela posição na ordem do jogador:
  `tier = 2 + (quantas áreas after-pradaria já têm o rei vencido)` no momento de entrar (guardar o tier na run,
  que já guarda `tier`/`rec` em `startRun`). O XP das fases (`areaTier` em `GameScene.ts:4102`) usa o mesmo
  valor. Teste em `progress.test.ts`/novo teste: Céu como 3º mundo recebe `rec = 5`.   Dono sugerido: dinamica

### PR-02 — O Empório acaba no 2º mundo: depois disso o ouro não muda mais nada nas fases
- Lente: Recompensa   Camada MDA: dinâmica
- Gravidade: S2   Alcance: mundos 3–9, Novo Jogo+ (todo o meio e fim da campanha)   Custo estimado: M
- Evidência: `src/game/upgrades.ts:24-81` — 7 itens, soma 60+70+40+35+30+25+45 = **305**; `dados.json → empório`
  confirma. Pela conta acima, Maré + Pradaria rendem ≈ 309 (mais as provas, ver PR-03). Depois disso o único
  destino do ouro é o Ferreiro (`src/game/dungeon.ts:165-172`, 3150 no total), que só vale **dentro das
  dungeons**. O Novo Jogo+ ainda multiplica o ouro por 1,5 (`GameScene.ts:1402`) sem nada novo para comprar.
  A captura `capturas/telas/shop_paisagem.jpg` mostra a vitrine inteira de uma vez, sem nada "em breve".
- Por quê: Lente da Recompensa — a recompensa (moedas voando até o contador) continua por 7 mundos, mas deixa de
  significar algo no jogo principal. Fere a estética Descoberta (GDD §6.2) no meta-laço "ouro → Empório" (GDD §4).
- Proposta: estoque em ondas. 4 itens abertos no começo (os atuais mais baratos) e 3 que chegam com o 1º selo;
  mais uma onda de 3–4 itens novos a cada 2 selos (ex.: "Bolso Fundo" — segunda caixa de reserva; "Mapa da
  Ovelha" — mostra no mapa quantos presentes/segredos faltam por fase; "Vela Extra II"; chapéus/paletas da
  caveira, só estética), preços 120–300. A vitrine mostra os cadeados com "chega depois do Rei X".
  Arquivos: `upgrades.ts` (campo `after?: number` de selos), `ShopScene.ts` (cadeado), efeitos em `GameScene.ts`.   Dono sugerido: mecanica

### PR-03 — As provas de domínio pagam 12× uma fase e abrem antes do 1º mundo
- Lente: Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Pedra das Provas (10 provas) e o ritmo de compras do começo   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:4109-4116` — 1ª vitória numa prova = **60** de ouro, medalha = +40.
  Uma fase comum paga 5 + ≈10 inimigos (`GameScene.ts:4128`, `dados.json → fases[].inimigos`).
  `src/scenes/VillageScene.ts:738` abre cada prova ao terminar o sonho correspondente do prólogo (p_*), e a Maré
  só abre `after-prologo` (`dados.json → areas`). Dez provas = **1000** de ouro, 3× o Empório inteiro, disponível
  antes da primeira fase de verdade.
- Por quê: o ritmo de recompensa do começo (uma compra a cada 2–3 fases) some: quem faz as provas compra tudo de
  uma vez e o Empório perde a função de marco. Lente da Recompensa: recompensa grande demais cedo desvaloriza as
  seguintes.
- Proposta: prova = 20 na 1ª vez + 15 pela medalha (total 350 nas 10, ainda bom), ou manter 60/40 e só abrir a
  prova da forma depois de vencer o rei da área daquela forma. Primeira opção é uma linha em `GameScene.ts` e o
  texto em `VillageScene.ts:749`.   Dono sugerido: dinamica

### PR-04 — Subir de nível não muda nada nas fases (90% do jogo) e o nível 30 é inalcançável
- Lente: Recompensa / PENS (competência)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases da campanha (o banner aparece nelas), Vila   Custo estimado: M
- Evidência: o nível só é lido em `dungeon.ts:189,291,297,303` (corações e dados da dungeon) e em
  `villagegames.ts:62` (arena fica com **mais** inimigos). O banner de nível aparece no fim das fases
  (`GameScene.ts:4107`) e diz "Mais corações e mais força nas dungeons" (`src/ui/levelup.ts:19`).
  `progress.ts:427-431`: `MAX_LEVEL = 30`, curva `30·L·(L−1)`; pela conta do XP de fases + dungeons a campanha
  inteira termina por volta do nível 19 (≈ 10 300 XP; nível 30 pede 26 100). `dados.json → xp` só lista até 20.
- Por quê: o jogador recebe a festa (jingle, estrela) num lugar onde ela não vale. Recompensa sem efeito sentido;
  a barra do Mestre Rufo (`VillageScene.ts:719-725`) nunca enche no fim.
- Proposta: `MAX_LEVEL = 20`. A cada 5 níveis, um marco que vale nas fases e aparece no banner: nível 5 libera a
  2ª onda do Empório (liga com PR-02), 10 = +1 coração do Fácil/Padrão nas fases de rei, 15 = moldura dourada no
  save, 20 = paleta "Ossian Dourado". Banner com 2ª linha diferente nesses níveis.   Dono sugerido: mecanica

### PR-05 — "Reflexo de Osso" é a compra óbvia; "Ímã" e "Manto" quase não se sentem
- Lente: Interesting choices / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases da campanha e o Versus (Loadout)   Custo estimado: P
- Evidência: `src/game/Fighter.ts:22,303` contra de 170 ms; `src/scenes/GameScene.ts:1543` soma `parryBonus = 110`
  → **280 ms** (+65%) por 35 de ouro, o 2º item mais barato. A meta do PLANO §6 é janela de 150–200 ms
  (`sensacao.json → contra_janela_ms: 170`). Em contraste: Ímã de Ossos (25) só acelera a queda da reserva
  (`GameScene.ts:1783-1786`), Manto de Nuvem (30) só dobra a invencibilidade ao renascer (`GameScene.ts:2304`).
  O Versus aceita o Reflexo como poder (`LoadoutScene.ts:28`).
- Por quê: P2 "Ler e reagir" — com 280 ms o contra deixa de ser timing; a escolha mais barata é também a mais forte
  (sem troca, Meier). Os dois itens fracos são "compra inútil" ao lado dele.
- Proposta: Reflexo = +50 ms (→ 220 ms) e preço 55. Ímã: além da queda, a reserva também é guardada ao pegar
  item com a reserva vazia (sem agachar). Manto: também 0,5 s de invencibilidade ao trocar de forma.   Dono sugerido: mecanica

### PR-06 — Presentes só existem nas 22 fases de chave e valem 3 de ouro (= 3 inimigos)
- Lente: Recompensa / Curiosidade   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 22 fases com `puzzle` (`dados.json → fases[].mecanismos`), mapa, Diário   Custo estimado: P
- Evidência: o único `markGift` é dentro do `PuzzleSystem` (`src/scenes/GameScene.ts:551-556`), que dá
  `earn(3)`. Mapa (`src/scenes/MapScene.ts:668-672`) e Diário (`JournalScene.ts:111`) só contam presentes de fases
  de chave. GDD §4 diz que o laço de **toda** fase tem "presentes escondidos". Pegar os 3 de uma fase rende 9,
  menos que matar os ≈11 inimigos de `shore`.
- Por quê: procurar um presente é o comportamento de exploração que o jogo quer (Descoberta, GDD §6.2), mas paga
  menos que lutar; a recompensa não acompanha o esforço.
- Proposta: presente = 8 de ouro e bônus de +15 ao pegar os 3 da fase (texto "TRINCA DE PRESENTES!"). E o GDD §4
  passa a dizer "presentes nas fases de chave" (ou o melhorador de dinâmica põe 1 presente nas fases comuns numa
  rodada futura).   Dono sugerido: dinamica

### PR-07 — Cada rei exige uma dungeon de outro gênero, e cair nela perde todo o ouro da run
- Lente: PENS (autonomia) / Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 9 reis (toda a campanha)   Custo estimado: P
- Evidência: `src/game/areas.ts:233-238` (`kingSealed`): a fase do rei só abre com a dungeon da área vencida;
  `MapScene.ts:1002-1005` mostra o selo. A dungeon é um mapa de salas com dados e eventos (`dungeon.ts:223-270`).
  Ao cair: "tudo o que você achou ficou lá embaixo" — ouro e XP perdidos (`DungeonScene.ts:780-788`), salvo a Bolsa
  Costurada do Ferreiro (até 45%). O GDD §4 descreve o laço do mundo como "10 fases + área bônus + rei", sem o selo.
  A captura `capturas/telas/map_paisagem.jpg` (modo livre) mostra "DUNGEON · NV 1 ✓", então o selo não foi visto
  num save real.
- Por quê: o caminho principal passa obrigatoriamente por um modo com sorte (dados) e perda total; quem não gosta
  dele não tem rota alternativa até o rei. Perder tudo numa porta obrigatória é punição, não troca.
- Proposta: na derrota, guardar 40% do ouro e 50% do XP da run por padrão (a Bolsa Costurada soma 15% por nível
  em cima disso, até 85%); e o GDD §4 passa a citar o selo da dungeon no laço do mundo.   Dono sugerido: dinamica

### PR-08 — Repetir fase corta o XP para 25%, mas o ouro continua cheio (cultivo fácil e regra incoerente)
- Lente: Recompensa   Camada MDA: mecânica
- Gravidade: S4   Alcance: todas as fases já vencidas   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:4101-4103` reduz o XP a 25% em fase já vencida; `GameScene.ts:4128` paga
  5/15 de conclusão sempre; `GameScene.ts:2029` paga o inimigo sempre. Na dungeon repetida tudo cai a 60%
  (`dungeon.ts:313,317`). Com o Empório de 305 (PR-02), repetir `tallgrass` (16 inimigos, `dados.json`) ≈ 21 de
  ouro por volta compra a loja em ~15 repetições do 1º mundo.
- Por quê: duas regras diferentes para a mesma ação confundem; cultivo cedo esvazia as compras como marco.
- Proposta: em fase já vencida, conclusão paga 1 (rei: 5); abate continua 1. Mostrar "repetição" no resumo da
  vitória.   Dono sugerido: mecanica

### PR-09 — A compra não tem momento próprio: a placa da ovelha (`sign`) nunca aparece
- Lente: Recompensa / Juice   Camada MDA: estética
- Gravidade: S4   Alcance: Empório (7 compras)   Custo estimado: P
- Evidência: cada item tem `sign` ("Béé. (Cai a pele, fica o osso.)" etc., `src/game/upgrades.ts:31,38,…,79`), mas
  nenhum arquivo o lê; `src/scenes/ShopScene.ts:258` escreve sempre "Ehehe... Negócio fechado, forasteiro!".
  O comentário de `upgrades.ts:8-9` diz que a loja é da ovelha que responde por placas; a captura
  `shop_paisagem.jpg` mostra o Mercador falando na lousa.
- Por quê: o texto que torna cada compra única (e conta uma pista da lore, ex.: o Manto "feito da nuvem dele")
  está escrito e perdido. Recompensa genérica.
- Proposta: depois do "Negócio fechado", 1,2 s depois a ovelha morde a lousa (já existe `biteSign`) e a lousa
  mostra `u.sign`. Uma linha em `ShopScene.buy()`.   Dono sugerido: estetica

### PR-10 — Conquista "Bolso Pesado" (100 de ouro de uma vez) premia não gastar
- Lente: Recompensa   Camada MDA: dinâmica
- Gravidade: S4   Alcance: conquistas, Empório   Custo estimado: P
- Evidência: `src/game/achievements.ts:46` — `getCoins() >= 100`. Os itens do Empório custam 25–70; juntar 100 sem
  comprar nada é o contrário do laço "ouro → Empório".
- Por quê: o jogo pede economia e gasto ao mesmo tempo; o novato que guarda para a conquista atrasa as compras
  que o ajudam no mundo 1.
- Proposta: trocar por "Freguês da Ovelha — compre 3 aprimoramentos" (`ownedUpgrades().length >= 3`).   Dono sugerido: dinamica

### PR-11 — O pacote de evidências não mede a economia num save real
- Lente: Playcentric (evidência) / Recompensa   Camada MDA: dinâmica
- Gravidade: S4   Alcance: todas as rodadas de qualidade   Custo estimado: P
- Evidência: as telas de progressão (`capturas/telas/world_paisagem.jpg` "MODO LIVRE · NÍVEL 1",
  `village_paisagem.jpg` "Nível 1 0/60 XP · Ouro: 300", `shop_paisagem.jpg` 300) usam o save do modo livre
  (`src/game/progress.ts:196`, `coins: 300`). `dados.json` não traz ouro por fase; `robos/rel_*.json` não traz ouro
  nem XP e quase nenhuma fase termina (agressivo 1/128). As contas deste relatório tiveram de ser feitas à mão.
- Por quê: sem número medido, não dá para verificar antes/depois de PR-01–PR-08.
- Proposta: em `scripts/qualidade/coletar.cjs`, gravar em `dados.json` um bloco `economia` (por fase: inimigos,
  ouro de conclusão, presentes, XP de 1ª vez; por área: soma e nível esperado ao entrar na dungeon x `rec`) e
  capturar Vila/Empório/Mapa também com um save real de "fim da Pradaria".   Dono sugerido: dinamica

---

## O que está bom (não estragar)

1. **A curva de XP na ordem da lista está bem ajustada**: com o XP de fases e dungeons, o jogador chega a cada
   dungeon 1–2 níveis acima do sugerido (`areas.ts:248`, `progress.ts:430`, `dungeon.ts:307-319`). PR-01 só deve
   trocar *qual* tier cada área recebe, não a fórmula.
2. **Cada aprimoramento tem efeito visível e explicado** na hora em que age: "OSSO TEIMOSO!" com tremida
   (`GameScene.ts:2018-2024`), ouro dobrado do Dente de Ouro, a reserva caindo reta com o Ímã. A descrição de cada um
   em `upgrades.ts` é concreta e curta.
3. **A vitrine do Empório é legível**: preço vermelho quando falta ouro, "COMPRADO" verde, a lousa diz quanto falta
   ("Faltam N", `ShopScene.ts:263`) — ver `shop_paisagem.jpg`.
4. **O Ferreiro é um bom ralo de ouro de longo prazo** (5 trilhas, custo crescente, 3150 no total, `dungeon.ts:165-172`)
   e a Bolsa Costurada já cria uma troca real entre arriscar e guardar.
5. **O selo do rei é comunicado com clareza** no mapa (correntes roxas girando, `MapScene.ts:675-683`) e a mensagem
   diz o nível sugerido e o do jogador (`MapScene.ts:1004`).
