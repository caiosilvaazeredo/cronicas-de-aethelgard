# Qualidade · Rodada 4 · Relatório

**Resultado: APROVADA com 11 de 12** (2 voltas; R4-05 vai ao backlog). Coleta em 0091dcb
(`validacao/qualidade/rodada-4/`), 16 achados em `achados/`, prioridades em `PRIORIDADES.md`, verificação em
`VERIFICACAO.md` (volta 1 em f41703c, volta 2 em b3734df). Rodou junto com o coop v1.2, a arte R3 e a
multiplayer R3; durante a rodada outra sessão trouxe a música nova e o voo refeito (juntados por merge).

## O que mudou

| Item | Mudança | Dono |
|---|---|---|
| R4-01 | HUD solo sem "PLAYER 1": "OSSIAN" pequeno, vidas junto do avatar, "Jogador N" como nome padrão | estética |
| R4-02 | Perigos do mar (bala, água-viva, coral) ferem em vez de matar no Fácil e no Padrão, só na história; a ferida gasta uma vida mas conta em `wounds`, fora das mortes; causa `hazard` no mapa de mortes | mecânica |
| R4-03 | Bosque, Minas e Lagoa sem inimigo no pouso do 1º vão | dinâmica |
| R4-04 | Recife c1 com uma regra só (maré no chão baixo), sem coral no pouso | dinâmica |
| R4-06 | Vidas cheias ao fechar o portão do rei (Fácil e Padrão) | mecânica |
| R4-07 | Falas e lembranças do voo destravadas, balão segue a montaria; textos sem chuva/anoitecer falsos | mecânica, roteiro |
| R4-08 | Empório em ondas: os 7 itens chegam ao longo dos reis, carta trancada com cadeado | dinâmica |
| R4-09 | "Tamanho do texto" chega às placas e às lembranças (que cabem na tela em pé) | dinâmica, mecânica |
| R4-10 | Goblin-tocha e panda só acertam atrás no quadro certo | mecânica |
| R4-11 | Picareta sobe no máximo 2 blocos | mecânica |
| R4-12 | Robôs com semente e mediana de 3 rodadas; mortes e feridas em colunas; fases de rei na história | dinâmica |

Também: `spiderSense` passou do relógio do navegador para o da cena (não dessincroniza o online); o robô
cauteloso vê a rocha rolando (compare com cuidado com números antigos).

## Medidas (antes → depois, mediana de 3)

- Mortes por perigo do mar na Maré: várias por fase → 0 (aceite trocado na volta 2: o resto das mortes da Maré é
  golpe de inimigo e água, que o R4-02 não alcança).
- Mortes de água do cauteloso no 1º vão (Bosque/Minas/Lagoa): 0/0/4 → 0/0/0.
- Recife: explorador 5 → 3 mortes. Boneyard: mortes antes de x 1280 3/4/3 → 2/1/0.
- Lembrança em pé: texto de 351 a 929 numa área visível de 301 a 979. Placas 14 px a 100%, 21 px a 150%.
- Testes: 1164/1164 (depois do merge com a música e o voo novos).

## Backlog para a rodada 5

- R4-05 resto: boneyard do cauteloso 4 mortes e 22% (pede ≤ 3 e ≥ 25%); quem derruba agora é a rocha do c1
  (`[1,3,3,1,3200]`, x ≈ 1490–1540).
- Maré ainda é o mundo que mais mata (cauteloso 23, explorador 24 contra Forja 20): golpes e água; `undersea` 4.
- A repetição exata com a mesma semente não sai (o jogo corre em tempo real); vale a mediana.
- Coop (dono coop, v1.3): AU4-01 (aparar e defender o troll com o mesmo som), D1–D9 da REVISAO-v1.2.
- FOR4-04 (abelha), A11Y4-01 (rede de segurança, escudo de osso), VOO-04 (em pé no voo), LD4-02 (38 fases com
  cenários repetidos), SOC-18 e QI4-04 (menu de modos), TEC-02 (folhas enormes no boot, para a arte).
