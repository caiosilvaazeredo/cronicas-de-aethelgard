# Critérios da validação das fases (artística e narrativa)

Lido por todos os agentes de `.claude/agents/fases-*.md`. Cada agente olha só a sua parte, mas
todos seguem as mesmas regras de severidade e o mesmo formato de achado.

## O que cada fase tem para ser julgada

- `validacao/dossie/<id>.md`: nome, área, introdução, placas, falas (beats.ts), capítulo (lore.ts),
  inimigos, enfeites e mecânicas de cada cenário. Gerado por `scripts/validar/capturar.cjs`.
- `validacao/capturas/<id>/c0_entrada.jpg` (primeiros segundos, com título e falas) e
  `c1.jpg`, `c2.jpg`... (um por cenário, herói no meio do cenário). Abra as imagens com Read.
- O código: `src/game/level.ts` (fases, fundos em `areaBackdrop`, `skyBackground`, `water`,
  enfeites em `addDeco`), `src/game/sea.ts` (navio, mastro, casco, farol), `src/game/speech.ts`
  (balões), `src/data/beats.ts` e `src/data/lore.ts` (história), `src/game/areas.ts` (mundos).

## Regras do jogo (não são opinião)

1. **Estética Tiny Swords**: pixel art com contorno escuro (`#1d1a2b`/`#10223a`), cores chapadas e
   saturadas, luz de cima. Arte desenhada em código deve parecer do mesmo pacote. Se não dá para
   chegar perto, preferir recolor de um sprite existente ou algo mais simples (não forçar).
2. **Tudo encosta em alguma coisa**: prédio, árvore, torre, poste e personagem têm base num chão,
   numa plataforma, numa camada de fundo ou na linha do horizonte. Nada flutua sem motivo
   (exceção: o que é mágico de propósito, como ilhas no céu, e mesmo assim com base desenhada).
3. **Fundo não compete com o primeiro plano**: silhuetas de parallax mais claras/azuladas e menos
   contrastadas que o chão jogável; nada semitransparente que deixe ver nuvens "através" de árvores.
4. **Texto legível e inteiro**: nada sobreposto (balão x título x placa x HUD), nada cortado na borda,
   em português e em inglês (o inglês costuma ser mais longo).
5. **Lore** (HANDOFF.md): só Ossian (a caveira) e o Xamã Hex conversam na história; exceção são falas
   de chefes durante a luta. O Xamã é gentil e escorrega nas palavras; cada rei é um selo da prisão
   dele (pistas sutis, nunca explícitas). As memórias seguem lore.ts (casa azul perto do mar, irmã
   com medo do escuro, Vila da Ponte, Feira das Lanternas, alguém de roxo na ponte, água gelada).
6. **Cada fase ensina uma ideia**: a introdução e a placa explicam a mecânica que o cenário cobra,
   em palavras do jogo; o primeiro contato com a mecânica é seguro.
7. **Bichos no lugar certo**: cada mundo tem a sua fauna (Maré: tubarões, peixe-bomba, tartarugas;
   Pradaria: gnolls, porcos, ursos; Lagoa: lagartos, cobras, tartarugas; Minas: goblins, ladrões,
   trolls; Céu de Brasa: diabretes, abelhas de brasa...). Bicho fora do mundo é achado.

## Severidade

- **bloqueia**: impede entender ou jogar (texto ilegível em cima de outro, objeto que esconde o
  caminho, fala que contradiz a lore de forma explícita, erro do jogo nas capturas).
- **grave**: o jogador nota na hora e parece defeito (prédio/árvore flutuando, arte de outro estilo,
  texto cortado, fala de personagem que não deveria falar).
- **médio**: estranho para quem presta atenção (parallax sem chão, cor destoando, placa que não
  explica bem, ritmo de falas ruim).
- **leve**: polimento.

## Formato do achado (obrigatório)

Cada agente grava `validacao/achados/<nome-do-agente>.md` com uma lista assim:

```
### [grave] deck c2 — Vela do mastro é um retângulo listrado chapado
- Onde: validacao/capturas/deck/c2.jpg (canto direito) | código: src/game/sea.ts drawMast
- O que se vê: ...
- Por que é problema: regra 1 (estética) ...
- Sugestão: ...
```

Um achado por problema, do mais grave para o mais leve. Se o mesmo problema aparece em várias
fases, um achado só com a lista de fases. Não invente: só o que dá para ver na captura ou ler no
dossiê/código. Se não houver nada na sua parte, escreva "Sem achados" e o que foi conferido.
