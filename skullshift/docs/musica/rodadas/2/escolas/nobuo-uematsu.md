# Escola de Nobuo Uematsu: estudo (rodada 2, fase 1)
Mira: arranjos de jogos clássicos e famosos, aqui os de *Final Fantasy* (FF I a VII). **[F]** = está na fonte; **[F†]** = só vi no resumo da busca,
não na página; **[M]** = medido por mim nas partituras; **[S]** = suposição minha. Não ouvi nenhuma música, e nenhuma melodia alheia foi transcrita.
Os exemplos são originais e passaram pelo `compile` (script no fim). Não repito o que `ref-melodia.md` e `ref-arranjo.md` já ensinam: baixo por grau,
cadência b6-b7-1, tema plantado aos pedaços, célula apertada, duas melodias juntas.

## Retrato dos meus temas hoje [M]
| | flight + voos | reino | centro | final |
|---|---|---|---|---|
| Seções escritas | 57 | 27 | 18 | 13 |
| Com `gui` / `leadAlt` / `dyn` em rampa | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Acordes invertidos, de todos | 0 de 392 | 0 de 220 | 0 de 152 | 0 de 108 |
| Dominante que resolve no 1 / que engana no 6 (dentro da seção) | 9 / 1 | 8 / 0 | 15 / 4 | 10 / 1 |
| Seções que terminam em 2 compassos ou mais de dominante | 0 | 2 | 3 | 3 |

Motivos e formas já são fortes. O que falta é o **violão com papel próprio** e a **chegada preparada**: `gui`, `leadAlt`, rampa e baixo invertido ainda não aparecem aqui.
## As 8 técnicas
### 1. O baixo assina antes da melodia · temas de batalha de FF
- **Por que funciona.** [F†] Quase todos os temas de batalha da série dividem a mesma linha de baixo e abrem com as mesmas notas [1]. A levada de
  batalha é estudada como ritmo que empurra para a frente [2]; o 3+3+2 aparece em temas de chefe de FF VI [3†]. [S] Em um compasso o jogador sabe que é luta,
  antes de haver melodia; ela entra por cima de um chão já aprendido.
- **Escrever.** `gui` grave de 1 compasso, com ritmo próprio, igual em todos; a ocarina fica muda 1 compasso e entra com anacruse. Mesmo `gui` na abertura
  da família toda (os 5 voos; as etapas do chefe). Os acordes andam por cima do baixo parado (`6.1`). Não copiar a linha de baixo famosa: a nossa é outra.
- **Exemplo** (`AEOLIAN`):
```
chords: '1 1 6.1 1', lead: '-:8 | -:5 1 3 4 | 6:3 5 3:4 | 5:3 4 3:2 1:2'
gui: '1:1.5 1:0.5 4 3 1:1.5 1:0.5 7, 2 | 1:1.5 1:0.5 4 3 1:1.5 1:0.5 7, 2 | 1:1.5 1:0.5 4 3 1:1.5 1:0.5 7, 2 | 1:1.5 1:0.5 4 3 1:1.5 1:0.5 7, 2', groove: ["marcha","marcha","sincopa","sincopa"], golpe: 'X..x..x.', dyn: 0.7
```
### 2. Temas aparentados, não só um tema repetido · FF IV a VI
- **Por que funciona.** [F] Anatone acha cinco maneiras de ligar o tema principal a um personagem, entre elas a rede de motivos, a mistura de temas e o tema
  principal duplo; e nota que os temas de personagem são **na maioria não transformados**: o sentido vem do parentesco [4]. Atkinson chama isso de "famílias
  temáticas" em FF IX [5]. [S] Parentesco dá unidade sem cansar, porque o ouvido não recebe a mesma frase.
- **Escrever.** O tema novo herda **uma** coisa do antigo: o ritmo da cabeça ou os intervalos virados ao contrário. Aqui o motivo dos voos (`1:3 5:3 1':2`, sobe)
  desce com o mesmo ritmo: serve ao `reino`, a corte que usa as mesmas asas do lado contrário.
- **Exemplo** (`DORIAN`):
```
chords: '4 7.2 2 5M/1', lead: "1':3 4:3 1:2 | 7,:1.5 1:1.5 4:5 | 6:3 5 4 2:3 | #7,:3 2 1:4", groove: 'marcha', dyn: 0.5
```
### 3. Cabeça de um tema, cauda do outro · mistura de temas, FF IV a VI
- **Por que funciona.** [F] A mistura é uma das cinco técnicas de Anatone [4]. [S] Conta um encontro em uma frase só, sem exigir duas vozes: é a versão
  em sequência das "duas melodias juntas" da rodada 1.
- **Escrever.** 2 compassos de cada motivo, com ritmo intacto, e um acorde comum na emenda. Só onde a história une os dois. Aqui o voo termina na memória
  (`5, 1 2 3 5`): candidato a fecho do `final` ou do voo noturno. Com a tônica da ocarina abaixo de Lá#3, o `5,` sai da região.
- **Exemplo** (`HARMONIC`, tônica Ré):
```
chords: '1 5M.7 1 5M7/1', lead: "1:3 5:3 1':2 | 2':1.5 1':1.5 5:5 | 5, 1 2 3:3 5:2 | 2:2 4 7, 1:4", groove: 'arpejo', dyn: 0.55
```
### 4. Melodia intacta, chão trocado · tema de Terra e de Locke, FF VI
- **Por que funciona.** [F] O tema de Terra volta em "Metamorphosis" só com a parte A e harmonia diminuta no lugar da menor; em outra faixa a frase vem
  inteira e depois é encurtada e levada em sequência [6]. O de Locke volta em menor, no oboé, com ar de luto [7]. [S] O jogador reconhece e sente que algo mudou.
- **Escrever.** Não mexa em nota nem duração (isso era o item 6 da rodada 1). Troque só acordes, baixo, levada e `dyn`. Procure acordes em que a mesma nota
  vire 3ª, 5ª ou 7ª. Uso: a 2ª aparição do tema numa fase, não a 1ª. Abaixo, a cabeça da corte do `reino`, que é nossa.
- **Exemplo** (`DORIAN`):
```
chords: 'b6M7M 5m7 4m7 2m7', lead: "1:1.5 2:0.5 3:2 5:3 4:1 | 4:1.5 3:0.5 2:2 7,:4 | 1:1.5 2:0.5 3:2 1':3 7:1 | 6:2 5:1 6:1 4:4"
gui: 'b6,:8 | 5,:8 | 4:8 | 2:8', groove: 'lento', dyn: 0.28
```
### 5. Arpejo de abertura e eco · Prelude, FF I
- **Por que funciona.** [F] No NES o arpejo imitava harpa com dois canais, um atrasado de propósito para dar eco; com poucos canais, o arpejo também
  sugeria os acordes [8]. A peça foi de arpejo a duas vozes para arranjo melódico nos jogos seguintes [9]. [S] É o portal da série: avisa onde você está.
- **Escrever.** `gui` em colcheias com três papéis: baixo, miolo que quase não muda e **nota de cima que canta** (aqui 5' 6' 4' 3'). `groove: 'respiro'`. O eco é
  `lead2` com a mesma nota meio compasso depois, só na ponta das frases. Serve a `intro` e decolagem. **Evite** o arpejo que sobe e desce várias oitavas em
  linha reta: isso já é reconhecível como a peça original.
- **Exemplo** (`AEOLIAN`):
```
chords: '1 4.1 5M7.1 1', lead: '-:8 | -:8 | 5:3 -:5 | 3:3 -:3 1:2'
lead2: '-:8 | -:8 | -:4 5:2 -:2 | -:4 3:2 -:2', gui: "1 5 1' 5 5' 1' 3' 1' | 1 6 1' 6 6' 1' 4' 1' | 1 5 #7 5 4' #7 2' #7 | 1 5 1' 5 3' 1' 5 3", groove: 'respiro', dyn: [0.2,0.35]
```
### 6. Blocos opostos costurados · One-Winged Angel, FF VII; Dancing Mad, FF VI
- **Por que funciona.** [F] A primeira foi escrita em 3 ou 4 frases por dia, durante duas a três semanas, e depois montada [10], como um quebra-cabeça [11]. A segunda
  tem quatro movimentos em cerca de 18 minutos [8], e um texto de fã aponta o tema do vilão em contracanto no 3º [12]. [S] O susto do corte prende;
  o que evita a colcha de retalhos é algo que passa de um bloco ao outro.
- **Escrever.** Mude **três** coisas de uma vez (levada, `dyn`, tamanho das notas) e mantenha **uma**: a última nota do bloco é a primeira do seguinte, com outro
  acorde embaixo (aqui o 5: fundamental do `5M`, terça do `3`). Um fio do motivo principal em cada bloco. Serve ao `final` e ao `rei` dos voos.
- **Exemplo** (`AEOLIAN`), bloco feroz e, colado nele, bloco largo:
```
chords: '1 4 b2M 5M', lead: "1 1 5 1 3:2 1:2 | 6 6 1' 6 4:2 6:2 | b2':3 1' 6:4 | #7:2 2':2 5:4", groove: ["pedal","pedal","rasgueado","rasgueado"], dyn: 0.8
// bloco seguinte
chords: '3 7.2 6 5m.7', lead: '5:5 3 5:2 | 4:4 2:4 | 3:5 4 6:2 | 5:6 -:2', groove: 'arpejo', dyn: 0.35
```
### 7. Vozes que entram até a chegada · tema de Aerith, FF VII
- **Por que funciona.** [F] Começa com uma flauta só; entra o oboé em contraponto, depois as cordas por baixo, o piano, o crescendo e os metais no auge; no fim
  sobra a flauta de novo [13]. [S] O auge é grande porque cada entrada foi guardada. Para nós: ocarina, violão, 2ª ocarina, rasgueado e golpe, **um por vez**.
- **Escrever.** Antes do refrão, 4 compassos presos no baixo 5 (`1.5`, `4.5`), `dyn` em rampa, 2ª ocarina só no 3º, e a nota mais alta **só depois** da barra de
  chegada. Nos voos (34 s sem chefe) use 2 compassos. Depois do auge, uma frase com uma voz só.
- **Exemplo** (`AEOLIAN`, com a chegada no 5º compasso):
```
chords: '5M 1.5 4.5 5M7 1', lead: "2:4 #7,:4 | 3:2 1:2 5:4 | 4 6 4:2 6:2 1':2 | 2' #7 5 #7 2':2 4':2 | 3':2 5':2 1':4"
lead2: "-:8 | -:8 | 1:4 4:4 | 2:4 5:2 #7:2 | 1':2 3':2 5:4", groove: ["pedal","pedal","pedal","pedal","rasgueado"], dyn: [0.35,1]
```
### 8. Adiar o fim e depois fechar de verdade · One-Winged Angel; Mysterious Thing (Final Fantasy Legend II)
- **Por que funciona.** [F†] O capítulo de Tate lê a primeira como uma cadência completa adiada [14]. [F] Na segunda, um blog de análise mostra a dominante indo a
  um 6 com a tônica no baixo, engano suave, e a cadência forte guardada para o fim [15]. [S] No laço, o engano manda seguir e a cadência dá o descanso.
- **Escrever.** Duas vezes a mesma chegada: `5sus/5M 6`, depois `5sus/5M 1`. No `5sus` a melodia segura o 1 que já era nota do acorde anterior e desce para o `#7`.
  Engano no meio da forma; a cadência inteira só na última seção. No laço curto de voo, feche uma vez.
- **Exemplo** (`AEOLIAN`):
```
chords: '4 5sus/5M 6 4 5sus/5M 1', lead: "6:3 5 4:2 1:2 | 1:4 #7,:4 | 1:2 3 5 1':4 | 4':3 3' 2' 1' 6 1' | 1':4 #7:4 | 1':6 -:2", groove: ["arpejo","lento"], dyn: 0.5
```
## Avisos do motor, medidos nos exemplos [M]
- **Baixo que desce pode pular para cima.** O baixo do acorde é dobrado para MIDI 40 a 52. Com tônica Lá (`root` 45), `1 5m.7 4.6 5M` sai Lá2 Sol2 Fá2 **Mi3**.
  Para descer até o Mi grave, escreva em `gui`: `1:8 | 7,:8 | 6,:8 | 5,:8`. Confira sempre a linha compilada, em qualquer tema.
- Melodia grave pode empurrar nota do acorde para baixo do baixo escrito (vi num `5M` de rascunho). Hoje, no tempo 1, a nota mais grave não é a fundamental em 5 de 420 compassos do `reino` e 4 de 96 do `final`.
- O tom de cada exemplo cabe na ocarina (MIDI 55 a 76); transposto, confira de novo.
## Onde eu usaria primeiro (a confirmar na crítica)
1. Assinatura de baixo comum aos voos e às etapas do chefe (1). 2. Chegada preparada antes de `auge`, `gloria` e `TR` (7). 3. Segunda aparição do tema com chão
trocado em `reino` e `centro` (4). 4. Um engano antes do fecho real no `final` (8). Arpejo (5) e mistura (3): uma vez cada, para continuarem especiais.

## Fontes
1. † TV Tropes, página do compositor (fãs): tvtropes.org/pmwiki/pmwiki.php/Music/NobuoUematsu · **3.** † TV Tropes, compassos raros: tvtropes.org/pmwiki/pmwiki.php/UncommonTime/VideoGames
2. Mitchell, capítulo 3 do livro *The Music of Nobuo Uematsu in the Final Fantasy Series* (2022), **só o resumo**: doi.org/10.1386/9781789385540_3 · **5.** Atkinson, capítulo 5 do mesmo livro, **só o resumo**: doi.org/10.1386/9781789385540_5
4. Anatone, "Leitmotivic Strategies", *Music Theory Spectrum*, 2023, **só o resumo**: doi.org/10.1093/mts/mtad009
6. Blog All Things Incidental, tema de Terra: allthingsincidental.blogspot.com/2011/07/analysis-of-final-fantasy-vi-playable_25.html
7. LibreTexts, *Music Appreciation*, 14.05 (Uematsu e FF VI): human.libretexts.org
8. The Line of Best Fit: thelineofbestfit.com/features/articles/nobuo-uematsu-music-final-fantasy · 9. Wikipedia, Music of the Final Fantasy series. 11. Wikipedia, One-Winged Angel (cita a Polygon).
**10.** Kotaku: kotaku.com/ff7-nobuo-uematsu-sephiroth-one-winged-angel-1851331511 · 12. Texto de fã, 2009, republicado: gamrconnect.vgchartz.com/thread/97339/final-fantasy-vis-dancing-mad-a-critical-analysis/
13. Classic FM: classicfm.com/composers/uematsu/aeriths-theme-final-fantasy/ · 14. † Tate, capítulo 2 do mesmo livro; o resumo oficial só confirma a análise schenkeriana: doi.org/10.1386/9781789385540_2
15. Evan Davis: musicanalysiswithevan.blogspot.com/2023/11/uematsus-prettiest-progression.html
As páginas vieram por resumo automático; os capítulos e o artigo, só pelo resumo. Conferência: `node /tmp/claude-0/s/541257890113/scratchpad/mus/escolas/nobuo-uematsu/testar.mjs`.
