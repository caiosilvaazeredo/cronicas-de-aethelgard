---
name: musica-jogo
description: Equipe de 17 agentes que revisa e melhora a trilha do Skullshift (composição, melodia, harmonia, arranjo e encaixe com cada fase) aprendendo com a técnica de outros jogos. Dois pesquisam referências, três criticam, quatro compõem com arquivos exclusivos, sete "escolas" (Koji Kondo, Yoko Shimomura, Nobuo Uematsu, Lena Raine, Gustavo Santaolalla, Setsuo Yamamoto, Masato Nakamura) estudam, criticam, criam e se revisam mirando em arranjos de jogos clássicos e famosos, e um verifica com gravações de antes e depois. Use quando pedirem para revisar, melhorar ou compor músicas do jogo.
---

# Música do Skullshift (17 agentes, em rodadas)

Regras: `skullshift/docs/musica/GUIA.md`. Tudo da rodada N em `skullshift/docs/musica/rodadas/N/`.

| Papel | Agentes (`.claude/agents/mus-*.md`) |
|---|---|
| Referências | `mus-ref-melodia`, `mus-ref-arranjo` |
| Criticar | `mus-val-melodia`, `mus-val-harmonia`, `mus-val-arranjo` |
| Compor | `mus-comp-comeco`, `mus-comp-meio`, `mus-comp-fim`, `mus-comp-acao` |
| Escolas (jogos clássicos) | `mus-koji-kondo`, `mus-yoko-shimomura`, `mus-nobuo-uematsu`, `mus-lena-raine`, `mus-gustavo-santaolalla`, `mus-setsuo-yamamoto`, `mus-masato-nakamura` |
| Aprovar | `mus-verificador` |

Tipo não registrado na sessão: lance `general-purpose` com "Você é o agente mus-X. Leia e siga `.claude/agents/mus-X.md`. Rodada N."

1. **Dossiê**: `analisar.mjs <tema> <fase> --notas` de tudo numa pasta de rascunho, e cópia de `src/game/themes` de antes.
2. **Referências e crítica** em paralelo -> `achados/`.
3. **Plano** (quem conduz a sessão): `PLANO.md`, com o que cada compositor muda, a técnica, o aceite e o que não tocar.
4. **Motor** (`score.ts`, `music.ts`), se o plano pedir: antes dos compositores, por quem conduz.
5. **Compor** em paralelo, arquivos exclusivos. 6. Testes. 7. **Verificar** (no máximo 2 voltas).
8. `RELATORIO.md`, `HANDOFF.md`, commit, e gravações de antes e depois para o dono ouvir: só ele julga o som.

## Instrumentos (pedido do dono: pluralidade)
A partitura (`src/game/themes/`) é escrita a duas vozes; quem toca é decidido em `src/game/ensembles.ts`, um conjunto por música (as tabelas ficam em `src/game/conjuntos/`, um arquivo por escola):
regional, orquestra, câmara, jazz, banda, metal melódico, piano ou viola sozinhos. O menu continua ocarina e violão.
Antes de fechar: `node scripts/musica/mesa.cjs <tema>` (o canto não pode ficar mais de 5 dB abaixo do resto) e, mudando conjunto,
`--volumes`. Em seção com `gui`, as duas vozes precisam de timbres bem diferentes. Instrumento novo: `scripts/musica/amostras.py`.
Cada escola cuida também dos conjuntos das suas músicas. As composições da rodada 1 agradaram ao dono: mudar só com motivo.

Donos dos conjuntos: Kondo `mare-pradaria.ts`; Shimomura `chefes.ts`; Uematsu `voos-centro.ts`; Raine `ceu-bosque.ts`;
Santaolalla `teias-minas.ts`; Yamamoto `acao.ts`; Nakamura `lagoa-reino.ts`. `base.ts`, o motor e `volumes.ts` são de quem conduz.

## Rodada das escolas (arranjos de jogos clássicos e famosos)
Depois de uma rodada comum. As sete escolas aprendem a técnica de um compositor, sem copiar nada dele:
**estudo** -> **crítica** dos próprios temas -> **criação** (arquivos exclusivos, na ficha de cada uma) -> **revisão por afinidade** ->
ajustes -> `mus-verificador`. Revisão por afinidade (quem compõe parecido lê o outro, nos
dois sentidos): Kondo e Nakamura (gancho, melodia de plataforma); Shimomura e Yamamoto (luta e ação, chefes em dupla); Shimomura e
Uematsu (drama, tema de personagem); Raine e Santaolalla (textura, silêncio, atmosfera).
Chame sempre o mesmo agente entre as fases, para ele não perder o contexto.
Chefes: Shimomura e Yamamoto em dupla, cinco reis cada um (divisão nas fichas), e um revisa os reis do outro.
