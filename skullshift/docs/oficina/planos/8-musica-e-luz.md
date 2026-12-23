# Item 8 — Música e luz por fase

**Objetivo:** o criador escolhe a trilha de uma área do jogo e um filtro de luz (dia, entardecer, noite).
Sem escolha, a fase da Oficina toca a trilha de sempre (`mare`, variação `maker`) e fica de dia — como hoje.

## O que já existe
- `playMusic(track, variant)` (`src/game/music.ts`): trilhas por área (`mare`…`centro`), variação por id de fase.
  GameScene escolhe em `create` (~linha 430); a fase da Oficina cai em `mare:maker`.
- Noite do voo (`GameScene`, fim de `setupShmup`): véu `0x0b1030` a 0,55 + 40 estrelas piscando + lua. Serve de modelo.

## Dados (contrato pronto)
- `Editable.props.music?: string` — id de `MAKER_MUSIC` (`src/editor/mood.ts`: 10 trilhas de área, texto = nome da área,
  já traduzido). Desconhecido → ausente.
- `Editable.props.light?: 'dusk' | 'night'` — `LIGHTS` com cor/opacidade/estrelas (`dusk` 0xff7a3a a 0,2; `night` 0x0b1030
  a 0,5 + estrelas). `day` não é guardado (é o padrão).
- Os dois estão em `PROP_KEYS` (vão no SKS1; `mountMaker` limpa). **Não** pedem nova prova (`gameplayKey` ignora).
- `levelMood(def)` → `{ music?, light }` para o jogo ler de `LEVELS[i]` já limpo.

## Onde muda
### oficina-editor (`src/editor/editor.ts`)
- `renderProps` (todas as fases, não só Oficina): seletor `Música` = "Da área (padrão)" + `MAKER_MUSIC` (`tr(text)`), e
  seletor `Luz` = `LIGHT_KINDS` (Dia/Entardecer/Noite). Gravar com `setProp('music', saneMusic(v))` / `setProp('light', saneLight(v))`.
- Botão `▶` ao lado da música: `playMusic(id as Track, 'maker')` para ouvir (e `stopMusic` ao fechar o editor, se ele já faz).
- Prévia: véu da luz por cima do mapa do editor (mesma cor/opacidade de `LIGHTS`), desligável junto com a prévia.
### oficina-jogo (`src/scenes/GameScene.ts`)
- Trilha: no `create`, antes da escolha padrão: `const mood = levelMood(def)`; em modo história, fora de voo/vila/dungeon,
  `mood.music` → `playMusic(mood.music as Track, def.id)`. Chefe continua trocando para `boss`.
- Luz: `mood.light !== 'day'` → retângulo `LIGHTS[light].color/alpha` com `setScrollFactor(0)` cobrindo a tela, profundidade
  acima do cenário e dos lutadores (`DEPTH.fx + 1`, abaixo do HUD que é outra cena); `stars` → as estrelas do voo
  (extrair `nightSky()` reaproveitado pelo voo). Retrato/tela dividida: cobrir a câmera inteira.
### oficina-hub
- Nada (opcional depois: ícone 🌙 no cartão).

## Textos novos do jogo (PT-BR)
Nenhum (nomes das trilhas = nomes das áreas, já traduzidos; o editor é ferramenta: "Música", "Luz", "Dia", "Entardecer",
"Noite", "Da área (padrão)" ficam em PT).

## Testes
- Feito: `src/test/sane.test.ts` (trilha/luz limpas, ida e volta pela fase), `src/editor/bag.test.ts` (`levelMood`),
  `src/maker/store.test.ts` (não pedem prova).
- E2E: escolher "Forja Vulcânica" + Noite → testar → captura escura com estrelas.

## Conferir na tela
Fase de dia, entardecer e noite (1280×720 e 1080×1920); HUD legível por cima do véu.
