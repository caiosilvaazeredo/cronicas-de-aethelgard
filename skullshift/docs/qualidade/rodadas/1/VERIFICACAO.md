# Rodada 1 — Verificação (qa-verificador)

Jogo verificado em http://localhost:5174 (cópia congelada). Evidência "depois": `validacao/qualidade/rodada-1-depois/`.
`npx tsc --noEmit`: OK. `npx vitest run`: 74 arquivos, 689 testes, todos verdes.

## Mudanças

| ID | Resultado | Evidência |
|---|---|---|
| R1-01 | OK | `sensacao.json`: pulo_curto 107 → **34 px** (≤ 45), pulo_segurado 107 → **107 px**; coyote 100 ms e buffer 120 ms no código; `JUMP_V` e truques intactos; pulo duplo também corta (pulo_duplo do coletor 185 → 119 porque o coletor solta o 1º pulo no 3º quadro, esperado); `mecanica-r1.test.ts`. |
| R1-02 | OK (código + teste indireto) | `Fighter.startAttack()` de `!isPlayer`: `sfx('attack', 0.7)` + `setTintFill(0xfff1a8)` 60 ms, sem exceções; não há log de execução por golpe. |
| R1-03 | OK | Teste ao vivo (`runtime_r103_r105.txt`): Rainha com 2 filhotes vivos, jogador morre → após renascer 0 inimigos `alive && !visible`, 0 filhotes. `kings/gnollking/princes/merchantboss` usam o mesmo `dismissMinions`. |
| R1-04 | OK | `livesLeft(limit, deaths)` no início e após cada morte; teste 5→0; no voo, 1ª morte já apaga uma caveira do HUD (`voo_morte.jpg`). |
| R1-05 | OK | Andando 20 s no `volcano` (lava): emissores na cena constantes em 9 (inclui os de ambiente), sem crescer. |
| R1-06 | OK | Morte real do voo (`shmup.die` 2×): `deaths` 0→1→2, montaria volta, lutador a pé fica oculto, sem `reviving`. A caveira com P1 em `fases/capturas/plane/c2.jpg` é do capturador (força `players[0]` visível e com escudo), não do jogo. |
| R1-07 | OK (código) | `kind = pd.item ?? (osso/arpão)`; osso e arpão iguais. |
| R1-08 | OK | `shmupBossHp`: rota do morcego 240/300 (≥ 15 s), rota da abelha 40/60 como antes (antes: `hard` = abelha → 40, Rei dos Morcegos 60); bote com 450 ms de aviso (recuo + piscar + "!"). |
| R1-09 | OK | `music.test.ts` verde (jingle fora do duck; duck não encurta). |
| R1-10 | OK | `fases/capturas/sharkking/c3.jpg`: "MARÉ BAIXA" em y≈230, abaixo das marcas I/II/III (antes por cima). |
| R1-11 | OK | `capturas/telas/settings_retrato.jpg`: TROCAR BOTÕES e selo "T" inteiros, fora do painel (antes coberto); `howto_*.jpg` capturadas, 0 erros de página (antes 2 erros). TEC-05: teste estetica-r1. |
| R1-12 | OK | `lore-ordem.test.ts`; único "segundo fragmento" restante é o Rei Gnoll (Pradaria abre só depois da Maré: ordem fixa, coerente); save diz 10/6/3 vidas em PT e EN. |

## Regressões

- `check-reach` (cópia apontada para 5174): ok 117, falhas 0 (`check-reach.txt`).
- Robôs cauteloso 6 s nas fases 0–11 e 30–35: 0 erros de página; progresso médio 9,4% → 8,9%, mortes 13 → 15 (ruído). Plane segue "parado" (falso, voo).
- Telas e fases: nenhum texto novo por cima de texto. Erros de página: só o 404 antigo.
- Fora da divisão: `scripts/bots/bot.cjs` (BASE e causas de morte: ferramenta, não jogo) e `src/i18n/locales/*.json` (traduções das falas de R1-12, necessárias). Testes novos em `src/test/`.

## Notas para a rodada 2 (não bloqueiam)

- Robôs usam `kb.press('w')` (toque instantâneo): com o pulo variável todo pulo deles é curto. Segurar o pulo no robô.
- `scripts/check-reach.cjs` fixo em 5173 e espera 3,5 s/0,7 s fixos (quebra em servidor frio).
- Capturador força `players[0]` visível no voo (falsa 2ª caveira nas capturas de voo).

## Veredito: APROVADO
