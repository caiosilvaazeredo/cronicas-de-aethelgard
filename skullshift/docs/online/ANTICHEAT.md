# Anti-trapaça do online

## Em uma frase
Não há servidor: os dois aparelhos jogam a partida inteira, cada um por si, e só trocam os botões apertados. Quem mexe no próprio jogo **não muda o do outro**. O anticheat percebe que os jogos ficaram diferentes, anula a partida sem acusar ninguém e guarda o bastante para refazê-la depois.

Nada invasivo: só olha as mensagens da própria partida. Não inspeciona aparelho, programas, arquivos nem teclado. **Jogo de uma pessoa só não é vigiado** (história, treino, Versus no mesmo aparelho, save, conquistas): ali ninguém é prejudicado, e mudar o próprio jogo é direito de quem joga.

## O que dá e o que não dá
| Ameaça | Situação |
|---|---|
| Vida infinita, dano, velocidade, recarga, item do nada | **Detecta e anula.** O outro nunca foi afetado: só a tela de quem trapaceia muda |
| Trocar um comando já mandado, ou usar um e mandar outro | **Detecta e anula** |
| Anunciar vitória que não houve | **Detecta e anula o resultado** |
| Escolher a semente (AC-09) | **Impede.** Cada um sorteia um número; quem cria a sala se compromete antes de ver o do outro |
| Regras ou versão diferentes (AC-10) | **Impede antes de começar**, se o outro não mentir; se mentir, cai na primeira linha |
| Câmera lenta, "responder sempre depois" (AC-07) | **Só sinal.** Visto daqui é igual a um aparelho lento. Impedir custaria atraso para todos os honestos |
| Sair ao perder, cair de propósito | **Só sinal.** Sair pelo botão dá W.O. ao outro; queda de rede real e falsa são iguais |
| Robô que joga, leitura do estado (ver o que vem) | **Não dá.** Num jogo no navegador tudo está na memória de quem joga, e o robô aperta botões válidos |
| Mexer no jogo e copiar os resumos do honesto | **Não detecta, e não ganha nada:** na tela do honesto vale o resultado certo |
| Estragar a partida de propósito (resumo ou resultado falso) | **Não impede:** dá "anulada", o mesmo que sair. Por isso a tela de vitória continua lá |
| Ser acusado por uma prova inventada | **A revisão protege:** ver "Rever" |

## Como funciona
- **Resumo** do estado a cada 30 quadros (meio segundo). AC-05: agora inclui o escondido do lutador (`Fighter.netState`: recarga, atordoado, intocável, pulos, arrancada, alcance…), a reserva, as habilidades e o vencedor.
- **Selo**: junto, cada um assina "no quadro N, com estes comandos, meu jogo deu isto". A chave é descartável, nasce com a sala e não diz quem é a pessoa. Os comandos entram numa corrente SHA-256: trocar um quebra todas as assinaturas seguintes.
- **Resultado** (AC-06): os dois anunciam quadro, vencedor e estado final.
- **Marca da partida**: selo e resultado levam a semente; os de outra partida da mesma sala são ignorados.
- **Semente** (AC-09): `start` leva o compromisso, `go` traz o número do convidado, `seed` revela o do anfitrião. Não gostou e quer recomeçar? O convidado não aceita outro `start`.
- **Regras** (AC-10): `RULES_HASH` no `hello` (fichas, formas, itens, constantes do coop). A fase tem assinatura própria. Não cobre o código da cena: dois jogos com a mesma ficha e código diferente só divergem durante a partida.
- Custo por quadro: duas inserções numa lista. Resumo, corrente e assinatura rodam 2 vezes por segundo, e a assinatura fora do laço do jogo.

Código: `src/net/anticheat.ts` (vigia), `evidence.ts` (prova), `review.ts` (veredito), `replay.ts` (refazer), ligados em `match.ts`, `session.ts`, `lockstep.ts` e `online.ts`.

## Consequências
- **Sinal fraco** (ritmo, saída, mensagem estranha, falta de selo): só anotado na prova. Nunca anula, avisa nem pune. No ritmo lento o canto do ping diz "o jogo do amigo está lento".
- **Prova forte** (jogos ou comandos diferentes, resultado que não bate): "PARTIDA ANULADA · os dois jogos ficaram diferentes · ninguém vence"; depois do fim, "RESULTADO ANULADO · os dois jogos não terminaram iguais". Não diz quem foi, porque daqui não se sabe, e um defeito do jogo causa o mesmo.
- Punir é decisão de gente, depois da revisão (`DENUNCIAS.md`).

## A prova e como rever
`currentOnline().evidence()` ou, depois de sair, `lastEvidence()`; guarde com `packEvidence`. Tem semente, fase, comandos, resumos, suspeitas e selos do outro; não tem nome, IP nem texto livre. Cresce ~22 KB por minuto com robô frenético; acima de 120 mil letras perde resumos repetidos e depois é **cortada no fim** (um coop longo pode passar, e a revisão diz "inconclusivo" depois do corte).

`node scripts/online/rever-prova.cjs prova.json [--outra outra.json] [--chaves a,b]` refaz a partida na cena de verdade, sem tela. Use a **mesma versão** do jogo.

Uma prova vem de um lado só, e quem denuncia pode tê-la escrito à mão. Por isso:
- o que ele diz do próprio jogo é conferido com a partida refeita;
- o que ele diz do outro só vale **assinado pelo outro**, com a chave que o outro guardou no banco (a de dentro da prova não serve: quem inventa uma inventa a outra), ou se a **prova do outro lado** mostrar o mesmo;
- sem isso, o máximo é **inconclusivo**.

Limites: trapaceiro esperto não assina o resumo que o entrega (fica "sem selos", sinal fraco, e a revisão dá inconclusivo). "Confirmado" quer dizer "o jogo dele deu outra coisa com os mesmos comandos": trapaça **ou defeito**. Se vários "confirmados" caírem no mesmo ponto de uma fase, procure o defeito primeiro.

## Testes
**Luta de brinquedo** (`src/net/anticheat.test.ts`: rede, sessão e vigia de verdade, só a luta é simples; `LAB_N=100`). Honestas, 100 partidas por linha:

| Condição | Provas falsas | Sinais fracos | Resultado confirmado |
|---|---|---|---|
| rede boa; 150 ms ± 40 e perda 5%; perda 20%; 20 quadros/s; aba escondida 2× 6 s; giro e engasgos; tudo junto | **0 em 700** | 0 | 699 |
| aparelho a 5 quadros/s | **0 em 100** | 100 (ritmo, certo: está lento mesmo) | 92 (as outras não acabaram em 90 s) |

Com 0 em 800 partidas (1,85 milhão de quadros), a taxa real de provas falsas desta parte fica abaixo de ~0,4% (95%). Isso mede a rede e a vigia, não defeitos de determinismo do jogo: para esses, a tabela seguinte e os e2e.

| Trapaceiro (20 partidas cada) | Detectou | Quadros até anular (mediana / pior) |
|---|---|---|
| vida infinita · dano · sem recarga · velocidade | 20/20 cada | 22/32 · 17/33 · 20/32 · 13/26 |
| comando trocado no reenvio · usa um e manda outro | 20/20 cada | 3/5 · 13/14 |
| resultado trocado no fim · fim inventado no meio | 20/20 cada | no fim · 31/32 |
| semente escolhida (3 jeitos) · regras diferentes · finge jogo antigo | 20/20 cada | nem começa |
| câmera lenta · espera o comando do outro · mensagens malformadas | 20/20 cada, só sinal | não anula |
| sai ao perder | 13/13, só sinal | não anula |
| copia os resumos do honesto | 0/20 (previsto) | nada muda para o honesto |

**Jogo de verdade** (`scripts/online/atacar.cjs`, duas páginas). 5 Versus honestos inteiros e 3 curtos (110 ms e perda 5% com retrato e CPU 2×; três giros; 5 s congelado): **0 anulados**. Coop honesto: `e2e-coop-online` 4 de 4 (5 fases e recomeço, 0 diferenças), mais 40 recomeços seguidos na fase 2. `online-determinism`: 0 diferenças em 80 resumos.
- Trapaças, uma partida cada, todas anuladas. Quadros até perceber: resumo falso, recarga, teleporte e item no mesmo resumo; alcance 10; velocidade 12; vida 20; pulo extra 174 (só conta no ar). Resultado falso: anulado no fim. Regras diferentes: nem começa.
- Revisão com as chaves da sala: **confirmado**, menos resumo falso (inconclusivo). Sem chaves: inconclusivo. Partidas honestas, trapaceiro acusando honesto: **não confirmado**. 5 provas forjadas: nenhuma confirmada.
- **Falso positivo achado e corrigido:** ao passar de fase no coop, um selo atrasado da fase anterior anulava a seguinte (3 das 9 execuções do e2e de tamanho normal; uma foi examinada quadro a quadro). Nas 3 execuções instrumentadas esse selo chegou, e agora é descartado. Teste em `anticheat.test.ts`.

**Não verificado:** celular de verdade, internet de verdade, aba de fato em segundo plano (foi simulada), Firebase publicado, e partidas honestas no jogo real em número bastante para dar uma taxa.
