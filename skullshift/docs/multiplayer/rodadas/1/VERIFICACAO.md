# Verificação — multiplayer, rodada 1 (mp-verificador)

Código: commit `db56788` (servidor congelado em http://localhost:5174). Veredito: **APROVADO**, com uma pendência só de teste.

| Passo | Resultado |
|---|---|
| `npx tsc --noEmit` | 0 erros |
| `npx vitest run` | 835/835 (sozinho na máquina). Com a máquina cheia, o fuzz de `sane.test.ts` (5000 edições, ~1,9 s) passou do limite de 5 s uma vez: só lentidão |
| `online-determinism.cjs` (45 s, CPU 4× na aba 2) | 0 diferenças em 16 resumos, sem avisos de divergência nem erros. Travadas 161/ritmo 34 numa máquina com outros 2 verificadores rodando (não serve para comparar ritmo) |
| `online-lobby.cjs` | OK: cancelar dá código novo e o cancelado não acha a sala; ligação, partida (0 divergências) e saída |
| Oficina `e2e-onda1` / `onda3` / `onda4` | 44/44, 83/83, 49/49 |
| Oficina `e2e-onda2` | Para no item 5 ("4 fases no sorteio", acha 2). Motivo: a linha 398 do script chama `m.importMaker(g.ed)` sem o `id` do código; desde o O5 isso entra "sem prova" e fica fora do desafio sem fim, como deveria. O jogo passa `got.id` (`MakerScene.ts:934`). Com `m.importMaker(g.ed, g.id)` numa cópia do script: **68/68** |

## Desempenho
- `UIScene.netWaitTick` por quadro: `waitStage` compara números; o texto só muda quando muda; os botões só são criados/destruídos quando muda o ponto da espera. `drop()` não repete (`gone`).
- Ventania: uma soma por lutador, igual a antes; a direção usa `leader`, que já está no resumo (determinismo mantido).
- Osso Teimoso: só uma flag por lutador. Saneamento, store, importação e `decodeLevel` só rodam ao carregar/importar.

## Pendência (sem devolver o código)
- `scripts/oficina/e2e-onda2.cjs:398`: trocar `m.importMaker(g.ed)` por `m.importMaker(g.ed, g.id)` (dono: `mp-melhoria-oficina`).
- Opcional: subir o tempo limite do fuzz em `src/test/sane.test.ts` (ex.: 20 s) para não falhar com a máquina cheia.
