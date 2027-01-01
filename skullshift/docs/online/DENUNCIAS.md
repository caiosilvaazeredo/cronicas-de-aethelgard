# Denúncias, bloqueio e suspensão

## Para o jogador
- **DENUNCIAR** aparece na pausa online, no fim da partida, quando o amigo sai ou cai e na tela inicial do online (contra o último jogador).
- Motivos fechados: trapaça, saiu de propósito, nome ofensivo, fase da Oficina ofensiva, outro. O comentário é opcional (140 letras). A pessoa vê tudo o que vai antes de enviar, e o jogo não promete punição.
- **BLOQUEAR** fica só naquele aparelho. Quem foi bloqueado não entra na sala, e quem bloqueou não entra na dele. O bloqueado só lê "O amigo não respondeu". A lista para desbloquear está em ONLINE → BLOQUEADOS.
- Não há conversa entre jogadores. O comentário e a contestação só chegam a você.
- A Oficina ainda não mostra fases de desconhecidos. Por isso não há botão na própria fase: o motivo "fase ofensiva" é contra o jogador.

## Para você (dono do jogo)
Precisa da chave de administrador (LIGAR.md, passo 9). Na pasta `skullshift`:

1. `node scripts/online/denuncias.cjs listar`: as abertas, juntas por jogador.
2. `... ver <denúncia>`: motivo, comentário, sinais, e se a assinatura da prova confere.
3. `... rever <denúncia> --base http://localhost:5361/?lang=pt-BR`: refaz a partida. O jogo tem de estar no ar nesse endereço, **na mesma versão** da partida.
4. `... procedente <denúncia>` ou `... improcedente <denúncia>`. Isso só anota; ninguém é avisado.
5. `... suspender <denúncia> --dias 7 --motivo cheat`. Entra em vigor na próxima vez que ele criar ou entrar numa sala.
6. `... suspensos` mostra quem está suspenso e as contestações; `... retirar <caso>` acaba com a suspensão.

**Uma denúncia sozinha nunca suspende, e nada suspende sozinho.** O script só aceita suspender depois que você marcou "procedente" e se houver: procedentes de duas identidades diferentes, **ou** uma prova confirmada pelo `rever` cuja chave o próprio denunciado registrou. Cem denúncias abertas não fazem nada.

O suspenso vê o motivo, o prazo, o número do caso e o botão CONTESTAR (uma vez por caso, 300 letras). O resto do jogo continua normal.

## Como o banco se protege (`firebase/database.rules.json`)
| Lugar | Quem escreve | Regra |
|---|---|---|
| `met/eu/outro/sala` | cada um, uma vez | só com os dois na sala naquele momento |
| `keys/eu/sala` | cada um | chave que assina a partida; não se troca |
| `reports/eu/outro/sala` | o denunciante, uma vez | exige o `met` de até 24 h; formato e tamanho conferidos; ninguém lê, edita nem apaga |
| `reportRate/eu` | vai junto da denúncia | 1 por minuto, 10 por dia |
| `bans/eu` | só o administrador | cada um lê a própria; suspenso não cria nem entra em sala |
| `appeals/eu/caso` | o suspenso, uma vez | só durante a suspensão |

- "Uma por partida" virou **uma por sala**: a revanche não passa pelo banco, então a regra não consegue distinguir uma da outra.
- Quem criou a sala não consegue "pôr" nela alguém que não entrou (antes conseguia): daria para forjar uma denúncia.
- AC-10: `seed` e `version` não mudam depois de criadas. AC-11: a hora da sala é a do servidor e o convite vale 2 h.

## Limites, sem enfeite
- **O login é anônimo.** Quem limpa o navegador, usa janela anônima ou outro aparelho vira outra pessoa: fura a suspensão, o bloqueio e o limite de denúncias, e pode se passar por "duas identidades". A suspensão afasta o descuidado, não o decidido.
- **Com a Steam**, a identidade seria a conta (login do Steam conferido por um servidor seu, que criaria o usuário no Firebase). Aí a suspensão e o bloqueio valeriam de verdade, e criar outra conta custaria dinheiro. Isso exige um servidor e não está feito. O navegador continuaria anônimo.
- **A prova vem de um lado.** Sem a assinatura confirmada, quem denuncia pode tê-la inventado; o `ver` avisa. "Confirmado" também pode ser defeito do jogo.
- Nome ofensivo não tem prova: o nome é o que o denunciante viu. Espere uma segunda denúncia.
- As salas continuam sem limite de criação por pessoa (App Check não está feito).

## Privacidade
Guardamos o código anônimo dos dois, a sala, a hora, o motivo, a versão, o comentário, os botões apertados e, só no motivo "nome", o nome mostrado. Não vão o nome do denunciante, e-mail nem endereço de internet.

`limpar --valer` apaga: denúncias, suspensões vencidas e contestações depois de 90 dias (`--dias` muda); registros de sala e chaves depois de 2 dias, se não houver denúncia. **Nada roda sozinho: é você quem executa.** Rodando uma vez por mês, o prazo real é de até 4 meses. `apagar <código do jogador> --valer` atende um pedido de exclusão (mantém só a suspensão em vigor).

Texto para a política de privacidade (rascunho; peça a alguém da área jurídica para revisar, pois há menores jogando):

> **Online.** Para ligar dois jogadores, usamos um código anônimo criado no seu aparelho e o serviço Firebase, do Google. Não pedimos nome, e-mail nem idade. A partida vai direto de um aparelho para o outro; para isso, o aparelho do outro jogador recebe o seu endereço de internet.
> **Denúncias.** Se você denunciar alguém, guardamos o seu código e o dele, o motivo, o comentário que você escrever e os botões apertados na partida. Mostramos tudo antes de enviar. Só quem faz o jogo lê. Não escreva dados pessoais no comentário. Apagamos em até 4 meses, ou antes se você pedir.
> **Suspensões.** Podemos suspender o online de um código por tempo determinado, depois de conferir o caso. O jogo mostra o motivo e o prazo, e você pode contestar.
> **Bloqueios** ficam só no seu aparelho. Não há conversa entre jogadores.
> **Contato para dúvidas ou para apagar seus dados:** [seu contato]. Informe o código que aparece na tela de denúncia.

## Testes
- `scripts/online/regras.cjs` no emulador: 149 conferências, todas passando, com tentativas de abuso (forjar sala, denunciar quem não jogou, furar o limite, ler, editar, apagar, suspender outro).
- `src/net/report.test.ts` (13) e `src/net/firebase.emu.test.ts` (6).
- `scripts/online/e2e-denuncia.cjs`: 24 conferências com navegadores no emulador, do envio à contestação, bloqueio e prazos; com `REVER=`, refaz a partida da prova (deu "não confirmado", o certo para uma partida honesta).
- **Não verificado:** um projeto Firebase de verdade e o acesso com a chave de administrador (só o emulador); controle físico; outros idiomas; uma trapaça real do começo ao fim até a suspensão.
