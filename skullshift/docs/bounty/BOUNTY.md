# Caça às falhas: como funciona e como ligar

Regras para quem joga: [REGRAS.md](REGRAS.md). Registro: [falhas.json](falhas.json).

## Ligar (uma vez, na máquina do dono)

1. `node scripts/bounty/chave.cjs` cria o par. A privada fica em `~/.skullshift/bounty-privada.pem` (só a sua conta
   lê; com `SKULLSHIFT_BOUNTY_SENHA`, cifrada). O script recusa gravar dentro de repositório e sobrescrever.
   **Faça uma cópia de segurança fora do computador.**
2. Commit de `src/data/bountykey.json` (é a pública) e publique. Antes disso a tela diz "em breve".
3. No GitHub: Settings > Security > **Private vulnerability reporting: ligar**. Sem isso o botão AVISAR EM
   PARTICULAR abre uma página que não funciona.

## Dia a dia

```
node scripts/bounty/falhas.cjs nova "Porta da fase 2 não abre" --gravidade alta --issue 12 --jogador SK-...
node scripts/bounty/falhas.cjs reconhecer F-0001
node scripts/bounty/falhas.cjs corrigir F-0001 --commit <hash>
node scripts/bounty/premiar.cjs F-0001 --jogador SK-...
```

O último imprime o texto para mandar à pessoa e refaz `src/data/premios.json`; commit e push, e o jogo dela busca
sozinho. Também há `recusar`, `repetida`, `reabrir`, `nova --segredo` (esconde o assunto de falha de segurança)
e `premiar.cjs --revogar | --restaurar F-0001`. Chave vazou: `chave.cjs --trocar --em <outro arquivo>` e `premiar.cjs --lista`.

## Por que não dá para falsificar

- Prêmio = `SKB1.<falha, gravidade, jogador>.<assinatura>`, ECDSA P-256. O jogo só tem a pública.
- O jogador ali é um resumo de (código + falha): não mostra quem é, e não liga dois prêmios da mesma pessoa.
- O código público sai de um segredo que fica no aparelho. Copiar o código de uma issue não dá o prêmio.
- O save guarda o texto assinado, e tudo é conferido de novo ao abrir. Marcar "ganhou" à mão não adianta.
- A lista tem número que só sobe: uma lista velha não desfaz uma revogação já recebida.

**Limites honestos.** Quem altera o próprio código do jogo consegue ver a roupa nele mesmo (só nele: no online
ninguém vê a roupa do outro). Revogação só chega com internet. Quem passa a chave de recuperação a alguém passa
os prêmios junto. Se a privada vazar, só trocar a chave resolve. Quem liga a issue ao prêmio pelo número da
falha pode deduzir de quem é, porque a issue é pública.

## Peças

| Arquivo | O quê |
|---|---|
| `src/game/bounty.ts` | código do jogador, conferência, lista, revogação, guarda com cópia |
| `src/game/bugreport.ts` | partes do relato, link da issue, foto; `setReportSender(fn)` liga o envio por Firebase |
| `src/scenes/BountyScene.ts` | a tela; `openBounty(cena, 'title' ou 'over')` abre de qualquer lugar |
| `src/game/cacafalhas.ts` | a roupa, desenhada por código sobre a arte existente |
| `src/game/ossianskin.ts` | veste na hora do desenho: textura, quadro, corpo e animação do sprite não mudam |

Nova cena com o Ossian: `dress(this.add.sprite(..., 'skull_idle'))`. Não vista inimigos, vizinhos nem o P2.

## Testes (chave efêmera, nada sai da máquina)

- `npx vitest run src/game/bounty.test.ts src/game/bugreport.test.ts src/game/cacafalhas.test.ts`
- Com `npx vite --port 5381` no ar e `BASE=http://localhost:5381`:
  `scripts/bounty/e2e.cjs` (relato ao prêmio), `online.cjs` (a mesma partida com e sem a roupa) e `roupa.cjs` (capturas).
- Última rodada do `online.cjs`: Versus, 900 quadros, 31 resumos comparados, 0 diferentes, 271 desenhos vestidos
  numa aba e 0 na outra. Coop, 910 quadros, 31 resumos, 0 diferentes (lá a roupa não aparece: são Pico e Bolota).

## Não verificado

- GitHub de verdade (abrir a issue, aviso particular, busca da lista): os testes atendem no lugar dele.
- Safari, Firefox e celular de verdade; Windows (a permissão restrita da privada lá depende da pasta do usuário).
- Steam: as três conquistas estão em `desktop/achievements.csv`, mas precisam ser cadastradas como ocultas no painel.
