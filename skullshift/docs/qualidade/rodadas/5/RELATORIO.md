# Qualidade · Rodada 5 · Relatório

**Resultado: APROVADA com 10 de 12** (2 voltas; R5-04 e R5-07 vão ao backlog, com a causa). Coleta em 13c8d8c
(`validacao/qualidade/rodada-5/`, com mediana de 3 rodadas), 16 achados em `achados/`, prioridades em
`PRIORIDADES.md`, verificação em `VERIFICACAO.md` (volta 1 em 6485f53; volta 2 com as medidas dos donos).
Rodou enquanto outra sessão trabalhava no voo, na música e na responsividade: os arquivos deles ficaram de fora, e
os achados do voo e da música estão no §4 do PRIORIDADES ("Para a sessão do voo e da música", com o VOO-19 S2).

## O que mudou

| Item | Mudança | Dono |
|---|---|---|
| R5-01 | Picareta sobe 2 blocos acima do chão de onde saiu e não regruda depois do pulo (fechou os paredões da aranha) | mecânica |
| R5-02 | `key5` (Torre do Escalador) voltou a ser possível: degraus de 2 e teste que proíbe subida maior em fase de chave (`climb-reach.test.ts`) | dinâmica |
| R5-03 | Coletor com `--anterior`: avisa FASES NOVAS PARADAS e QUEDA GRANDE no topo do resumo | dinâmica |
| R5-05 | Pradaria: `tallgrass` com o caçador na moita | dinâmica |
| R5-06 | `treetops`: as duas primeiras tábuas viraram tocos sólidos | dinâmica |
| R5-08 | Caranguejo fere em vez de matar na história (Fácil e Padrão) | mecânica |
| R5-09 | Robô grava onde fere e conta vidas gastas (`vidas(med)` no `mediana.txt`) | dinâmica |
| R5-10 | Vela Extra na 1ª onda do Empório | dinâmica |
| R5-11 | Fala da separação no `coop_3` c2 com gatilho `apart` e falante relativo | mecânica, roteiro |
| R5-12 | Empório: cursor abre numa carta à venda; a trancada mostra TRANCADO e quando chega | estética |

Parcial: R5-04 (c0/c1 dos 5 reis com o inimigo mais fraco; mortes passam) e R5-07 (`gnomevillage` com o gnomo junto
do portão: agressivo 18 → 33%).

## Medidas (mediana de 3, antes → depois)

- `key5`: 11/11/11% → 96/82/96%, 0 mortes.
- Reis, cauteloso em x < 1280: tubarão 3 → 0, gnoll 4 → 2.
- `treetops` agressivo x < 1280: 5 → 0. `tallgrass` cauteloso: 3 → 2. Pradaria 21 ≤ Lagoa 22.
- A varredura das 128 fases não achou fase nova parada além de `mushrooms` (de propósito: o caminho é o cogumelo).
  Quedas grandes em `key2`, `doors` e `cocoonhall` são atalhos da picareta que fecharam (check-reach 18/18 OK).
- Testes: 1205/1205.

## Backlog para a rodada 6

- R5-04: o cauteloso não chega às arenas em 20 s (32–45%; arena em 72%). Com 50 s entra em 3 de 5: o aceite precisa
  de `--segundos` maior nas fases de rei.
- R5-07: o explorador nunca ataca e fica preso no portão das arenas "limpe a área" (treasury, lizardvillage,
  cloudcastle, wingcastle: 3–4 mortes em x 1250) — é o perfil do robô, não a fase.
- Picareta × pulo duplo: com 2 blocos, a picareta sobe quase o mesmo que o pulo duplo (decisão de design).
- `scripts/check-reach.cjs` espera só 3,5 s pelo menu e quebra com a CPU carregada.
- S2 que ficaram: PR5-01 (ondas do Empório não criam escassez), FOR5-02/03 (só 3 fases pedem forma; abelha sem
  poder), LD5-02 (cenários repetidos), A11Y5-01 (rede de segurança), AU5-01 (efeitos sem filtro), TEC-02 (folhas
  enormes no boot).
- Para a sessão do voo e da música: §4 do PRIORIDADES (VOO-19 S2: ficar parado atirando vence o voo do morcego).
- Coop (v1.3): achados do coop desta rodada e a REVISAO-v1.2.
