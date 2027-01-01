# Modo Coop — "O Elo Partido": história (v1.1)

Documento do `coop-roteirista`. Segue `GDD-COOP.md` (seção 3, regras de cânone). Texto jogável em
`src/data/coop.ts` (falas por fase no formato de `beats.ts`, capítulos, chefe, final, balões de dupla).

## 1. Premissa

Na noite em que a caveira acorda nas Ilhas da Maré, o céu da fronteira faz *crec* e cai um **elo de corrente**,
quente, entre o reino dos goblins e o dos gnomos. Dois sentinelas de castigo, um de cada lado, agarram o elo ao
mesmo tempo. Ele **pesa como pedra na mão de um só e fica leve na mão dos dois**. E, desde que ele caiu, quem
derruba um bicho fica com a cara dele, e essa cara pode ser jogada para o outro.

Sem saber o que é, a dupla decide levar o elo "para alguém que saiba". O elo esquenta e esfria conforme o caminho
e puxa para o meio da ilha, onde o céu é mais escuro.

Ninguém explica nada. O jogador do modo história reconhece: é um pedaço das correntes que partem no mapa do mundo.

## 2. Personagens jogáveis

| | **Pico** (P1, azul) | **Bolota** (P2, vermelho) |
|---|---|---|
| Quem é | Goblin batedor de lança, sentinela da mina. Recolor de `goblin`. | Gnoma de funda, sentinela da vila. Recolor/variação de `gnome`. |
| Voz | Fala de "tu", rápido, exagerado, se gaba e se arrepende na mesma frase. | Fala de "você", precisa, desconfiada, **conta tudo** (dívidas, passos, quantas vezes). |
| O que quer (no começo) | Levar o elo ao Rei Goblin e ganhar "uma tocha só minha". | Levar o elo ao Rei Gnomo e ganhar "uma cadeira na mesa das contas". |
| O que precisa | Aprender que voltar por alguém não é fraqueza ("goblin não volta" → "goblin volta"). | Aprender a deixar uma conta em aberto: amizade não fecha no zero. |
| Na mecânica | Lança curta: abre caminho, prende a atenção do troll de frente. | Bolota à distância: cobre de longe, bate nas costas, conta o tempo do passe. |

A briga é o charme: os dois discordam de tudo, menos de quando o outro está em perigo.

## 3. Arco em 3 atos (v1, ~15 min)

**Ato 1 — Rivais (intro + `coop_1` A Toca da Fronteira).** Briga pelo elo; descobrem o peso "um x dois". Na toca
aprendem, falando, as três coisas da fase: o **passe de forma** ("e se eu jogar isso pra tu?"), o **degrau**
("sobe na minha cabeça, uma vez, estou contando") e o **reanimar**. No fim, a regra que vai ser paga depois:
Pico: *"Goblin não volta pra buscar ninguém."* Bolota: *"Gnomo volta. E você me deve uma."*

**Ato 2 — Dupla de mentira, dupla de verdade (`coop_2` O Vau da Maré, `coop_3` A Mata das Teias).** No vau, um
segura o portão e o outro passa; o passe sob a maré vira orgulho ("somos bons nisso, não conta pra ninguém").
Os planos secretos aparecem: os dois reis querem o elo. Antes da mata, confissão mútua e um combinado: ninguém leva
escondido, porque o elo "não fica leve na mão de rei nenhum, só na nossa". Na mata, a aranha troca de lado várias
vezes; quem fica para trás é preso num casulo e manda o outro ir na frente — **ele volta**
(Pico: "regra nova da mina: goblin volta"; Bolota: "gnomo volta, lembra?"; v1.4).
No alto da mata, a única aparição do Xamã: **de longe**, do outro lado da ilha, uma figura roxa com uma caveira
pequena ao lado.
Bolota vê; Pico prefere não ter visto. Ninguém fala com eles.
Entre a mata e o vau, a fenda (`coop_4`, v1.4): uma mina goblin velha e escura. Pico enfim acha "uma tocha só minha" e
a divide: "eu no claro e tu no escuro não presta".

**Ato 3 — Só passa um (`coop_boss` O Troll do Vau).** A ponte do Vau Fundo caiu; o troll cobra pedágio: "uma
coisa brilhante, ou um de vocês; só passa um". A dupla recusa: "passa os dois ou não passa ninguém". A luta é a
tese em forma de regra: o troll defende a frente, então um prende a atenção e o outro bate nas costas, e trocam.
O troll, vencido: "Dois que não largam um do outro. Troll nunca viu. Passa."

## 4. Preparação e pagamento

| Preparação | Pagamento |
|---|---|
| Intro: o elo é pedra para um, leve para dois. | Final: Bolota faz Pico segurar sozinho para provar; ele grita "pedra!"; devolvem juntos. |
| `coop_1`: "Goblin não volta pra buscar ninguém." | `coop_3`: Pico volta pelo casulo: "regra nova: goblin volta". Reanimar repete isso (balão "Goblin volta, lembra?"). |
| `coop_1`/`coop_2`: Bolota conta dívidas ("você me deve uma", "anotei"). | Final: "Você me deve três, eu te devo três. Quites. ...Começa do zero?" / "Do zero. Junto." |
| `coop_2`: "dizem que o troll cobra pedágio". | `coop_boss`: o pedágio é "só passa um", e a mecânica do chefe exige os dois. |
| Intro: "o céu fez CREC". | Final: outro estalo longe; o elo treme e aponta o meio. |
| `coop_2`: o elo puxa para o meio, "onde o céu é mais escuro". | Final: "ele quer voltar para o lugar dele; o lugar dele é no meio". Gancho. |

## 5. Ludonarrativa: "precisar do outro"

- O elo leve para dois é a mecânica da dupla vista de dentro: vidas da dupla, osso-balão, degrau, ponto que só os
  dois passam. Não existe "o dono do elo", como não existe dono da forma: **a forma é da dupla** (pilar C2).
- O passe de forma é apresentado como descoberta dos personagens, não como tutorial de sistema.
- Reanimar tem fala curta de quem levanta o outro; cair juntos tem fala de "ninguém culpa ninguém" (pilar C3).
- O chefe diz em voz alta a regra contrária ao modo ("só passa um") e perde para ela.

## 6. Como cruza com a história de Ossian sem contradizer

- **Tempo**: começa na noite do prólogo e corre durante Ilhas da Maré e Pradaria dos Ossos. O estalo do final
  coincide, sem dizer qual, com um rei caindo no jogo principal; o primeiro estalo (a queda do elo) fica sem
  explicação de propósito.
- **Lugar**: a fronteira entre goblins e gnomos, terra que o jogo principal não mostra. Os reis Goblin e Gnomo são
  só citados como desejos dos personagens; não aparecem nem mudam de destino.
- **Xamã Hex**: aparece uma vez, de longe, sem falar (cena `'v'` em `coop_3`, cenário 3). **Ossian** é a "caveira
  pequena" ao lado dele, sem fala.
- **Geografia da visão (decisão da v1.1, ressalva R1)**: a fronteira goblin/gnomo fica a leste no mapa do mundo
  (Minas, Bosque), e Ossian, nos mundos 1 e 2, anda a oeste (Maré, Pradaria). Por isso a legenda diz
  **"do outro lado da ilha"**: do alto da mata, a dupla enxerga a ilha de ponta a ponta, e a figura roxa e a
  caveira são dois pontinhos lá no oeste. Não usamos "no meio da ilha": o meio é o Santuário, aonde Ossian só chega
  no fim, e o elo já "aponta para o meio" (misturar os dois daria a entender que Ossian está onde o elo quer ir).
  Não apostamos na leitura "é outro Ossian": o `lore.ts` só fala de Ossians que vieram **antes**, e mostrar outro
  ao lado do Xamã ao mesmo tempo inventaria cânone. Ainda assim o coop nunca diz o nome da caveira (Bolota vê "um
  esqueleto andando", Pico "não viu nada"), então quem conhece os nomes riscados na caverna pode desconfiar à
  vontade; a leitura oficial é Ossian.
- **Gênero**: Pico é goblin (masculino); Bolota é **gnoma** (feminino), como na tela da dupla ("Gnoma de funda") e
  nas falas ("sozinha", "presa", "tonta"). "Gnomo volta" e "gnomo tapa" são falas sobre o povo, não sobre ela.
- **O que nunca se diz**: que os reis são selos; o que o elo é; por que o elo dá formas (no jogo principal o dom é
  "emprestado" pelo Xamã — o coop deixa no ar que a mágica vazou junto com o elo, coerente com o segredo, sem
  confirmá-lo). Nada de memórias de Ossian, Vila da Ponte, Feira das Lanternas, ponte das memórias ou finais.
- **O que o jogador do modo história ganha**: o elo, o céu escuro no meio e o estalo são pistas que ele já sabe ler;
  quem só jogou o coop fica com um mistério gentil.

## 7. Final da v1 e gancho

Do outro lado do vau, outro estalo distante; o elo treme e passa a apontar reto para o meio da ilha. Bolota faz o
teste (Pico segura sozinho: pedra), e os dois concluem que o elo não é de rei nenhum, "quer voltar para o lugar
dele". Quites, recomeçam a conta do zero, juntos. **Gancho**: a continuação (fica para depois no GDD) leva a dupla
em direção ao Santuário, sempre por outro caminho que o de Ossian, e termina antes da revelação do jogo principal.

## 8. Onde está cada texto (`src/data/coop.ts`)

| Export | Uso |
|---|---|
| `COOP_INTRO` | Abertura do modo, antes do mapa (primeira vez). |
| `COOP_CHAPTERS[id]` | Tela antes de cada fase (`title`, `blurb` para o mapa, 4 falas). |
| `COOP_BEATS[id]` | Falas dentro das fases `[cenário, 'p'\|'b'\|'d'\|'v', texto]`, cenários 0–3. `'v'` = legenda de visão de longe (o artista põe a figura roxa e a caveira pequena no horizonte). |
| `COOP_BOSS` | Falas do troll e da dupla: `intro`, `phase2`, `phase3` (partes da barra), `defeat`. |
| `COOP_ENDING` | Cena final + gancho. |
| `COOP_REVIVE`, `COOP_PASS`, `COOP_WIPE`, `COOP_WAIT` | Balões curtos de dupla (reanimar, receber forma, cair juntos, aviso de puxar). Escolha pelo `rng` do jogo. |
| `COOP_ONLINE_LINES` | Opcional, coop online: `start` (fala da dupla no começo), `drop[quem ficou]` (o amigo caiu da conexão), `back[quem ficou]` (o amigo voltou). O elo "pesa" quando o outro some: mesma regra do um x dois, sem mecânica nova. |
| `COOP_SPEAKER_NAME`, `COOP_BEAT_SPEAKER`, `COOP_LEVEL_IDS` | Nomes e mapeamentos. |

Falas com ~90 letras no máximo, PT-BR, passam por `tr()` na hora de mostrar (tradução no fechamento).
