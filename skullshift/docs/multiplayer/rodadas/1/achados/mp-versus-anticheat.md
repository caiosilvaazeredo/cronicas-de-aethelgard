# Rodada 1 — anti-trapaça do Versus online (mp-versus-anticheat)

Fiz uma leitura de código, sem rodar o jogo. Não há capturas em `validacao/multiplayer/`, então a evidência vem do código e dos testes existentes (`src/net/*.test.ts`, `lockstep.fuzz.test.ts`).

## Modelo de ameaças (STRIDE simples, P2P lockstep, sem servidor)

O jogo usa lockstep com atraso de comando. Cada aparelho simula a partida inteira e só os comandos vão pela rede. Por isso quem edita memória ou velocidade só altera **a própria tela**: o jogo do outro continua honesto e os resumos divergem. As ameaças que sobram estão listadas abaixo.

| Ameaça | Tipo STRIDE | Já há defesa? | Achado |
|---|---|---|---|
| Editar memória ou velocidade do próprio cliente | Tampering | sim, parcial: resumo a cada 30 quadros; o relógio não adianta porque cada passo espera os comandos dos dois | AC-05 |
| Comandos impossíveis (bits, níveis de movimento, taxa) | Tampering | **sim**: `bits & 0xffff`, nível -8 barrado, `sane()`, horizonte | (bom) |
| Espiar o comando do outro rodando atrás, ou "lag switch" | Info disclosure / DoS | não | AC-07, AC-08 |
| Desconectar ao perder (ragequit) | Repudiation | não: sair e cair dão a mesma mensagem | AC-01, AC-02 |
| Forjar resultado ou resumo | Spoofing / Tampering | parcial | AC-04, AC-06 |
| Reiniciar a partida no meio (quem criou a sala) | Tampering | não | AC-03 |
| Escolher a semente | Tampering | não | AC-09 |
| Versão diferente ou cliente com regras alteradas | Tampering | parcial: `GAME_BUILD` | AC-10 |
| Abusar de convites e salas | DoS / Elevation | sim, parcial: regras do banco | AC-11 |
| Inundar mensagens de controle ou trocar o nome | DoS / Spoofing | parcial | AC-12 |

---

### AC-01 — Quem perde e sai (ou força um desync) tira o vencedor da tela de vitória
- Lente: Justiça / PENS (competência)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: toda partida online terminada   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `src/scenes/GameScene.ts:3845-3852`. O `end()` só confere `isActive` e `this.net === net`; não confere `this.ended`. Depois da vitória, se o perdedor aperta SAIR (`UIScene.ts:1176` → `leaveOnline`, que manda `bye`), o vencedor vê "O AMIGO SAIU" e, 2,8 s depois, volta ao menu. Perde a faixa de vitória, o REPLAY e a tabela. Um resumo forjado (AC-04) faz o mesmo com "CONEXÃO PERDIDA".
- Por quê: a recompensa do vencedor some justo por ação de quem perdeu. É o incentivo errado: sair depressa "apaga" a derrota na tela do outro.
- Proposta: no `end()`, se `this.ended`, não sair de cena. Trocar o botão REVANCHE por um aviso pequeno, "o amigo saiu", e deixar SAIR e REPLAY. Ignorar `onDesync` depois de `ended`.   Dono sugerido: dinamica (`mp-melhoria-versus`)

### AC-02 — Ragequit sem consequência e indistinguível de queda de rede
- Lente: Justiça / Nielsen (status do sistema)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: toda partida online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `src/net/match.ts:114-116` ('bye') e `peer.ts` (fechou ou caiu) chamam o mesmo `peerGone()`. Em `GameScene.ts:3851` os dois viram "O AMIGO SAIU / a partida terminou", sem vencedor.
- Por quê: quem fica não sabe se o outro desistiu ou se a rede caiu. Quem desiste foge da derrota sem deixar marca.
- Proposta: `peerGone(reason: 'bye' | 'drop')`. Com `bye` no meio da partida, mostrar "<nome> DESISTIU — vitória sua (W.O.)" e chamar `victory()` local para quem ficou. A vitória conta só na série local, não há ranking. Com `drop`, mostrar "a conexão caiu — partida sem vencedor". Nada de punição além disso.   Dono sugerido: dinamica

### AC-03 — Quem criou a sala pode reiniciar a partida no meio ("reset ao perder")
- Lente: Justiça   Camada MDA: mecânica
- Gravidade: S3   Alcance: toda partida online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `src/net/match.ts:104-108`. O convidado aceita `start` a qualquer momento (só confere `seat === 1` e `saneStart`). `src/net/online.ts:30-35` então começa uma cena nova. Um cliente alterado de quem criou a sala manda `start` quando está perdendo e a partida recomeça para os dois. Testes: `match.test.ts:146-158` cobrem só campos estragados, não o momento.
- Por quê: anula a partida sem parecer desistência.
- Proposta: fase da sala em `OnlineMatch`: `'lobby' | 'playing' | 'ended'`. O convidado só aceita `start` em `lobby`, ou em `ended` depois de ter pedido revanche (`wantRematch && peerWantsRematch`). A cena avisa `ended` quando chama `victory()`. Fora disso, ignorar. Teste de unidade novo em `match.test.ts`.   Dono sugerido: mecanica

### AC-04 — Resumo forjado aborta a partida com a mensagem errada
- Lente: Nielsen (mensagens de erro)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: toda partida online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `src/net/lockstep.ts:150-154`. O `sums` do outro entra direto em `peerSums`, e qualquer valor diferente dispara `onDesync` no quadro 30k seguinte. Em `GameScene.ts:3852`, isso vira "CONEXÃO PERDIDA / os dois jogos ficaram diferentes". É um ragequit disfarçado de defeito de rede, e um desync de verdade (bug) recebe o mesmo rótulo.
- Por quê: não dá para saber de que lado foi a trapaça (os dois lados são iguais no P2P), mas dá para tratar a partida como **anulada** e dizer isso com clareza.
- Proposta: título "PARTIDA ANULADA", subtítulo "os dois jogos ficaram diferentes — ninguém vence". Guardar no log local (`netEvents`) o quadro e o `detail` do último resumo bom, para achar bugs reais. Não tentar culpar ninguém.   Dono sugerido: dinamica

### AC-05 — O resumo não cobre o estado escondido que uma edição de memória mexeria
- Lente: Integridade da simulação   Camada MDA: mecânica
- Gravidade: S3   Alcance: toda partida online   Custo estimado: P   Custo de desempenho: ~0 (uma vez a cada 30 quadros)
- Evidência: `src/scenes/GameScene.ts:3856-3865`. O `fighter()` resume `id, x, feet, vx, vy, alive, state, facing, armor`. Ficam de fora `cooldown`, `stunUntil`, `invulnUntil`, `knockT/knockV`, `jumps`, `parryBonus` (`src/game/Fighter.ts:70-85`), o item na mão, os poderes e perks de cada um e o placar da série. Quem zera o próprio `cooldown` ou estica o `invulnUntil` só é pego quando isso muda a posição, o que pode levar muitos quadros ou nunca acontecer, por exemplo uma invulnerabilidade que não é testada.
- Por quê: o lockstep já impede que a trapaça chegue à tela do outro. O resumo serve para os dois **concordarem** que a partida foi a mesma. Quanto antes divergir, mais cedo ela é anulada (AC-04) e menos a tela falsa do trapaceiro dura.
- Proposta: um método `Fighter.netState()` que devolve esses campos (em ms restantes, arredondados), mais a habilidade e o item de cada jogador e `series.wins`. São uns 10 números a mais por lutador a cada 30 quadros. Teste: rodar o `online-determinism.cjs` e confirmar 0 diferenças.   Dono sugerido: mecanica

### AC-06 — O resultado não é confirmado entre os dois aparelhos
- Lente: Justiça   Camada MDA: dinâmica
- Gravidade: S3   Alcance: fim de toda partida online   Custo estimado: P   Custo de desempenho: por partida (1 mensagem)
- Evidência: `src/net/session.ts:134-138`. O último resumo comparado pode ser de até 29 quadros antes da vitória, e depois de `ended` nada é comparado. Um cliente alterado que "vence" nesses últimos quadros mostra VENCEU só para si, e o outro nunca fica sabendo que as telas diferem.
- Por quê: hoje não há ranking, então o dano é pequeno. Mas a revanche e a série (se vierem para o online) partem de um resultado que ninguém conferiu.
- Proposta: em `victory()` no online, mandar `{t:'result', frame, winner, hash}` pelo `OnlineMatch`. Se o do outro não bater no mesmo quadro, mostrar "resultado não confere — partida anulada" e esconder REVANCHE da série. Se bater, mostrar um selo discreto "✓ resultado confirmado". Custo: um resumo e uma mensagem por partida.   Dono sugerido: dinamica

### AC-07 — Rodar atrás para espiar o comando do outro (lookahead) não é detectado
- Lente: Justiça / GGPO   Camada MDA: mecânica
- Gravidade: S3   Alcance: partidas com cliente alterado   Custo estimado: P (detecção), G (defesa completa)   Custo de desempenho: nenhum
- Evidência: `src/net/lockstep.ts:118-123`. O `flush()` manda todos os meus comandos até `localNext = frame + delay`. Um cliente que segura o próprio relógio de propósito recebe meus comandos de um quadro **antes** de decidir o dele para esse mesmo quadro, e um robô pode defender ou contra-atacar no quadro exato do meu ataque. Do meu lado, o `Pacer` (`stepper.ts`, `session.ts:123`) me faz esperar até alcançar o atrasado, o que alimenta a espiada. Não há limite nem aviso.
- Por quê: é a trapaça clássica do lockstep com atraso. A defesa completa, o "Lockstep protocol" de Baughman & Levine com compromisso e revelação, custaria um atraso extra de meia ida e volta para todos os honestos, e isso não compensa em partida amigável.
- Proposta (barata): o `drift` já é medido. Se `drift ≥ delay/2` por mais de 10 s com `jitter` baixo, mostrar no HUD de quem está adiantado, uma vez: "o jogo do amigo está atrasando a partida". O aviso também ajuda o honesto com aparelho lento. Registrar `stats.paced` em `netEvents`. Documentar no HANDOFF como limite conhecido.   Dono sugerido: dinamica

### AC-08 — "Lag switch" ou trava proposital prende o outro para sempre
- Lente: Nielsen (controle do usuário)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: toda partida online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `src/scenes/UIScene.ts:528` mostra "esperando o amigo…" depois de 400 ms, mas não há prazo. `NetSession.waitingMs` (`session.ts:98-100`) não leva a nenhuma decisão. Quem segura os pacotes no momento de perder congela os dois sem fim. A única saída é o honesto abrir a pausa e escolher SAIR, e aí ele mesmo vira o "desistente" (AC-02).
- Por quê: trava sem saída clara pune o honesto, e a desistência fica com quem não trapaceou.
- Proposta: com `waitingMs > 8000`, trocar o texto por "o amigo não responde — [ESPERAR] [ENCERRAR]". ENCERRAR conta como queda do outro (`drop`, sem vencedor, nunca W.O. contra quem ficou). Com 30 s, encerrar sozinho. Isso não exige mudar nada no lockstep.   Dono sugerido: dinamica

### AC-09 — Só quem cria a sala escolhe a semente
- Lente: Justiça   Camada MDA: mecânica
- Gravidade: S4   Alcance: partidas com cliente alterado   Custo estimado: P   Custo de desempenho: por partida
- Evidência: `src/net/match.ts:148`, `seed = Math.random() ^ Date.now()`, sorteada só por quem criou a sala. A semente decide eventos, itens que caem e ajudantes (`src/net/random.ts`). Um anfitrião alterado pode testar sementes offline e escolher uma em que o primeiro item cai do lado dele.
- Por quê: é uma vantagem pequena, mas é a única decisão de jogo que só um dos dois toma.
- Proposta: compromisso e revelação em duas mensagens. Quem criou a sala manda `hash(nonceH)` no `hello`. O convidado só manda o `nonceG` dele depois de receber esse compromisso. O `start` revela `nonceH`, o convidado confere o hash e a semente passa a ser `hashValues([nonceH, nonceG])`. Custo: um hash FNV por partida.   Dono sugerido: mecanica

### AC-10 — A checagem de versão é só uma etiqueta: regras alteradas só aparecem no meio da partida
- Lente: Nielsen (prevenção de erro)   Camada MDA: mecânica
- Gravidade: S4   Alcance: salas com versões ou clientes diferentes   Custo estimado: P   Custo de desempenho: uma vez por sessão
- Evidência: `GAME_BUILD` é o minuto do build (`vite.config.ts:85`). Em desenvolvimento ele é `'dev'` para todos (`src/net/version.ts:3`). A comparação é feita só no cliente de quem entra (`src/net/room.ts:104`), e as regras do banco não comparam versões (`firebase/database.rules.json:10`, além de o convidado poder regravar `version` e `seed`). Um cliente com personagem mais rápido ou fase alterada entra na sala e só é pego depois, como "jogos diferentes".
- Por quê: o honesto devia saber antes da partida, com a mensagem certa, que o outro jogo está diferente.
- Proposta: no `hello`, mandar também `rules`, um `hashValues` calculado uma vez das definições dos personagens, das fases do Versus (`versusLevels()` e as telas) e das constantes de combate. Se não bater, mostrar "Vocês estão com versões diferentes do jogo" (o texto que já existe em `OnlineScene.ts:312`) antes do COMEÇAR. Nas regras do banco, proibir o convidado de mudar `seed` e `version` (`data.val() === newData.val()` quando já existem).   Dono sugerido: mecanica

### AC-11 — Salas sem prazo de validade e convite reaproveitável enquanto a sala vive
- Lente: Segurança mínima   Camada MDA: dinâmica
- Gravidade: S4   Alcance: salas abertas   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `firebase/database.rules.json:12`. O `at` só tem teto (`<= now + 60000`) e nenhum piso, então a sala de um anfitrião cujo `onDisconnect` falhou fica para sempre. Quem já está autenticado pode ler qualquer `rooms/<code>` (`:5`), e não há limite de tentativas. Com 31⁵ ≈ 28,6 milhões de códigos e poucas salas abertas, a chance de acertar uma é pequena. O que já está bom: a sala é apagada logo que a ligação direta abre (`OnlineScene.ts:291`).
- Por quê: são salas-fantasma e um convite antigo que ainda abre a sala de alguém.
- Proposta: na regra de entrada do convidado, exigir `data.child('at').val() > now - 2*3600*1000`. Assim o convite vence em 2 h e a tela mostra a mensagem `not-found`, que já existe. Opcional: o anfitrião renova o `at` a cada 30 min enquanto espera.   Dono sugerido: dinamica

### AC-12 — Mensagens de controle sem limites: nome trocado no meio, ping sem fim, pacote gigante
- Lente: Robustez   Camada MDA: mecânica
- Gravidade: S4   Alcance: partidas com cliente alterado   Custo estimado: P   Custo de desempenho: ~0
- Evidência: `src/net/match.ts:89-95`. Um `hello` repetido troca `peerName` a qualquer hora, então o outro pode "virar" outra pessoa no meio da partida. Todo `ping` recebe resposta, mesmo durante a partida. `JSON.parse` roda em qualquer texto, de qualquer tamanho (`match.ts:80-83`, `session.ts:71-73`), antes de qualquer limite (`sane()` só limita depois de montar o objeto).
- Por quê: é pequeno, mas é trabalho de graça para um cliente hostil.
- Proposta: aceitar o `hello` só uma vez. Responder `ping` só fora de partida, ou no máximo 10 por segundo. Descartar `d.length > 4096` antes do `JSON.parse`: um pacote legítimo tem bem menos que isso, porque são no máximo 64 comandos e 4 resumos. Com isso, uma mensagem gigante não chega a passar pelo `JSON.parse`.   Dono sugerido: mecanica

---

## O que está bom

- **O lockstep já é o melhor anti-trapaça do gênero.** Ninguém vê nem altera o estado do outro. Edição de memória e de velocidade só valem na própria tela, e o relógio não adianta porque cada passo espera os comandos dos dois (`session.ts:125`, `FixedStepper`).
- **Os comandos impossíveis estão barrados:**
  - `pushLocal` e `sane()` cortam o comando em 16 bits (`lockstep.ts:76`, `:169`);
  - o nível de movimento -8, que daria um andar 14% mais rápido, é barrado (`input.ts:40`);
  - pacotes com quadro fora do horizonte, `ack` do futuro ou listas grandes demais são descartados (`lockstep.ts:158-170`);
  - tudo isso é coberto pelo teste de propriedade com 300 redes ruins (`lockstep.fuzz.test.ts:71`).
- **O `start` estragado é recusado** (`saneStart`, atraso de 1 a 20), uma fase desconhecida faz sair da sala em vez de travar (`online.ts:33`), e pacotes da partida anterior são filtrados pelo campo `m` (`session.ts:73`).
- **Nomes de fora são limpos** (`cleanName`: controle Unicode, tamanho máximo).
- **As regras do banco** impedem roubar o lugar de anfitrião ou de convidado e escrever na sinalização do outro, e o Firebase deixa de ser usado depois da ligação (`OnlineScene.ts:291`).
- **Não há ranking**, então forjar resultado hoje só engana a própria tela. Isso permite manter as consequências leves (aviso, anulação, W.O. local) sem anticheat invasivo.
