# Rodada 2: verificação (qa-verificador)

Código: commit `db56788` (diff contra `1aa7519`, só os itens R2-*). Jogo: cópia congelada em http://localhost:5174.
Evidências em `skullshift/validacao/qualidade/rodada-2-depois/`. O "antes" está em `validacao/qualidade/rodada-2/`.

## Testes

- `npx tsc --noEmit`: verde.
- `npx vitest run`: 828/829 na rodada completa. A única falha foi `src/test/sane.test.ts` (fuzz de 5000 edições, da Oficina): passou do limite de 5 s porque a máquina estava dividida com outros 2 verificadores. Rodado sozinho, passa 21/21. Não tem relação com os itens R2.
  Os testes novos passam: `mecanica-r2`, `dinamica-r2`, `progress` (tiers), `haunt`, `settings` (aba AJUDA) e `lore-ordem` (BEATS e memórias 6 a 9).
- `check-reach` em shore, road, wreck, forgegate e cave: 5 ok, 0 falhas (`check-reach.txt`). O script original quebrou porque espera 700 ms fixos e a máquina estava lenta. Rodei uma cópia que espera a cena ficar pronta; a lógica de alcance é a mesma.

## Mudança por mudança

| ID | Resultado | Evidência |
|---|---|---|
| R2-01 | OK | `guardBreakRange`: IA usa no máximo reach×0,5; jogador continua com 58 px. `guardStunMs`: IA → jogador 600 ms; jogador × jogador 950 ms. Coberto por `mecanica-r2.test.ts`. |
| R2-02 | OK | `enemyWindup`: só para quem não é jogador. Começa com `attackT` negativo, o que não liga a caixa de golpe, e a animação fica pausada até sair. O `play()` do Phaser tira a pausa se o inimigo levar dano no meio. O aviso usa `0xfff1a8`, não apaga um clarão de dano em curso e toca `sfx('attack',1.3)` ao soltar o golpe. Teste: porco e goblin ≥ 300 ms, minotauro e formas do jogador sem mudança. |
| R2-03 | OK | Estado `warn` de 350 ms com fio tremendo, "!" e sombra no chão. O contra na queda ativa `parryFx` e `guardBreak` na aranha. Teste: do "!" ao impacto ≥ 650 ms. Robôs em `cave`, mortes por golpe nas faixas das aranhas penduradas: 4 antes, 1 depois. |
| R2-04 | OK | Os ecos do Xamã agora saem por `dismissMinions` e `echoes = []`. A língua sorteia a altura antes do `exclaim()` e mostra uma linha pontilhada nessa altura. A língua alta passou para floor−44 com h 16. Teste: acerta em pé e erra agachado. |
| R2-05 | OK | Fumaça: `DEPTH.fighters−1`, alpha 0,7, escala até 1,0, cor misturada 40%. Na captura `queen/c3` a caveira e a aranha aparecem (`antes_depois_queen_c3.jpg`). Lampejo: plaquinha e véu de 0,45. Na captura do meio do lampejo (`lampejo_emberclouds_meio.png`) o texto se lê bem, com contraste bem acima de 4,5:1. A captura do coletor `emberclouds/c4` pegou o lampejo no meio do fade e por isso aparece apagada. |
| R2-06 | OK | Contraste em `darkmine`: troll em c4 foi de 1,04 para 3,6; ladrão em c2 foi de 1,03 para 3,09. O cenário continua escuro (`antes_depois_darkmine_c2/c4.jpg`). |
| R2-07 | **FALHOU (parte)** | Tiros: OK. No céu de brasa sai o tiro frio, com claro/fundo de 2,9 a 3,6 e halo/fundo de 5,0 a 5,8; no céu da noite os tiros também se leem (`tiro_plane_3.png`, `tiro_stormflight_3.png`). Som do bote e do disparo: OK no código. **Atirador fora da lua: NÃO.** A lua fica em x de tela W−220 = 1060, com disco de r 56 e halo de r 90. `right − 260` cai em x 1020, ou seja, a abelha de cima continua em cima do disco da lua (`tiro_stormflight_3.png` e `antes_depois_stormflight_c5.jpg`). |
| R2-08 | OK | `textSize` e `autoFire` são saneados (teste). A 100% os px ficam iguais. A aba AJUDA em pé não cobre "TROCAR BOTÕES" (`settings_ajuda_retrato.png` e `_paisagem.png`). `autoFire` só é lido em `shmup.ts`, que só roda na história. |
| R2-09 | OK | As 4 telas c0 estão como pedido (`dinamica-r2.test.ts`, `antes_depois_shore_c0_entrada.jpg`). O robô pula segurando a direita quando há vão. Robôs a 20 s por fase, depois (antes): Maré agressivo 4 mortes (7), cauteloso 0 (5), explorador 2 (2), com progresso maior nos 3 perfis. Forja agressivo: 2 mortes na água em x < 1280 (7), progresso 37% (6%). Naufrágio e Pradaria: mesmas mortes ou menos (veja a ressalva abaixo). Nenhum erro de página. |
| R2-10 | OK | `refillHp` usa floor, e no Difícil a vida volta cheia. A barra enche só até a vida guardada. `warnSfx` tem trava de 120 ms e está em `exclaim` e `warnMark`. Teste: `stageOf` dá a mesma parte. |
| R2-11 | OK | Save com `tiers`, saneado. Migração única para save antigo. O tier é gravado na 1ª fase vencida (gancho `onLevelDone`) ou na 1ª dungeon; o desafio do dia usa o tier da lista. Teste: Céu → 5, Lagoa → 15, Reino → 17. O texto da Maré foi trocado. |
| R2-12 | OK | Prólogo com o pacto ("aonde deves estar"). Na Maré: "E se a minha casa não for a vila?". `goldvein` agora cita uma promessa que existe. Mudaram a escada, o mausoléu e as portas. Os finais ganharam o nome verdadeiro e o nome guardado. Tudo existe no EN. |
| R2-13 | OK | 6 lampejos reescritos e `wingwinds`/`flight` sem contagem. `lore-ordem.test.ts` agora varre BEATS e procura 4-gramas das memórias 6 a 9: verde. |
| R2-14 | OK | `secret` e `hint` nas 3 conquistas. Num save novo, a página de conquistas do Diário não mostra "Xamã" e mostra as 3 pistas neutras (`journal_conquistas_save_novo.png`, `journal_conquistas_textos.txt`). |

## Regressões e observações

- Traduções: as entradas de `i18n-qa-dinamica.json` e `i18n-qa-estetica.json` já estão no `en.json` e no `strings.json`. O arquivo de `qa-mecanica` está vazio. Não precisei juntar nada.
- Robôs na Pradaria: o número de mortes não piorou. Somando os 3 perfis, foram 9 depois contra 10 antes. O progresso médio em 20 s variou de 34% para 28%; numa 2ª amostra, agressivo deu 23% e explorador 26%. As mortes se concentram em c1 (x 1600–1920), uma tela que não mudou. Entre rodadas a variação é grande: a rodada 1 tinha 8% e 22%. Tratei como ruído, mas vale olhar na próxima medição do coletor.
- Fora dos donos: o commit junta as outras equipes. `GameScene.ts` (ventania do Versus, Osso Teimoso no Versus, fim do online) e `UIScene.ts` também foram mexidos pela equipe de multiplayer, mesmo com a regra "GameScene só da qa-mecanica" e "ninguém mexe em UIScene" desta rodada. Não quebra nada que verifiquei; fica para o verificador de multiplayer.

## Veredito

**DEVOLVER**: só a parte do atirador no R2-07.

- R2-07 (qa-estetica): a abelha atiradora de cima para em `right − 260`, que fica a 40 px do centro da lua (W−220, r 56, halo r 90), e continua em cima dela. Para sair do halo, ela precisa parar em x de tela ≤ ~935, por exemplo em `right − 360`. Outra saída é tirar essa abelha da faixa y 60–240 nas fases de noite. Depois, recapturar `stormflight/c5`.

## Volta 1 (orquestrador)

- R2-07: a abelha do alto passou a parar em `right − 360` (x de tela 920), fora do halo da lua
  (W − 220 ± 90 → 970–1150). `tsc` limpo. A recaptura de `stormflight/c5` fica para a rodada 3.
- Com isso os 14 itens ficam aceitos: rodada 2 **APROVADA**.
