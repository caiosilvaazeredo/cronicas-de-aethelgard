# Plano de testes e qualidade do Skullshift (multiagente)

22 agentes: **16 testadores** (cada um olha o jogo por uma lente), **1 coordenador** (junta, prioriza e
divide), **4 melhoradores** (mecânica, estética, dinâmica, roteiro) e **1 verificador** (regressão e aprovação).
A orquestração está na skill `.claude/skills/qualidade-jogo/SKILL.md`; os agentes em `.claude/agents/qa-*.md`.
Base do que o jogo deve ser: `docs/qualidade/GDD.md`.

## 1. Bases teóricas (o que cada lente usa)

| Base | Ideia usada aqui | Quem usa |
|---|---|---|
| **MDA** (Hunicke, LeBlanc, Zubek, 2004) | Mecânica → Dinâmica → Estética. O designer mexe na mecânica; o jogador sente a estética. Todo achado diz em que camada está e qual estética do GDD §6 ele fere. | todos; o coordenador classifica |
| **Book of Lenses** (Jesse Schell) | Perguntas fixas por lente: Lente do Prazer Essencial, da Curiosidade, do Problema, da Habilidade vs. Sorte, da Recompensa, do Fluxo, da Imaginação. | cada testador tem 2–3 lentes |
| **Fluxo** (Csikszentmihalyi) | Desafio acompanha a habilidade; ansiedade (muito difícil) e tédio (muito fácil) são defeitos. | dificuldade, chefes, level design |
| **Theory of Fun** (Raph Koster) | Diversão é aprender padrões; quando o padrão acaba, o tédio vem. Cada mundo precisa de padrão novo. | level design, formas |
| **Game Feel** (Steve Swink) | Entrada → resposta em tempo real → contexto simulado → polimento. Mede-se em quadros e pixels. | sensação, combate |
| **Juice** (Jonasson e Purho) | Retorno exagerado e imediato (tremida, partícula, som) — sem esconder a leitura. | sensação, visual, áudio |
| **Kishōtenketsu** (design da Nintendo) | Ensinar → desenvolver → torcer → concluir dentro da fase. | level design |
| **PENS / Autodeterminação** (Ryan, Rigby, Przybylski) | Competência, autonomia e relação. | progressão, social |
| **Heurísticas PLAY** (Desurvire e Wiberg) | Jogabilidade, mecânica, usabilidade, história. Checklist de usabilidade de jogos. | interface |
| **Game Accessibility Guidelines** (básico/intermediário) | Remapear, texto legível, contraste, sem depender só de cor, aviso de flashes, ajuda motora. | acessibilidade |
| **Playcentric / playtesting** (Tracy Fullerton) | Testar cedo e sempre, com objetivo claro e evidência gravada. Robôs fazem o papel de jogadores de perfis diferentes. | todos (coletor de evidências) |
| **Interesting choices** (Sid Meier) | Uma escolha só é boa se tiver troca (troca de forma, compra no Empório, reserva). | formas, progressão |
| **Jornada do Herói / três atos** (Campbell, Vogler) e **preparação e pagamento** | Arco do protagonista, gancho, virada, clímax; toda pista plantada é paga e todo pagamento foi plantado. | enredo, roteiro |
| **Ludonarrativa** (Clint Hocking) | A mecânica tem de contar a mesma história que o texto (virar o inimigo, quebrar selos). | enredo, roteiro |
| **Lemarchand (atenção)** | Atenção reflexa (o que chama o olho) e executiva (o que o jogador decide olhar). Texto por cima de texto é defeito. | visual, interface, narrativa |

## 2. Escala de gravidade

| Nível | Nome | Regra |
|---|---|---|
| S1 | Bloqueante | trava, perde progresso, impede terminar fase/modo, erro de código |
| S2 | Grave | quebra um pilar do GDD (ex.: dano sem aviso, forma inútil, texto ilegível) |
| S3 | Médio | atrapalha a experiência, tem contorno |
| S4 | Leve | polimento |

Prioridade = gravidade × alcance (quantas fases/telas) ÷ custo. O coordenador ordena por isso.

## 3. Formato de um achado

```
### <ID> — <título curto>
- Lente: <ex.: Game Feel / Fluxo>   Camada MDA: mecânica | dinâmica | estética
- Gravidade: S1–S4   Alcance: <fases/telas>   Custo estimado: P/M/G
- Evidência: <arquivo da captura, linha do log do robô, trecho de código com caminho:linha>
- Por quê: <qual pilar/estética do GDD fere>
- Proposta: <mudança concreta e pequena>   Dono sugerido: mecanica | estetica | dinamica
```

## 4. Evidências (o que o coletor junta)

`node scripts/qualidade/coletar.cjs --base http://localhost:5175 --saida validacao/qualidade/rodada-N`
(fora do git) gera:

- `dados.json`: constantes de movimento e combate, formas (vida, velocidade, golpe), inimigos, chefes,
  preços do Empório, XP, fases por área, mecanismos por fase, falas por fase (contagem e tamanho).
- `robos/`: relatórios dos robôs (agressivo, cauteloso, explorador) em todas as fases: progresso, mortes,
  tempo parado, erros de página.
- `capturas/`: telas de menus e modos (1280×720 e 1080×1920) e de uma fase por mundo + chefes + voo.
- `sensacao.json`: medidas de game feel com o jogo rodando (altura e tempo do pulo, pulo duplo, velocidade,
  pique, investida, tempo do golpe até o dano, janela do contra, tempo de transformação).
- `erros.txt`: erros de página e de console de tudo acima.

Testadores **não abrem o navegador** (a máquina tem 4 núcleos): leem o pacote e o código.

## 5. Ciclo

1. **Coletar** evidências (coletor).
2. **Testar**: 16 testadores em paralelo → `docs/qualidade/rodadas/N/achados/<agente>.md`.
3. **Triar**: coordenador → `docs/qualidade/rodadas/N/PRIORIDADES.md` (no máximo ~12 mudanças por rodada,
   cada uma com um dono e a lista exata de arquivos; um arquivo, um dono).
4. **Melhorar**: mecânica, estética, dinâmica e roteiro em paralelo, só nos arquivos da lista.
5. **Verificar**: verificador roda `tsc`, `vitest`, robôs nas fases mexidas, capturas antes/depois;
   APROVADO ou DEVOLVER (no máximo 2 voltas).
6. **Fechar**: `docs/qualidade/rodadas/N/RELATORIO.md`, um commit por rodada, HANDOFF atualizado.

## 6. Metas mensuráveis

| Métrica | Meta | Fonte |
|---|---|---|
| Erros de página | 0 | robôs, coletor |
| Fases em que o robô explorador fica parado ≥ 8 turnos com < 15% de progresso | 0 (exceto as de propósito, listadas) | robôs |
| Mortes do robô cauteloso nos mundos 1–2 | ≤ 2 por fase, pela **mediana de 3 rodadas com semente** (R4-12: `robos/mediana.txt`; conta só mortes, as feridas do mar vão em coluna à parte). A semente fixa as escolhas do robô, mas o jogo corre em tempo real: a mesma semente não repete o resultado exato, por isso vale a mediana | robôs |
| Cauteloso, mundos 1–2: vidas gastas (mortes + feridas) | ≤ 3 por fase, pela mediana (R5-09: coluna `vidas(med)` da `robos/mediana.txt`; onde fere em `listaFeridas`) | robôs |
| Tempo de entrada → resposta (pulo, golpe) | ≤ 1 quadro de lógica | sensação |
| Janela do contra | 150–200 ms | sensação |
| Texto por cima de texto | 0 telas | capturas |
| Contraste do texto de HUD | ≥ 4,5:1 | capturas |
| Testes | `tsc` limpo, `vitest` 100% | verificador |

## 7. Os 22 agentes

| # | Agente | Papel | Lentes |
|---|---|---|---|
| 1 | `qa-sensacao` | game feel: pulo, corrida, investida, resposta | Swink, Juice |
| 2 | `qa-combate` | golpes, defesa, contra, hitbox, aviso dos inimigos | Habilidade vs. Sorte, pilar P2 |
| 3 | `qa-formas` | as 11 formas: utilidade, equilíbrio, escolhas | Interesting choices, pilar P1 |
| 4 | `qa-level-design` | ritmo da fase, ensino, alcance, segredos | Kishōtenketsu, Koster |
| 5 | `qa-chefes` | padrões, aviso, justiça, duração, 3 partes | Fluxo, Problema |
| 6 | `qa-voo` | fases de tiro: leitura, densidade, montarias | Fluxo, Juice |
| 7 | `qa-dificuldade` | curva por mundo e dificuldade, mortes dos robôs | Fluxo, PENS (competência) |
| 8 | `qa-progressao` | ouro, XP, Empório, recompensas, desbloqueios | Recompensa, PENS (autonomia) |
| 9 | `qa-visual` | leitura da cena, paleta, escala, consistência Tiny Swords | Lemarchand, pilar P5 |
| 10 | `qa-audio` | música por mundo, efeitos por ação, mixagem | Juice, Prazer Essencial |
| 11 | `qa-interface` | HUD, menus, navegação, toque, em pé | PLAY, Lemarchand |
| 12 | `qa-acessibilidade` | controles, texto, cor, flashes, ajuda | Game Accessibility Guidelines |
| 13 | `qa-narrativa` | coerência da lore, ritmo das falas, pistas | Curiosidade, pilar P4 |
| 14 | `qa-tecnico` | erros, desempenho, memória, saves | Playcentric (estabilidade) |
| 15 | `qa-social` | versus, online, Oficina | PENS (relação), Expressão |
| 16 | `qa-enredo` | estrutura da história: arco, atos, pistas e pagamentos, revelação, finais | Jornada do Herói, ludonarrativa |
| 17 | `qa-coordenador` | tria, prioriza e divide | MDA, gravidade × alcance |
| 18 | `qa-mecanica` | melhora regras, física, IA, formas | MDA (mecânica) |
| 19 | `qa-estetica` | melhora arte em código, efeitos, som, HUD | MDA (estética), Juice |
| 20 | `qa-dinamica` | melhora fases, dificuldade, ritmo, economia | MDA (dinâmica), Fluxo |
| 21 | `qa-roteiro` | melhora falas, capítulos, pistas e finais dentro do cânone | preparação e pagamento, P4 |
| 22 | `qa-verificador` | regressão, métricas antes/depois, aprova | Playcentric |
