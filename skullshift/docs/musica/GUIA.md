# Guia de composição da trilha

**Cada música tem o seu conjunto** (`src/game/ensembles.ts`, com as tabelas em `src/game/conjuntos/`): grupo regional, orquestra, jazz, banda, metal melódico, piano sozinho.
A partitura é escrita a duas vozes, `lead` (o canto, escrito na região da ocarina) e violão; `vestir` (`ensemble.ts`) entrega o canto,
o acompanhamento, o baixo e as respostas (`gui`) aos instrumentos e acrescenta cama, guitarras de peso e percussão conforme o `dyn`
do trecho. Os desenhos de percussão estão em `beats.ts`, os instrumentos e ganhos em `instruments.ts`, e o acerto de volume entre
músicas em `volumes.ts` (gerado por `mesa.cjs --volumes`). O menu não passa por isso: é sempre ocarina e violão.

A escrita a duas vozes segue um **dueto de ocarina e violão clássico** (mais o golpe no tampo), como
a tela inicial, que o dono do jogo aprovou. Referências de espírito (nunca copiar melodias): dança da
tempestade em roda, flamenco de deserto, Tárrega e Villa-Lobos no violão, aventura de fantasia.
O formato está comentado no topo de `src/game/score.ts`; leia o arquivo inteiro antes de compor.

## O que o dono pediu
- Sem agudos estridentes: melodia entre Fá3 e Fá5 (MIDI 53 a 77), centro de gravidade perto de Dó4–Lá4.
- Nada repetitivo nem genérico: melodias que cantam, com cara própria em cada fase.
- As fases de voo estavam anticlimáticas: precisam decolar, crescer e explodir no chefe.

## Como fazer uma melodia que fica
1. **Motivo**: 1 ou 2 compassos com ritmo reconhecível. Ele volta, sobe um grau, inverte, encurta.
   Uma frase é pergunta (4 compassos, para no 5 ou no 2) e resposta (4 compassos, resolve no 1).
2. **Contorno**: um ponto mais alto por frase, uma vez só, depois do meio. Salto grande é seguido de
   passo na direção contrária. Tempo forte em nota do acorde; as de passagem, no fraco.
3. **Respiro**: no fim da frase, nota longa ou pausa: o violão responde ali.
4. **Ritmo**: misture 0.5, 1, 1.5, 2, 3. Colcheias sem fim soam como exercício. Use `^` com parcimônia.
5. **Forma**: pelo menos 3 seções de 8 compassos (A tema, B contraste: outra região, outro acorde de
   partida, outra levada; C ponte ou só violão), com volta de 60 s ou mais por fase. A repetição de A
   traz mudança (2ª voz em terças, outra levada).
6. **Harmonia**: fuja do 1-4-5 o tempo todo. b7, b6, b2, 5M para puxar, inversão do ritmo harmônico
   (`1/4`) antes da cadência.
7. **Dinâmica**: `dyn` conta a história. Uma seção em 0.3 faz a de 0.9 parecer enorme.

## O jeito de cada fase (`levels`)
Para cada id em `src/game/themes/niveis.ts` (COVER), leia a fase em `src/game/level.ts` (nome, intro,
mecânica: fuga, casa escura, água, tiro, quebra-cabeça) e dê um jeito próprio: pelo menos UMA seção
nova com melodia escrita só para ela, mais tom, andamento, forma e levadas que contem aquela fase. O
motivo do mundo tem de continuar reconhecível. Fase de fuga ou tiro: galope, pedal, rasgueado. Fase
escura: respiro, lento, melodia rara. Quebra-cabeça: leve, não pode cansar em 5 minutos. Vila e loja
(`vila`, `emporio`): sossego.

## Recursos do motor
- **Acordes**: `7M`, `9`, `o` (diminuto), `sus`; baixo que não é a fundamental com ponto: `1.3`, `5M.#7`;
  pedal de verdade: `1.1 b7.1 4.1`. Baixo que anda por grau é metade da emoção do violão clássico.
- **`gui`**: voz escrita do violão (mesma escrita do `lead`). Cala a levada na região dela. Serve para responder
  à ocarina no respiro, solo de violão, baixo andando.
- **`leadAlt`**: melodia das voltas ímpares. Mesma cabeça (c1-2), cauda nova. **`formAlt`**: outra ordem das
  seções nas voltas ímpares, com o mesmo total de compassos (só sem etapas).
- **`dyn: [0.3, 0.9]`**: a seção cresce (ou morre) em vez de ficar parada.
- O tocador (`src/game/band.ts`) já liga as notas da melodia que se encostam, vibra nas longas (mais de 0,4 s) e
  põe sala. Pausa (`-`) é respiração de verdade: sem ela tudo sai ligado.

- Chefe e `final`: a introdução toca cheia na apresentação do rei e a etapa 0 sempre abre no compasso 1. A camada tensa
  (luta, fuga) segue o `dyn`; abaixo de 0.5 só marca o 1. A calma (conversa, pausa) deixa no ar as notas longas da melodia.
- Uma fase de correr dura uns 40 s e um voo sem chefe, 34 s: o melhor tem de tocar antes disso.

## Ferramentas
- `node scripts/musica/analisar.mjs <tema>`: resumo de todas as fases e avisos.
- `node scripts/musica/analisar.mjs <tema> <fase> --notas`: as notas de cada compasso.
- `node scripts/musica/analisar.mjs <tema> <fase> --wav <pasta de rascunho>/x.wav`: grava com o
  mesmo tocador do jogo e mede o volume por seção. Direto, com mais opções (`--tenso`, `--calmo`,
  `--segundos N`, `--seco`; serve para o `menu`): `node scripts/musica/gravar.cjs <tema> <fase|-> <x.wav>`.
- `npx vitest run src/game/score.test.ts -t "tema <tema>"`: o contrato (regiões, apoio, fases cobertas).

## Recursos de conjunto (rodada 2)
- `leadIn`, `secondIn`, `soloIn`, `compIn`: troca de instrumento por seção (nome da seção -> instrumento); a oitava do cantor de uma seção é a que serve àquela seção.
- `gui` grave (até MIDI 52) vai ao baixo quando o conjunto não tem `solo`, ou quando `soloIn` daquela seção aponta para o próprio baixo; a cavalgada dele espera.
- `corte: true` na seção: percussão, cama, guitarra de peso e camada de tensão calam. Levada `silencio`: só o que estiver escrito.
- Guitarra de peso toca sempre a fundamental do acorde, mesmo com baixo invertido.
- `mesa.cjs` conta segunda voz, dobra e resposta que conduz sozinha como canto.
