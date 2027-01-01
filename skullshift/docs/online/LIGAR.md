# Ligar o online

O jogo está pronto. Falta só um projeto no Firebase, que apresenta os dois jogadores um ao outro; a partida vai direto de um aparelho para o outro. Você precisa de uma conta Google. Os nomes dos menus podem mudar um pouco no console.

## Passo a passo

1. **Criar o projeto.** Abra https://console.firebase.google.com e escolha **Criar projeto**. Dê um nome (ex.: `skullshift-online`). O Google Analytics pode ficar desligado. Fique no plano grátis (**Spark**).
2. **Ligar o login anônimo.** Em **Authentication** → **Vamos começar** → **Método de login** → **Anônimo** → **Ativar** → **Salvar**. O jogador não vê login nenhum.
3. **Criar o banco.** Em **Realtime Database** (não é o Firestore) → **Criar banco de dados**. Escolha a região mais perto dos jogadores (não dá para trocar depois) e **modo bloqueado**.
4. **Colar as regras.** No banco, aba **Regras**: apague tudo, cole o conteúdo inteiro de `firebase/database.rules.json` e aperte **Publicar**. São elas que impedem um estranho de ver os endereços de internet dos jogadores.
5. **Criar o app Web.** Na engrenagem → **Configurações do projeto** → **Seus apps** → botão **`</>`**. Dê um nome e registre (não precisa de Hosting). Copie o trecho que começa em `const firebaseConfig = {` e termina em `};`. Faça isto **depois** do passo 3: sem o banco, falta o campo `databaseURL`.
6. **Gravar no jogo.** Cole o trecho num arquivo, por exemplo `trecho.txt`, e rode na pasta `skullshift`:

   ```
   node scripts/online/ligar.cjs trecho.txt
   ```

   O script confere o login, o banco e as regras no servidor de verdade e diz o que faltou. Só grava em `src/net/firebase-config.ts` se tudo passar.
7. **Publicar.** Rode `npm run build` e publique como sempre. Os dois jogadores precisam da **mesma versão publicada**: dois builds diferentes não jogam juntos, mesmo com o mesmo código. Navegador e computador (Steam) têm de sair do mesmo build.
8. **Testar com dois aparelhos.** Um cria a sala, o outro digita o código. Teste primeiro com os dois no mesmo wi-fi e depois com um no 4G.

9. **Ligar as denúncias.** As regras do passo 4 já as incluem. Para ler e decidir, você precisa da chave de administrador: no console, engrenagem → **Configurações do projeto** → **Contas de serviço** → **Gerar nova chave privada**. Guarde o arquivo **fora da pasta do projeto** e aponte para ele ao rodar:

   ```
   GOOGLE_APPLICATION_CREDENTIALS=/caminho/chave.json node scripts/online/denuncias.cjs listar
   ```

   **Essa chave abre o banco inteiro.** Não mande a ninguém e não ponha no repositório. Se vazar, apague-a no mesmo lugar e gere outra. Combine consigo mesmo um dia da semana para olhar as denúncias e, uma vez por mês, rode `limpar --valer`, que apaga o que venceu. Tudo está em [DENUNCIAS.md](DENUNCIAS.md).
10. **Política de privacidade.** Publique o texto que está no fim de [DENUNCIAS.md](DENUNCIAS.md), com o seu contato, antes de abrir o online ao público.

Se as regras mudarem numa versão nova do jogo, repita o passo 4 **antes** de publicar o jogo.

Outros comandos: `node scripts/online/ligar.cjs --conferir` testa de novo o que está gravado; `--desligar` volta tudo a como era.

## Restringir a chave (recomendado)

Os dados do trecho não são segredo: vão dentro do jogo. Restringir serve para ninguém gastar a sua cota noutro site.

1. Abra https://console.cloud.google.com/apis/credentials, escolha o projeto e abra a chave "Browser key".
2. Em **Restrições de API**, deixe só **Identity Toolkit API** e **Token Service API**.
3. Em **Restrições de aplicativo** → **Sites**, ponha o endereço do jogo (ex.: `https://meusite.com/*`). **Pule este item se a versão de computador (Steam) também tiver online**: ela não roda num site e o Google pode recusar o login.
4. Confira: `node scripts/online/ligar.cjs --conferir --dominio https://meusite.com`

Não é preciso mexer em "Domínios autorizados" do Authentication: isso não vale para o login anônimo.

## Limites

- **Plano grátis.** O limite que mais importa é o de **conexões ao mesmo tempo** no Realtime Database. Cada jogador ocupa uma desde que cria ou entra numa sala até fechar o jogo ou a página. Os números mudam: confira em https://firebase.google.com/pricing. Os dados trocados são pouquíssimos.
- **Salas esquecidas.** A sala some quando quem criou sai ou cai. Um convite vale 2 horas (o jogo renova a hora enquanto quem criou espera), e uma sobra rara pode ser apagada por qualquer um depois de 12 horas. Se quiser limpar tudo, apague `rooms` no console, na aba Dados, quando ninguém estiver jogando.
- **Abuso.** As regras limitam o tamanho de cada mensagem, mas não quantas salas uma pessoa mal-intencionada cria. Se acontecer, o próximo passo é o App Check do Firebase (não está feito).

## Quando a ligação direta não abre (TURN)

Em parte das redes de celular (4G/5G com CGNAT) e de empresa, dois aparelhos não conseguem falar direto. O jogo então mostra "A ligação direta não abriu…". Não é defeito do Firebase, e não há conserto de graça garantido: o remédio é um servidor **TURN**, que repassa a partida no meio. Nenhum foi contratado.

Se um dia contratar, preencha `TURN_SERVERS` em `src/net/firebase-config.ts` (o exemplo está lá). Cuidado: **usuário e senha do TURN publicados no jogo ficam visíveis para qualquer um**, que pode gastar a sua franquia. Use um serviço com limite de consumo, e troque a senha de tempos em tempos. O certo, para muita gente, é uma senha temporária gerada por um servidor seu (não está feito).

## Testar sem projeto (para quem programa)

Com Java 11 ou mais novo, **fora da pasta do jogo**:

```
npx firebase-tools@14 emulators:start --only auth,database --project demo-skullshift --config /caminho/skullshift/firebase/firebase.json
```

(As versões 16 em diante pedem Java 25.) Com os emuladores ligados, na pasta `skullshift`:

- `node scripts/online/regras.cjs`: o que as regras deixam e o que negam (salas, denúncias, suspensões).
- `node scripts/online/e2e-denuncia.cjs`: da denúncia à suspensão, no navegador (precisa do jogo no ar; veja o começo do arquivo).
- `EMU=1 npx vitest run src/net/firebase.emu.test.ts`: o SDK de verdade, com queda e volta da internet.
- `npx vite --port 5173` e abrir `http://localhost:5173/?online=emulador` em duas janelas (só funciona em desenvolvimento).
- `BANCO=emulador node tests/e2e/online-lobby.cjs` e `BANCO=emulador node scripts/multiplayer/e2e-coop-online.cjs`: partidas inteiras.
