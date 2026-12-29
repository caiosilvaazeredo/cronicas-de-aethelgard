#!/bin/sh
# Atualiza uma cópia de teste com arquivos do projeto: sh scripts/responsivo/copiar.sh <copia> src/a.ts src/b.ts
D=$1; shift; for f in "$@"; do mkdir -p "$D/$(dirname "$f")" && cp "$f" "$D/$f" && echo "ok $f"; done
