---
name: arte-jogo
description: Equipe de arte do Skullshift (12 agentes). 5 validadores avaliam a arte criada em código (não os sprites originais do Tiny Swords que o usuário forneceu) contra o estilo Tiny Swords, um coordenador prioriza, 5 artistas corrigem e melhoram (personagens, cenário, efeitos, interface, mundos) mantendo o estilo, e um verificador aprova com antes/depois. Use quando pedirem para validar, revisar, melhorar ou padronizar sprites, pixel art, desenhos ou a qualidade visual dos gráficos.
---

# Arte do Skullshift (em rodadas)

Argumento: número da rodada (padrão: a próxima que não existe em `skullshift/docs/arte/rodadas/`).
Estilo de referência: os sprites originais do **Tiny Swords** em `skullshift/public/assets/` (não vão para o git).
Só a arte **criada em código** é avaliada e mexida (desenhos em `Px`, recolors, bakes, texturas geradas).

## Agentes (`.claude/agents/arte-*.md`)

| Família | Validador | Artista | Arquivos (dono) |
|---|---|---|---|
| Personagens (variantes, elites, acessórios, aliados, chefes) | `arte-val-personagens` | `arte-px-personagens` | `variants.ts`, `sheets.ts`, `kingsart.ts`, `gnollart.ts`, `sharkart.ts`, `crabart.ts`, desenho em `finale.ts`/`merchantboss.ts` |
| Cenário (props, casas, plataformas, mecanismos) | `arte-val-cenario` | `arte-px-cenario` | `propart.ts`, `ui/props.ts`, `houses.ts`, `fieldart.ts`, `seaart.ts`, desenho em `level.ts` |
| Efeitos (partículas, projéteis, defesa, transformação) | `arte-val-efeitos` | `arte-px-efeitos` | `fx.ts`, `secretfx.ts`, texturas em `BootScene.ts`, desenho em `shmup.ts` |
| Interface (HUD, ícones, Empório, mapa) | `arte-val-interface` | `arte-px-interface` | `ui/shopart.ts`, `game/Hud.ts`, `ui/loading.ts`, `ui/levelup.ts`, desenho em `UIScene.ts` |
| Mundos (céus, fundos, água/lava, tiles, mapas) | `arte-val-mundos` | `arte-px-mundos` | `backdropart.ts`, `ui/pixelart.ts` (biblioteca comum), `bake.ts`, desenho em `WorldScene.ts`/`MapScene.ts` |

Mais `arte-coordenador` e `arte-verificador`. Se os tipos não estiverem registrados na sessão, lance
`general-purpose` com "Você é o agente arte-X. Leia e siga `.claude/agents/arte-X.md`. Rodada N."

## Fluxo de uma rodada N

1. **Preparar**: `git status` limpo; cópia congelada do jogo no ar na porta 5174 (como na skill `qualidade-jogo`).
2. **Catálogo**: `node scripts/arte/catalogo.cjs --base http://localhost:5174 --saida validacao/arte/rodada-N`
   (~10 min) → `catalogo.json`, `texturas/<família>/`, `pranchas/<família>-*.png`, `referencias.png`. Use também as
   capturas de fase mais recentes (`validacao/qualidade/rodada-*/fases/`).
3. **Validar**: os 5 validadores em paralelo → `docs/arte/rodadas/N/achados/arte-val-<família>.md`.
4. **Priorizar**: `arte-coordenador` → `docs/arte/rodadas/N/PRIORIDADES.md` (≤ 15 correções, um arquivo = um dono).
5. **Corrigir**: os 5 artistas em paralelo, cada um só nos seus arquivos. Artista sem item não é lançado.
6. **Juntar**: `npx tsc --noEmit` e `npx vitest run`.
7. **Verificar**: atualize a cópia congelada e lance `arte-verificador`. DEVOLVER → volta ao artista (máx. 2 voltas).
8. **Fechar**: `docs/arte/rodadas/N/RELATORIO.md` com as pranchas antes/depois citadas, nota no `skullshift/HANDOFF.md`
   (seção "Arte (rodadas)"), um commit por rodada (português sem acentos no corpo), push. Fora do git: `validacao/`,
   sprites originais, fontes.
9. **Relatar** ao usuário com as pranchas antes/depois (`SendUserFile`).

## Regras

- Nunca alterar nem versionar os sprites originais do Tiny Swords; arte nova sai em código (`Px`) ou recolor deles.
- Não trocar a chave nem o tamanho de uma textura sem ajustar quem a usa no mesmo arquivo do dono.
- Se esta skill e a `qualidade-jogo` rodarem perto uma da outra, nunca ao mesmo tempo nos mesmos arquivos.
