# Rodada 1: família `idiomas`

Fotos em `validacao/responsivo/rodada-1-idiomas/capturas/<tela>__<aparelho>__<de|ja>.jpg`, só em `cel-deitado` (844×390) e `cel-em-pe` (390×844).
Os outros 9 idiomas foram conferidos **só pelo código**: larguras calculadas com as fontes de cada idioma (`public/fonts`), sem foto. "un." = px do jogo; o resto é px de CSS.
Sem medida por falha do auditor (não do jogo): `placa`, `derrota`, `botoes` e `emporio` em alemão, em pé.

**Textos em português nas fotos que NÃO são defeito**: o próprio roteiro (`scripts/responsivo/telas.cjs:20-36`) escreve frases inventadas em `aviso_placa`, `derrota`, `faixa`, `vitoria_vs` (subtítulo),
`vila_fala` e `dungeon_dados`. O editor em português também fica fora. Os que são defeito estão em IDI-04.

**Letras graves (abaixo de 9 px)**: deitado, pt-BR 286, alemão 341, japonês 330; em pé, 209, 226 e 239. O aumento vem quase todo do IDI-01.

### IDI-01 — O encaixe automático encolhe a letra mesmo com espaço sobrando
**Gravidade** S1 · **Onde** todo texto de uma linha, em 10 idiomas; em todos os aparelhos, inclusive no computador.
**Evidência** `historia__cel-deitado__de`: ÜBERSPRINGEN com 5,9 px num botão com folga dos dois lados. `coop_historia` 5,9 a 6,1. `vitoria_vs__cel-em-pe__de`: WIEDERHOLUNG com 4,3.
Listas ficam com linhas de tamanhos diferentes: em `botoes__cel-deitado__de`, "Springen" e "Nehmen" são bem menores que "Links"; em `config_1`, "Helligkeit" é menor que "Vollbild".
**Causa** `src/i18n/index.ts`, `hookText`: a referência é a largura da palavra **em português** (× 1,12), não a do botão. Palavra curta em português vira letra miúda, com piso de 58%. Passado o piso, o texto vaza.
O piso não olha a tela: uma letra de 12 px feita com `fpx()` volta a 7. **Sem isto, as correções das outras famílias só valem em português.**
`SettingsScene.ts` já desvia do problema nas abas, com `noTr` e largura da caixa: é o modelo a seguir.
**Proposta**
1. Criar em `i18n/index.ts` `boxTr(t, larg)`: guarda a largura da caixa no texto. Com ela, o gancho só encolhe se `largura > larg`, e usa `larg / largura`, sem o 1,12.
2. Usar em `pillButton` (`w - 28`, no lugar do `fitInto` de APA-09, para não encolher duas vezes), botões de toque (`1,6 × r`, `touch.ts:300`), linhas de Configurações, Trocar botões, Poderes, pausa, legendas do Como jogar e bandeja de controles.
3. Sem caixa informada: piso = `max(base × 0,58, min(base, 11 / cssScale()))`. Conferir nas fotos o que passar a vazar e dar caixa a ele.
4. Listas: a menor escala entre as linhas vale para todas.
5. `GameScene.ts:1093` chama `setFontSize` depois de `setText` e perde o encaixe: trocar a ordem.

### IDI-02 — Japonês e chinês: frase de abertura não quebra a linha e sai da tela
**Gravidade** S1 · **Onde** abertura de fase e placa da Oficina; pior em pé **(só pelo código)**.
**Evidência** Em pé, a 40 un., 38 das 96 aberturas em japonês e 6 em chinês passam dos 1280 un. da tela. A mais longa tem 46 letras (~1840 un.): some quase um terço. Deitado, 9 em japonês passam do limite de 1000, mas cabem na tela.
A foto `faixa` não mostra, porque usa frase inventada em português, que tem espaços.
**Causa** `UIScene.ts:228` e `:282` chamam `setWordWrapWidth` depois do texto pronto. A quebra por letra (`cjkWrap`) só é instalada dentro de `setText`, quando a largura já existe; sem ela o Phaser procura espaços e não acha.
**Proposta** Interceptar também `setWordWrapWidth` em `hookText`: instalar `cjkWrap` e depois chamar o original. Teste em `i18n-runtime.test.ts`: texto japonês de 46 letras com a largura dada depois sai em 2 linhas ou mais.

### IDI-03 — "APAGAR MESMO?" vaza do botão em 7 idiomas
**Gravidade** S2 · **Onde** `saves` com um save preenchido, após tocar em APAGAR **(só pelo código; a foto só tem saves vazios)**.
**Evidência** Botão de 220 un. em pé e 250 deitado. Já encolhido pelo gancho: es, fr, de e it 233; ru 255; pl e tr 265. Em pé vazam os sete; deitado, ru, pl e tr.
**Causa** `SlotsScene.ts:199` e `:209`; tradução longa.
**Proposta** Trocar `APAGAR MESMO?` por: en `ERASE?` · es `¿BORRAR?` · fr `EFFACER ?` · de `LÖSCHEN?` · it `CANCELLARE?` · pl `USUNĄĆ?` · tr `SİLİNSİN Mİ?` · ru `УДАЛИТЬ?` · ja `消去する？` · zh-CN `删除？`.
Todos ficam com até 173 un. e cabem com a letra cheia. O vermelho do botão já marca o perigo.

### IDI-04 — Palavras em português no meio da tela traduzida
**Gravidade** S2 · **Onde** `poderes`, `mapa_mare`, `mapa_prologo`, `botoes`, em 10 idiomas (em pt-PT o texto é o mesmo ou quase).
**Evidência** `poderes`: "JOGADOR 1 · 0/3". `mapa_mare`: "GEZEITENINSELN · LIVRE" e "潮の島々 · LIVRE". `botoes`: "W / ↑ / ESPAÇO".
**Causa**
- JOGADOR: `LoadoutScene.ts:166` põe em maiúsculas antes de traduzir, e os moldes com {0} diferenciam maiúsculas (`initI18n`, `new RegExp` sem `i`).
- LIVRE: a chave é `" · LIVRE"`, mas `tr()` corta no ` · ` e procura `LIVRE`, que não existe (`MapScene.ts:966`).
- ESPAÇO: `RemapScene.ts:202` usa `keyName(c)` sem `tr()`, num texto `noTr`.
**Proposta** `tr(defaultName(pi)).toUpperCase()`; `tr(' · LIVRE')` montado à parte, com o nome da área também por `tr()`; `tr(keyName(c))`. Ao dar `i` aos moldes, rodar `i18n-runtime.test.ts`: o ramo `allUp` já prevê maiúsculas.

### IDI-05 — Japonês: a ordem da frase sai trocada no painel do mundo
**Gravidade** S2 · **Onde** `mundo`, os dois aparelhos; vale para toda tradução que começa por outra palavra.
**Evidência** `mundo__cel-deitado__ja`: "クリアしたステージ 最初の本当の王国。… · 0/10（目標：10ステージ）". O rótulo "fases vencidas" foi parar antes da descrição da área.
**Causa** `one()` testa o molde `{0}/{1} fases vencidas (meta: {2} fases)` no texto inteiro (`WorldScene.ts:432-434`), e {0} engole "descrição · 0". Em alemão não se nota, porque a ordem é a mesma.
**Proposta** Em `one()`, recusar o molde quando um pedaço capturado contém ` · ` ou ` — ` e o molde não contém: `tr()` corta nesses sinais e traduz cada parte. Teste com a frase acima.

### IDI-06 — Botões que não cabem nem com o encaixe certo: versões curtas
**Gravidade** S2 · **Onde** alemão, russo, polonês e turco.
**Evidência** Letra que caberia com IDI-01 pronto (base 26 un.), na coluna "cabe".

| Chave | Idioma: hoje (cabe) | Versão curta |
|---|---|---|
| `PULAR` e `PULAR ▶▶` | de ÜBERSPRINGEN (19) · ru ПРОПУСТИТЬ (18) | de `SKIP` · ru `ПРОПУСК` |
| `RESTAURAR PADRÃO` | de STANDARD WIEDERHERSTELLEN (20) · ru СБРОСИТЬ НАСТРОЙКИ (21) · pl PRZYWRÓĆ DOMYŚLNE (23) | de `ZURÜCKSETZEN` · ru `СБРОС` · pl `DOMYŚLNE` |
| `PRÓXIMA FASE` | ru СЛЕДУЮЩИЙ УРОВЕНЬ (20) | `СЛЕД. УРОВЕНЬ` |
| `PRÓXIMA RODADA` | ru СЛЕДУЮЩИЙ РАУНД (22) | `СЛЕД. РАУНД` |
| `REVER  ▶` | ru ПЕРЕСМОТРЕТЬ (23) | `ПОВТОР  ▶` |
| `REPLAY ⟲` | de WIEDERHOLUNG (23) | `REPLAY ⟲` |
| `CRÉDITOS` | tr EMEĞİ GEÇENLER (18) | `YAPIMCILAR` |
| `SALVAR FOTO` | tr FOTOĞRAFI KAYDET (18) | `FOTO KAYDET` |

Mudar só estas chaves em maiúsculas. `ПРОПУСК ▶▶` ainda pede um encaixe leve (175 un. em 172). INSTALAR em pl e ru cabe com 20 a 21: manter.

### IDI-07 — Botões de jogar com nome comprido demais para o círculo
**Gravidade** S2 · **Onde** controles de toque; pior no versus e no coop deitados.
**Evidência** `coop_partida__cel-deitado`: DECK com 5,5 e ガード com 5,1. `vila__cel-deitado__de`: BENUTZEN miúdo no círculo.
**Causa** `touch.ts:300-305`: letra de 0,42 × r, e o gancho ainda encolhe pela palavra em português ("DEF" tem 3 letras). DECK, ガード, NIMM e SPRUNG cabem inteiros; só precisam do IDI-01.
**Proposta** Caixa de `1,6 × r` (IDI-01) e nomes novos onde nem assim cabem com a letra cheia:
- `PULA`: ru `ПРЫГ`
- `TIRO`: ru `ОГОНЬ` · es `FUEGO` · pl `OGIEŃ`
- `USAR`: ru `ЖМИ` · de `AKTION` · fr `ACTION`
- Sem mudança, porque cabem com 22 a 24 de 26: ja `ジャンプ` e `ショット`, tr `KULLAN`, pt-PT `APANHA`.

`actionKey()` usa os mesmos nomes nas placas ([ПРЫГ]). A dica do voo de EXP-04 cita TIRO: a tradução dela tem de usar o nome novo.

### IDI-08 — As placas reescritas precisam de limite por idioma
**Gravidade** S2 · **Onde** 83 placas das fases e do coop conferidas; aparece quando a letra crescer (EXP-05).
**Evidência** EXP-05 fixa 3 linhas de até 21 letras. Traduções atuais acima disso (de 83): fr 51, de 50, es 45, it 42, en 38, pl 33, ru 29, tr 24. A pior linha russa tem 57 letras: 726 un. com a letra de 22, mais da metade da tela.
Em japonês e chinês a letra ocupa o dobro: 21 letras dariam 460 un.
**Causa** Quebras de linha escritas à mão em cada tradução, sem limite nem teste; `level.ts:4876` não quebra sozinho.
**Proposta** Traduzir as frases novas já no limite: **21 letras por linha; 12 em ja e zh-CN; 3 linhas**. Rede de segurança em `addSign`: largura máxima de 300 un. com quebra automática (depende de IDI-02).
Teste novo em `locales.test.ts` que lê as placas de `LEVELS` e cobra o limite nos 12 idiomas.

### IDI-09 — Frase nova sem tradução passa despercebida
**Gravidade** S2 · **Onde** todas as frases que EXP, HUD, MEN, MOD e MUN mandam trocar.
**Evidência** `locales.test.ts` só confere espaços {n}, vazios e quebras. Hoje os dicionários estão completos: faltam 2 chaves (`AD ←→` e `IDIOMA · LANGUAGE`) em 9 idiomas, ambas inofensivas. A rodada vai trocar mais de cem frases.
**Causa** O português é a chave: mudar uma vírgula apaga a tradução nos outros idiomas, e a tela volta ao português sem erro.
**Proposta** Teste: todo idioma, menos pt-PT, tem as mesmas chaves de `en.json` (com as 2 exceções). Teste: toda placa, abertura, dica e regra exportada tem chave em `en.json`. Depois da rodada, `ALL=1 node scripts/i18n/check.cjs de` e `ja` devem dar zero sem tradução.
Em pt-PT, acrescentar só as frases que mudam ("PEGAR" vira "APANHAR", "PULAR" vira "SALTAR").

### IDI-10 — Japonês e chinês: palavra em letra latina é cortada no meio
**Gravidade** S3 · **Onde** textos com quebra de linha que tenham nome, tecla ou número.
**Evidência** `vila_fala__cel-em-pe__ja` mostra o corte com a frase de teste: "a s / ua defesa". Com texto real, o mesmo acontece a "Enter", "SKULLSHIFT" ou "[SHIFT]" no fim da linha.
**Causa** `cjkWrap` anda letra a letra e só protege a pontuação. Também deixa 「 e （ sozinhos no fim da linha.
**Proposta** Quebrar por blocos: `para.match(/[A-Za-zÀ-ÿ0-9%+\-\[\]]+|./gu)`. Bloco maior que a linha inteira continua cortado por letra. Abertura (「『（【) nunca fica no fim da linha.

### IDI-11 — Japonês e chinês: títulos e botões com letra fina
**Gravidade** S3 · **Onde** todas as telas em ja; zh-CN **(só pelo código)**.
**Evidência** `titulo`, `pausa` e `mundo__cel-deitado__ja`: a fonte do aparelho sai em peso normal, ao lado de botões e contornos grossos. Com contorno e menos de 9 px (`mundo`, nomes das áreas; `placa`), os traços se fecham.
Até o nome SKULLSHIFT do título perde a letra do jogo. A fonte do teste não é a de um celular real: conferir num aparelho.
**Causa** `LANGS` com `display: ''` e nenhum `fontStyle`.
**Proposta** Em ja e zh-CN, `fontStyle: 'bold'` nos textos que usam `FONT`, no próprio gancho. Mínimo de 12 px também nas etiquetas (11 é pouco para kanji). Carregar `lilita-one.woff2` só para o título SKULLSHIFT.

### IDI-12 — Linhas de ajuda e bandeja que estouram fora do português
**Gravidade** S2 · **Onde** `comojogar_gestos`, `foto`, `controles`, `config_0`.
**Evidência**
- `comojogar_gestos` em alemão, nos dois aparelhos: "2 Finger oder rechte Taste: decken" e o rodapé saem do painel; em pé, saem da tela (até 395 de 390). A frase some com EXP-10: a tradução nova deve ter **até 24 letras** (`Zweiter Finger: decken`).
- `foto__cel-em-pe__de`: "◀ ZURÜCK" cortado (até 392). É o HUD-04; os botões novos devem usar IDI-01.
- `controles__ja`: "コントローラー1" com 4,9 e "ジェスチャー／マウス" com 5,2 na bandeja (`ControlsScene.ts:321`, 15 un.).
- `config_0__cel-em-pe__ja`: a ajuda do "ドクロのひと言" encosta na borda do painel.
**Proposta** Na bandeja: `Controle 1` → ja `パッド1`, `Controle 2` → ja `パッド2`; `Gestos/Mouse` → ja `指／マウス`; letra `fpx(15, 11)` com caixa de 140 un. Na ajuda de Configurações a quebra já usa `pw - 60` (`SettingsScene.ts:273`), mas `cjkWrap` deixa a pontuação passar da largura: descontar uma letra do limite.

## Ordem sugerida
IDI-01 e IDI-02 primeiro (um arquivo, `i18n/index.ts`), antes de as outras famílias mudarem letras. Depois IDI-09, para o teste acusar cada frase nova. As traduções curtas ficam por último.

## O que está bom
- As abas de Configurações já se ajustam à caixa: "BARRIEREFREIHEIT" e "アクセシビリティ" cabem.
- Descrições e falas quebram bem em alemão, sem palavra cortada; o texto da história mantém o tamanho.
- Oficina (HTML) em alemão e japonês: botões crescem com o texto e descem de linha sem vazar.
- Diário em alemão: as três páginas cabem, apesar dos textos longos (o tamanho da letra é MUN-04).
