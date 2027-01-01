# Escola de Nobuo Uematsu: criação (rodada 2)
Voos, Centro e luta final. **Ninguém ouviu nada**: dB e canto-resto são medidos, o efeito no jogador é suposição. As medidas saíram de uma
cópia isolada (commit `cf4c277` mais os meus arquivos), porque outras escolas editavam ao mesmo tempo. "Canto-resto" vale por seção, até 8 compassos.
## O problema dos voos
Em `flight`, todas as etapas do chefe já começavam no máximo (`dyn` 0,94 a 1, duas vozes, cavalgada): não sobrava para onde subir. Em `plane`
era quase igual, e a última etapa passava para o clarinete. O conserto foi **guardar**: cada parte da vida do rei ganha algo que não tinha tocado.

| dB por etapa, `--tenso` | 3 | 4 | 5 | Degraus antes | Degraus agora |
|---|---|---|---|---|---|
| `flight` antes | -26,3 | -25,9 | -25,8 | +0,4 / +0,1 | |
| `flight` agora | -27,3 | -26,5 | -25,5 | | **+0,8 / +1,0** |
| `plane` antes | -27,6 | -27,0 | -26,8 | +0,6 / +0,2 | |
| `plane` agora | -28,5 | -27,3 | -26,2 | | **+1,2 / +1,1** |
Do auge (sem a camada de luta) para a etapa 3 (com ela): `flight` -29,5 para -27,3; `plane` -30,4 para -28,5.
## Mudança grande (5 músicas)
- **`flight:flight`**
  - O rei virou duas seções. `rei` (4 compassos, 5,5 s): fanfarra no **trompete**, guitarras só segurando, e o baixo assina, torto pelo b2.
    `rei2`: a cavalgada volta inteira e sobe até a dominante. É ameaça e depois pancada, 2,1 dB acima.
  - Etapa 4: duelo e duas guitarras. Etapa 5: tom maior, violino dobrando o canto e `duelo2` com a banda inteira.
  - `constelacao` c4 agora é `5M`: a passagem para o chefe, que costuma cair ali, sai da dominante.
- **`flight:plane`**
  - Diabrete: clarinete no grave sobre o baixo que assina. `investida` com uma voz só; `investida2` (etapa 4) com duas.
  - Os **metais** e o violino dobrando só entram na `vitoria`: o trio vira big band na última parte da vida.
  - Nas ondas, `duelo2` tem baixo andando em semínimas.
- **`centro:finale`**: cada um com a sua voz. Hex (A e T) no **violoncelo**, Ossian (H e H2) na **ocarina**. Seção nova `H2` no lugar de `B`, que é
  comum ao mundo: a memória em menor, cortada no c7 pela queda de Hex (`5 4 3 7,`), e a dominante devolve o maior de H. A resposta
  de verdade fica para a luta. O fim de T agora desce, para ligar com H2.
- **`final`**
  - HX com baixo escrito no ritmo do motivo de Hex. CO, o respiro, na **ocarina**.
  - HX, FU e TR com resposta nova na volta ímpar: antes a melodia era igual em toda volta.
  - DU e XX em rampa: XX vai de 0,62 a 0,94 e entrega a volta do tema maior.
- **`flight:stormflight`**: pizzicato no lugar da guitarra limpa; bateria e peso entram mais tarde. A melodia não mudou.
## Retoque
- **Assinatura dos cinco voos**: `1 1 1 | 5, 5, 5, | 7,` em 3+3+2, o ritmo do motivo virado para o chão, nos 4 primeiros compassos das ondas. Cada banda
  com o seu baixo: palheta (`flight`), acústico (`plane`, `skyroute`), violoncelo (`stormflight`), fagote (`duskflight`, com b7).
- **`skyroute`** A c4: `5M` em vez de `5`. É onde a etapa do auge costuma entrar.
- **`duskflight`**: cordas de fundo mais baixas (`vel` 44).
## Não mexi
- Motivos, tons, modos e andamentos. Decolagens, `gloria`, `lua`, `incendio`, `labareda`, `vitoria`, `aurora`, `hino`, `TR2` e `TR3`: notas iguais.
- `centro`, `stairs`, `mausoleum`, `doors`, `library`, `dark`: já têm sete cantores diferentes e silêncio. Testei `mausoleum` sem o pizzicato no
  baixo: U e V melhoravam, mas B caía para -3,9. Voltei ao que era.
- `flight` sem fase (o tema base): não achei onde toca no jogo.
## Canto-resto (limite -4)
| Pior seção | Antes | Agora |
|---|---|---|
| `centro:finale` | -4,1 (T) | +0,8 (H2) |
| `flight:stormflight` | -4,3 (Z2) | -3,8 (A, volta ímpar) |
| `flight:duskflight` | -4,0 (eclipse) | -3,8 (eclipse) |
| `flight:flight`, normal | -2,8 | -3,8 (`rei`); na luta, -1,1 antes e -2,1 agora |
| `flight:plane`, normal | -2,4 | -3,3 (`duelo`); na luta, -0,7 antes e -1,6 agora |
| `final`, na luta | -2,2 (HX) | -2,2 (HX); CO caiu de 1,4 para -1,8 |
Na `vitoria` o número cai (1,7 para -0,5), mas o violino que dobra o canto é contado como resto.
Pico máximo: 0,29 (`plane`). `skyroute`, `stormflight` e `duskflight` mantêm a subida: a etapa 3 mudou no máximo 0,2 dB.
## Para quem verificar
1. **Entrada do rei em `flight`**: os 4 primeiros compassos ficam perto do volume do auge; antes a pancada vinha na hora. É escolha de arranjo e
   contraria um pouco a queixa antiga. Se o dono achar fraca: `rei` com `dyn` 0.8 (a cavalgada volta, e o baixo escrito se ouve menos).
2. O baixo em Lá contra o Si bemol do trompete, no `rei`, é de propósito (b2 sobre pedal). O mesmo atrito existe no Diabrete.
3. Não achei, de memória, trecho de música conhecida nas melodias novas (H2 e as três voltas ímpares). Não fiz busca automática.
## Pedidos
- **Motor**: uma seção tocada uma vez só na entrada da etapa (`turn`, a mudança E da rodada 1). Hoje a troca corta a frase em qualquer par de
  compassos, e só consigo preparar a chegada nos cortes mais prováveis.
- **Volumes**: rodar `mesa.cjs --volumes` no fim. No trecho forte, `flight:flight` e `plane` subiram 0,7 a 0,8 dB.
## Testes
`tsc --noEmit` limpo. `ensemble`, `score` e `music`: 98 de 98, no repositório e na cópia isolada.
