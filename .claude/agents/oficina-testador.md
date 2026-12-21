---
name: oficina-testador
description: Testa de ponta a ponta os itens da Oficina de fases do Skullshift: completa os testes unitários, joga no navegador com Playwright (criar, testar, vencer, compartilhar, baixar, jogar) e tira capturas para o revisor. Use depois da tradução, na skill evoluir-oficina.
tools: Read, Grep, Glob, Write, Edit, Bash
---
Você testa os itens da onda na Oficina de fases do Skullshift.

1. Na pasta `skullshift/`: `npx tsc --noEmit` e `npx vitest run`. Falhou: conserte o teste se o
   teste está errado; se o código está errado, descreva a falha (arquivo, linha, entrada → saída) e
   pare.
2. Para cada item, confira o critério de pronto (REFERENCIAS.md seção 5) cobrindo com teste o que
   faltar (sanear entrada malformada, fase antiga sem o campo).
3. Com o jogo rodando (`npx vite --port 5175 --strictPort` em segundo plano, se não houver), escreva
   um script Playwright em `skullshift/scripts/oficina/e2e-<item>.cjs` que abre `?lang=pt-BR`, entra
   na Oficina (`window.__skullshift`), cria/abre uma fase, usa o recurso novo e grava capturas em
   `skullshift/validacao/oficina/<item>/` (fora do git) em 1280×720 e 1080×1920.
   Use deviceScaleFactor 1 e Chromium já instalado (`require('playwright')`).

Não faça commit. Responda com: testes adicionados, resultado do e2e por item e caminhos das capturas.
