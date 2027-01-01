# Skullshift para computador (Steam)

Esta pasta empacota o build da web num app de computador com **Electron** e liga a **Steam**
com **steamworks.js**. O mesmo build roda na web, no celular (PWA) e aqui; o jogo descobre que
está no computador pela ponte `window.skullshiftSteam` (ver `src/game/platform.ts`).

## Rodar

```bash
cd skullshift && npm run build
cd desktop && npm install
npm start
```

`npm start` copia `../dist` para `desktop/game` e abre a janela. Sem a Steam aberta o jogo roda
normalmente, só sem conquistas e sem o nome da conta.

## Gerar os executáveis

```bash
npm run dist       # Windows e Linux (pasta pronta para subir no SteamPipe)
npm run dist:mac   # macOS (precisa rodar num Mac)
```

A saída fica em `desktop/dist/`. Suba a pasta de cada sistema como um depot no SteamPipe.

## O que a ponte faz

| No jogo | Na Steam |
|---|---|
| Conquista ganha (`announceAchievements`) | `achievement.activate('ACH_<ID>')` |
| Abrir o jogo com conquistas já no save | repassa todas uma vez por sessão |
| Nome do jogador "STEAM" na tela de controles | `localplayer.getName()` |
| Ajustes → Tela → Resolução da janela | redimensiona a janela (fora da tela cheia) |
| Ajustes → Tela → Modo de exibição / Monitor | janela, sem borda ou tela cheia no monitor escolhido; volta sozinha em 15 s sem resposta |
| Ajustes → Tela → Sincronia vertical | guardada em `janela.json` (pasta de dados do programa) e aplicada ao abrir, como a janela sem borda |
| Botão "✕ SAIR" no menu inicial | fecha o app |
| F11 | tela cheia |
| Shift+Tab | overlay da Steam |
| Save (todas as chaves `skullshift.*`) | **Steam Cloud**: arquivo `skullshift_save.json` |
| Fase, mapa, vila e menu | **Rich Presence** ("Minas dos Goblins 9 — Tesouro dos Goblins") |

## Steamworks SDK 1.65 (ponte nativa)

O `steamworks.js` parou na versão 0.4.0 e traz um SDK antigo: ele **não funciona** com as
bibliotecas do SDK 1.65 (falta o símbolo `SteamAPI_SteamApps_v008`). Por isso há uma ponte
própria em `native/` (C++ com Node-API, funciona em qualquer versão do Electron) compilada
contra o SDK que você baixa da Valve. O `main.cjs` usa a ponte nativa se ela existir e cai no
`steamworks.js` se não existir.

```bash
cd desktop
npm install
node native/build.cjs /caminho/steamworks_sdk_165.zip   # ou a pasta sdk/ já extraída
npm start
```

Para compilar é preciso um compilador C++ e Python 3:
- **Windows:** Visual Studio Build Tools, carga "Desenvolvimento para desktop com C++".
- **macOS:** `xcode-select --install`.
- **Linux:** `build-essential`.

Cada sistema compila a sua ponte (o `.node` do Windows sai no Windows, e assim por diante).
O SDK e a pasta `native/build/` não vão para o git (licença da Valve); o `electron-builder`
empacota o `.node` e a biblioteca da Steam ao lado dele.

### Rich Presence no painel

Envie `steam_richpresence.vdf` em Steamworks → Community → Rich Presence (token `#Status`).
Sem isso a Steam ignora o texto.

### Steam Cloud no painel

Em Steamworks → Application → Steam Cloud: cota de 1 arquivo e alguns MB bastam (o save tem
poucos KB). O preload compara a hora do save local com a da nuvem ao abrir e fica com o mais novo.

## Antes de publicar

1. Troque `480` em `steam_appid.txt` pelo App ID do jogo (480 é o Spacewar, o app de teste da Valve).
2. Cadastre as conquistas no painel do Steamworks com os nomes de API de `achievements.csv`
   (gerado por `node scripts/steam-achievements.cjs`, na pasta do jogo).
3. Ícones: o build da web já tem `icons/icon-512.png`; para Windows, gere um `.ico` e aponte em `build.win.icon`.
4. Os sprites do Tiny Swords permitem uso comercial, mas não redistribuir os arquivos soltos:
   o empacotamento em `asar` atende a isso.
