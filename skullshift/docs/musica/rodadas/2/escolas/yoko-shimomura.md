# Escola Yoko Shimomura: estudo (rodada 2, fase 1)

Como arranjos famosos dessa escola (*Street Fighter II*, *Kingdom Hearts*, *Mario & Luigi*) são feitos, e como isso vira ocarina, violão e golpe.
**Fonte** = está no texto citado. **Medido** = contei nas partituras. **Suponho** = leitura minha. Não ouvi nada. Nenhuma melodia alheia foi
transcrita; as progressões citadas servem para entender, **não para usar**. Fontes de ouvido de fã (KHWiki, TheoryTab) estão marcadas com †.
Não repito `ref-melodia.md` e `ref-arranjo.md`: quando a técnica encosta numa de lá, digo o que é novo.

## O que medi nos meus temas (a rodada 1 ainda edita; forja já mudou, boss e versus ainda não: refazer na crítica)

| | boss (81 seções) | versus (7) | forja (46) |
|---|---|---|---|
| Compassos com baixo invertido · seções com `gui` · com `leadAlt` · com `dyn` em rampa | 0 · 0 · 0 · 0 | 0 · 0 · 0 · 0 | 32 · 20 · 42 · 2 |
| Compassos que abrem com nota **fora** do acorde (apojatura de verdade) | 3 de 577 | 0 de 35 | 5 de 298 |
| Tempo cantado em nota longa (3 colcheias ou mais), mediana das seções | 35% | 12% | 51% |

- **Cada rei tem gesto próprio? Seis de dez.** Tubarão, Gnomo, Mercador e Tocha abrem a luta com a coroa (`1 1 2 1`) no compasso 1. Mercador
  e Tocha têm o compasso 1 **idêntico** (`1 1 2 1 5:3 4`) e o mesmo modo. Os outros seis têm gesto deles.
- **A luta canta?** Pouco: `G`, `veneno`, `feitico` e `gorro` têm menos de 20% do canto em nota longa. `asas`, `fio` e `duelo` passam de 50%.
- **A tensão é harmônica?** Nos chefes e no versus, não: baixo sempre na fundamental, quase nenhuma apojatura. Ela vem de volume, levada e golpe.

## As 8 técnicas
Os exemplos são originais, 4/4, e passaram pelo `compile`: somas certas, ocarina entre MIDI 53 e 74, saltos até 9 semitons, sem quintas ou oitavas
paralelas entre baixo e melodia no tempo 1. O tom é o do rei indicado. Nos reis de tom mais alto, confira o teto (Fá5). São demonstração, não trechos para colar.

### 1. Lugar e levada primeiro, melodia depois · *Street Fighter II*
- **Como é feito.** *Fonte*: cada tema parte do país do lutador, imaginado e não copiado [1]; os desenhos do cenário foram o que mais ajudou [2]. Em Blanka
  o ritmo veio logo e a melodia só no fim [1]. Em *Kingdom Hearts*, o compasso também dá o rosto: 3/4 em "Vim and Vigor", 6/8 com 3/4 em "Scherzo di Notte" e 5/4 em "Night of Fate" [3]†.
- **Por que funciona.** *Suponho*: reconhece-se a dança antes da melodia; em 2 compassos já se sabe quem é.
- **Escrever.** Uma célula de baixo por rei (`gui`), que não se repete em outro, mais um gesto da ocarina com um buraco fixo. A coroa entra no compasso 3 ou 7, não no 1.
- **Exemplo** (Mercador, `PHRYG_DOM`, baixo de habanera `3 1 2 2`; `lento`, golpe `X..x..x.`, dyn 0.6), `1 2 7 1`:
  `-:3 5 ^5:2 3:2 | 4:3 3 2:4 | -:3 4 ^7:2 4:2 | 3:2 2 3 1:3 -`
  `gui`: `1:3 5 1':2 5:2 | 2:3 6 2':2 6:2 | 7,:3 4 7:2 4:2 | 1:3 5 1':4`

### 2. Uma nota "errada" de propósito, sempre no mesmo lugar · Blanka, *Street Fighter II*
- **Como é feito.** *Fonte*: a base está em maior e a melodia em menor, com Lá natural e Lá bemol ao mesmo tempo; quem rearranja costuma "corrigir", e a autora diz
  que, corrigida, seria outra música [1]. (Um artigo inverte os papéis [4]; sigo a entrevista.)
- **Por que funciona.** *Suponho*: erro constante deixa de ser erro e vira cara.
- **Escrever.** Acorde `1M` com a 3 menor na ocarina, nota curta, em **um** personagem só. Levada seca (`marcha`, `sincopa`): nota longa do violão a um
  semitom é calada pelo motor. *Medido*: aqui a terça maior soa uma oitava abaixo da menor, então arranha sem apitar.
- **Exemplo** (Troll, `PHRYGIAN`, `marcha`, golpe `X...X.x.`, dyn 0.7), `1M 1M 2 1M`:
  `1:2 3 4 3:2 1:2 | 5:2 3 4 3:1.5 2:0.5 1:2 | 2:2 4 5 6:2 4:2 | 5 4 3 2 1:2 -:2`

### 3. O mesmo tema, uma voz nova por volta · "Sinister Sundown", *Kingdom Hearts*
- **Como é feito.** *Fonte*†: ostinato de colcheias em quintas do começo ao fim. Frase 1 é o tema, e a repetição ganha tímpano; 2 é pergunta e resposta, e a repetição
  ganha caixa; 3 é o tema de novo com **contramelodia grave**; só na 4 entram melodia sincopada e troca de acordes [3].
- **Por que funciona.** *Suponho*: o gancho gruda por repetição e o ouvido recebe uma novidade a cada 4 compassos. Guardar a harmonia faz do B uma virada.
- **Escrever.** Hoje a repetição no chefe só troca levada e põe terças. Novo: `A` (ocarina e ostinato), `A1` (mais golpe), `A2` (mais `lead2` **escrita**, que anda quando a ocarina para). Um ou dois acordes em A, e a andança fica para B.
- **Exemplo, já na volta `A2`** (`PHRYGIAN`, `marcha`, dyn 0.7), `1 1 2 1`:
  `5:3 3 5:2 1':2 | 5 6 5 4 3:2 -:2 | 4:3 5 6:2 2':2 | 1' 7 6 4 5:2 -:2`
  `lead2`: `1:6 3:2 | 1:5 2 1:2 | 2:4 4:4 | 3:5 2 1:2`
  `gui`: `1 1 5 1 1 5 1 5 | 1 1 5 1 1 5 1 5 | 2 2 6 2 2 6 2 6 | 1 1 5 1 1 5 1 5`

### 4. O contracanto de hoje é a melodia de amanhã · "Dearly Beloved", *Kingdom Hearts*
- **Como é feito.** *Fonte*†: o tema tem uma segunda melodia fixa. As versões trocam quem a toca, e em *358/2 Days* a flauta traz a segunda para a frente e o piano fica com a original atrás [3].
- **Por que funciona.** *Suponho*: a melodia "nova" já era conhecida sem ninguém notar. É surpresa e reconhecimento juntos.
- **Escrever.** Diferente da técnica 11 de `ref-melodia` (apresentar cada uma sozinha e depois juntar): aqui as duas nascem juntas e **trocam de papel**. Etapa 0: tema no `lead`, segunda no
  `lead2`. Etapa 2: segunda no `lead`, uma oitava acima, e tema no `gui`. O `gui` acima de MIDI 57 cala os dedos e deixa o baixo; abaixo disso, some o baixo.
- **Exemplo** (`PHRYGIAN`), `1 4 7 1`. Etapa 0 (`sincopa`, 0.65): `1':3 5:3 6:2 | 6:4 4:4 | 7:3 4:3 5:2 | 5:6 -:2`
  com `lead2`: `3:4 1:4 | 1:2 2 4 1:4 | 2:6 -:2 | 3:2 2:2 1:4`
  Etapa 2 (`galope`, 0.9): `3':4 1':4 | 1':2 2' 4' 1':4 | 2':6 -:2 | 3':2 2':2 1':4` com `gui`: `1'':3 5':3 6':2 | 6':4 4':4 | 7':3 4':3 5':2 | 5':6 -:2`

### 5. Melodia que flutua sobre motor que não para · "Lord of the Castle", *Chain of Memories*
- **Como é feito.** *Fonte*†: corridas do piano embaixo, melodia lenta das cordas em semínimas por cima, e os metais repetindo um motivo de 5 notas que lembra o tema da organização [3].
- **Por que funciona.** *Suponho*: velocidade no acompanhamento e canto na melodia dão drama e pressa juntos, e o motivo do vilão fica presente sem mandar.
- **Escrever.** **É o que mais falta nos chefes**: tirar a coroa da ocarina e dá-la ao `gui` grave; a ocarina canta em 2 a 4 colcheias. Em 1 de cada 4 compassos, abra
  com apojatura longa (nota vizinha no tempo forte, que desce). O teste pede 70% dos tempos 1 no acorde: numa seção de 8, no máximo 2.
- **Exemplo** (`PHRYGIAN`, `tremolo` e `rasgueado`, dyn 0.85; apojatura no compasso 4), `1 6 4 5M`: `5:4 3:4 | 1':4 6:4 | 6:3 5 4:4 | 1':2 #7:4 -:2`
  `gui` (coroa): `1 1 2 1 5,:4 | 6, 6, 7, 6, 3:4 | 4, 4, 5, 4, 1:4 | 5, 5, 6, 5, #7,:4`

### 6. Ponte com o baixo descendo de semitom em semitom, e volta por cima · "Lord of the Castle" e "The Grand Finale", *Bowser's Inside Story*
- **Como é feito.** *Fonte*†: na ponte a mão esquerda desce cromática em oitavas e o tímpano cresce; depois de uma chamada de 4 notas, todos voltam **subindo** a escala [3]. Na luta final de *Bowser's Inside Story*, a transcrição mostra
  baixo por graus vizinhos, inversões e sensível no baixo [5].
- **Por que funciona.** *Suponho*: a linha avisa que algo vem, sem precisar de volume; a virada de direção é o refrão.
- **Escrever.** `ref-arranjo` 2 já traz o baixo que desce em seção calma. Novo: fazer isso **na luta**, com a melodia subindo contra ele, `dyn` em rampa, uma vez por forma e logo antes do refrão ou da fúria.
- **Exemplo** (6 compassos, `pedal`, dyn `[0.55, 1]`; baixo Lá, Sol#, Sol, Fá#, Fá, Mi), `1 5M.#7 7m b7o7 6 5M`:
  `5:3 3 1':4 | #2':2 5:6 | 2':2 7:2 4:4 | 1':2 b5:2 3:4 | 1':2 3':2 6:4 | #2':2 #7:2 5:2 -:2`

### 7. Abertura na metade da velocidade, e a luta dobra · "Forze del Male" e "Guardando nel buio", *Kingdom Hearts*
- **Como é feito.** *Fonte*†: introdução curta a 88 e luta a 173; a outra, 77 e 156 [3]. *Medido nos números*: 1,97 e 2,03 vezes, ou seja, o dobro.
- **Por que funciona.** *Suponho*: no dobro exato o pulso não quebra; o mesmo tema parece acordar.
- **Escrever.** O motor não muda andamento no meio. Escreva a `I` do chefe com o gesto do rei em valores dobrados (`respiro`), e depois normal. Hoje as entradas
  são 2 compassos de rasgueado quase iguais. Na apresentação a introdução toca cheia: é o melhor lugar para o gesto.
- **Exemplo** (`PHRYGIAN`, `respiro respiro galope rasgueado`, dyn `[0.4, 1]`), `1 2 1/2 1/5M`:
  `3:4 5:4 | 4:2 3:2 2:4 | 3:2 5:2 4 3 2:2 | 3:2 5:2 6 5 #7:2`

### 8. Laço sem fim: o gancho muda de tom e volta sozinho · "The 13th Struggle" e "The 13th Dilemma", *Kingdom Hearts*
- **Como é feito.** *Fonte*†: a primeira está em Sol menor, passa por Fá menor e Dó menor e volta ao começo, sem conclusão, em laços de 40 compassos. A segunda sai de Ré menor para três
  tons vizinhos sobre o mesmo ostinato [3]. Na entrevista, a energia baixa pede a música mais rápida e desesperada [1].
- **Por que funciona.** *Suponho*: o gancho não cansa porque o chão muda; o fim aberto esconde a emenda.
- **Escrever.** O **mesmo** gesto de 1 compasso desce por tons inteiros (`1 7 6m`, com acidentes) e `5M` devolve. A última seção da forma acaba em `5M`, `2` ou `7`, não no `1`: o tema comum do chefe
  (`A B A C`) já acaba em `7/2`; `versus` e a etapa 2 de **todos** os reis acabam no `1`. No desespero, como o andamento é fixo, divida as notas e encurte a célula (`ref-melodia` 10).
- **Exemplo** (`PHRYGIAN`, `pedal` e `rasgueado`, dyn 0.75), `1 7 6m 5M`:
  `3 4 3 1 5:2 3:2 | 2 3 2 7, 4:2 2:2 | #7, 2 #7, 6, 3:2 #7,:2 | #7,:2 #2:2 5:3 -` (desce a Fá3: em Ferreiro, Lagarto e Troll, uma oitava acima)

## O que levo para a crítica
1. **Gesto**: Tubarão, Gnomo, Mercador e Tocha precisam de 2 compassos só deles; a coroa vai para o baixo (1 e 5).
2. **Canto**: uma seção flutuante por etapa nos chefes; `versus` tem só B e C cantando.
3. **Tensão harmônica**: ponte cromática (6), apojatura (5) e gancho que muda de tom (8), antes de mexer em `dyn`.
4. **Volta com voz nova** (3) e troca de papéis na fúria (4), no lugar de terças em tudo.

**Cuidado com a cópia.** Não usar: baixo ostinato com a sequência do TheoryTab [5], a célula rítmica falada na entrevista de Blanka, nem a melodia de nenhum tema citado. "Coroa" e "martelada" são nossas.
**Ideias que dependem de quem conduz** (meu papel proíbe mexer em modo e andamento): um rei em 3/4, como em [3]; o candidato já citado no plano é o Tubarão.

## Fontes
1. Red Bull Music Academy, entrevista de 2014: daily.redbullmusicacademy.com/2014/09/yoko-shimomura-interview (lida no texto da página)
2. Scrmbl, entrevista: scrmbl.com/post/blending-worlds-with-music-interview-with-composer-yoko-shimomura (lida em trechos)
3. † KHWiki, seção "Composition" de cada faixa (Sinister_Sundown, Dearly_Beloved, Lord_of_the_Castle, Forze_del_Male, Guardando_nel_buio, The_13th_Struggle, The_13th_Dilemma, Scherzo_Di_Notte, Vim_and_Vigor, Night_of_Fate): khwiki.com. Escrita por fãs
4. Lemon e Rietveld, ToDiGRA: todigra.org/index.php/todigra/article/download/1781/1781 (trechos)
5. † TheoryTab, "The Grand Finale": hooktheory.com/theorytab/view/yoko-shimomura/the-grand-finale---bowsers-inside-story. Transcrição de usuário

Procurei e **não** achei análise acadêmica dos temas de chefe nem fonte que ligue *Mario & Luigi* ao tango: a habanera do exemplo 1 é escolha minha. Conferência dos exemplos: `ex.mjs`, na pasta de rascunho `mus/escolas/yoko-shimomura`.
