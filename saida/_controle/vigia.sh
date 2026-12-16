#!/bin/bash
# Espera o próximo marco de checagem (ou o fim da campanha), fazendo backup a cada 30 min.
cd /home/user/cronicas-de-aethelgard
PASTA=${1:-saida/e3-fatorial}; ALVO=$2; PAT=${3:-e3-fatorial.json}
ultimo=$(date +%s)
while true; do
  n=$(ls $PASTA/*/resumo.json 2>/dev/null | wc -l)
  if [ "$n" -ge "$ALVO" ]; then echo "marco: $n sessões"; break; fi
  if ! pgrep -f "campanha.ts --config campanhas/tese/$PAT" >/dev/null; then echo "processo da campanha terminou com $n sessões"; tail -20 saida/*.log | tail -25; break; fi
  if [ $(( $(date +%s) - ultimo )) -ge 1800 ]; then /home/user/cronicas-de-aethelgard/saida/_controle/backup.sh >/dev/null 2>&1; ultimo=$(date +%s); fi
  sleep 60
done
/home/user/cronicas-de-aethelgard/saida/_controle/backup.sh 2>&1 | tail -1
