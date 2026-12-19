# Artes candidatas para a Steam (50)

Numeradas por recomendação: **01 é a minha primeira escolha**, 50 a última. O nome diz o tipo de arte,
o tamanho exato que a Steam pede e a ideia: `NN_<tipo>_<LxA>_<ideia>.png`.

## O kit que eu subiria hoje

| Campo no Steamworks | Arte | Por quê |
|---|---|---|
| Capa da biblioteca (600x900) | `01` | Conta o jogo numa imagem: a caveira no centro e as formas em que ela se transforma em volta. Lê bem pequena. |
| Hero da biblioteca (3840x1240) | `02` | Três mundos em faixas diagonais, sem texto (a Steam põe a logo por cima). Centro livre para a logo. |
| Logo da biblioteca (1280x720, PNG transparente) | `03` | A logo inteira e larga. A `logo_1280x720.png` antiga da pasta acima está cortada ("SKULLSHI"): troque por esta. |
| Header (920x430) | `04` | Mesma ideia da capa, no formato largo. |
| Cápsula principal (1232x706) | `05` | Um chefe na cara: a melhor imagem para chamar clique na vitrine. |
| Cápsula pequena (462x174) | `08` | Logo grande e legível; a caveira de lado dá o tom. |
| Cápsula vertical (748x896) | `09` | Versão da capa 01 no formato da vertical. |
| Fundo da página (1438x810) | `10` | Desfocado e escuro, não briga com o texto da página. |

As outras são alternativas na mesma linha (chefes, xamã, mundos, versões minimalistas, frase em PT/EN,
versus) para testar, trocar por temporada ou usar em eventos.

## Lista completa

| # | Tipo | Ideia |
|---|---|---|
| 01 | capa | caveira e formas |
| 02 | hero | três mundos (Maré, Forja, Céu) |
| 03 | logo | horizontal |
| 04 | header | caveira e formas |
| 05 | cápsula principal | chefe Minotauro |
| 06 | capa | chefe Aranha-Rainha |
| 07 | hero | vulcão panorâmico |
| 08 | cápsula pequena | logo e caveira |
| 09 | cápsula vertical | caveira e formas |
| 10 | fundo | Portal das Asas desfocado |
| 11 | capa | Xamã e caveira |
| 12 | header | chefe Minotauro |
| 13 | hero | voo (fase de tiro) |
| 14 | cápsula principal | caveira e formas |
| 15 | logo | empilhada |
| 16 | capa | chefe Minotauro |
| 17 | header | três mundos (Maré, Forja, Teias) |
| 18 | hero | Ninho das Teias |
| 19 | cápsula vertical | chefe Aranha-Rainha |
| 20 | cápsula pequena | só a logo |
| 21 | capa | minimalista |
| 22 | cápsula principal | três mundos (Pradaria, Forja, Céu) |
| 23 | fundo | vulcão desfocado |
| 24 | hero | fila das formas na Pradaria |
| 25 | header | Xamã e caveira |
| 26 | capa | morcego no Portal das Asas |
| 27 | cápsula vertical | Xamã e caveira |
| 28 | cápsula principal | voo noturno |
| 29 | logo | com a caveira |
| 30 | capa | tubarão no navio |
| 31 | hero | céu de brasa |
| 32 | header | logo no roxo |
| 33 | cápsula pequena | chefe Minotauro |
| 34 | capa | aranha nas teias |
| 35 | cápsula principal | Xamã e caveira |
| 36 | cápsula vertical | minimalista |
| 37 | fundo | Maré desfocada |
| 38 | capa | gnoll na Pradaria |
| 39 | hero | Forja |
| 40 | header | chefe Aranha-Rainha |
| 41 | cápsula principal | minimalista |
| 42 | capa | frase "Uma caveira. Mil formas." (PT) |
| 43 | capa | frase "One skull. Endless shapes." (EN) |
| 44 | cápsula pequena | três mundos |
| 45 | cápsula vertical | morcego |
| 46 | logo | com as formas |
| 47 | header | frase (PT) |
| 48 | capa | versus |
| 49 | fundo | céu de brasa desfocado |
| 50 | cápsula principal | frase (EN) |

## Regras da Steam que valem para todas

- Capa, header e cápsulas precisam da logo legível; o hero **não** pode ter logo nem texto (a Steam
  sobrepõe a logo da biblioteca). As heros daqui não têm texto.
- As frases (42, 43, 47, 50) ficam para páginas localizadas: use a PT só na loja em português.
- Arte da Steam não pode ter selo de prêmio, desconto ou "em breve" (por isso nenhuma tem).

## Como refazer

Em `marketing/tools`:

```
python3 steam/sprites.py                                # recorta os sprites (pasta steam/spr, fora do git)
BASE=http://localhost:5174 node steam/captura.cjs       # cenários limpos em 3840x2160 (steam/cap)
node steam/gerar.cjs                                    # as 50 artes (ou só alguns números: node steam/gerar.cjs 1 4 9)
```

Os quadros de chefe e de voo (`steam/cap/acao_*.jpg`) vêm das cenas gravadas para o trailer (`clips/`).
