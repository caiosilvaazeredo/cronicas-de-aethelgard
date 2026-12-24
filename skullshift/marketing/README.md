# Material de divulgação (Steam)

- `trailer/` — trailer de ~90 s, 1920×1080 a 60 fps, em português (`_pt_`) e inglês (`_en_`).
  Os arquivos `_leve` são uma cópia mais comprimida (cabem no GitHub); os originais (≈120 MB) não entram no repositório.
- `steam/` — cápsulas nos tamanhos da loja (header, small, main, vertical, library, hero, logo, fundo da página).
- `steam/screenshots/` — 14 capturas de gameplay em 1920×1080, sem texto por cima.
- `tools/` — como tudo foi gerado (com `npx vite --port 5173` no ar):
  - `rec.cjs` grava o jogo quadro a quadro (relógio falso de 16 ms, captura 2560×1440); `clips.cjs <cena...>` são as cenas ensaiadas; `final.sh` grava todas.
  - `cards.html` + `cards.cjs`/`chips.cjs`: cartelas de título e avatar (PT/EN) na fonte do jogo.
  - `audio.cjs` grava a música do próprio jogo em tempo real.
  - `build.py pt|en` monta o trailer com ffmpeg. `caps.html` + `caps.cjs` geram as cápsulas.

## Trailer v2 (sem spoilers)
- `trailer/skullshift_trailer_v2_pt_*` e `_v2_en_*`: ~51 s, sem a tela inicial e sem a luta final; o Xamã aparece como
  "um amigo na nuvem" (cena do resgate). Cortes mais curtos. A versão em inglês foi gravada com o jogo em inglês (`?lang=en`).
- Os trailers da primeira versão continuam na pasta (mostram a luta final: não usar na loja).
- `tools/build2.py pt|en <início do contra>` monta a v2; `clips.cjs rescue` grava a cena do resgate.
- As gravações usam uma cópia congelada do projeto servida em outra porta (`BASE=http://localhost:5174`), porque o
  servidor de desenvolvimento recarrega a página quando arquivos mudam.

## Regravar a v2 com o jogo atual
- `cd tools && node regravar.cjs` faz tudo de uma vez, em Windows, macOS ou Linux: sobe uma cópia congelada do jogo
  na porta 5174, grava a música, as 21 cenas da v2 em PT e EN, gera as cartelas e monta os dois trailers.
- Precisa de Node 18+, ffmpeg e Python 3 no PATH, dos sprites importados (`scripts/import-assets.sh`) e das fontes
  (`scripts/build-font.py`). Na primeira vez ele instala o Playwright no projeto sem mudar o `package.json`
  (`npm i --no-save playwright`) e baixa o Chromium dele.
- Saída: `tools/out/skullshift_trailer_v2_{pt,en}_1080p60.mp4` (cheio) e `trailer/skullshift_trailer_v3_{pt,en}_1080p60_leve.mp4`
  (comprimido), mais `tools/out/relatorio.txt` com o número de quadros de cada cena e as que deram aviso.
- `--cenas parry,versus` regrava só essas; `--so-montar` só monta de novo; `--contra N` muda o quadro em que começa
  o contra-ataque na cena `parry` (padrão 105); `--paralelo N` muda quantos navegadores gravam juntos (padrão 3).
- As cartelas (`cards.html`, `caps.html`) agora acham fontes e sprites por caminho relativo, então funcionam fora desta máquina.

## Trailer v4 e trailer 2 (dezembro de 2026)
- `trailer/skullshift_trailer_v4_{pt,en}_1080p60_leve.mp4` (~103 s): troca o navio do começo pelas Copas das Árvores,
  muito mais transformação (cadeia caveira → gnoll → tubarão → goblin, tubarão na Maré Alta, asas e aranha no Castelo
  nas Nuvens, gnomo nos Cogumelos), luta inteira contra o Rei Gnoll, três voos sem a plaquinha de instruções, o bloco
  novo da **Oficina de fases** (editor, partida com goblin alado e baú, hub com mundos) e o Empório com o **Mercador**.
- `trailer/skullshift_trailer2_{pt,en}_1080p60_leve.mp4` (~67 s): regravado com o jogo atual (sem texto por cima de
  texto: a fala do Xamã espera o título sumir e as cenas de transformação não mostram balões) e com a frase
  "CRIE AS SUAS FASES." e duas cenas da Oficina antes da logo.
- Como refazer (com uma cópia congelada do jogo em `BASE`, porta 5174):
  `node gravar_tudo.cjs` grava as cenas dos dois trailers em PT e EN; `node cards_v4.cjs` gera as cartelas do Mercador
  e da Oficina; `node audio4.cjs [porta]` e `node audio3.cjs [porta]` gravam as trilhas; `python3 build4.py pt|en` e
  `python3 trailer2.py pt|en` montam (o cheio vai para `tools/out/`, fora do git; o `_leve` para `trailer/`).
- Nas cenas, `hush()` (clips.cjs) cala falas e balões e as cenas começam depois da frase de abertura da fase.
