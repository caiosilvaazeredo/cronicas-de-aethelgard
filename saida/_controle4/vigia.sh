#!/bin/bash
# Espera o próximo marco (nº de resumos em saida/e4-principal) ou o fim do processo; faz backup a cada 30 min.
cd /home/user/cronicas-de-aethelgard
ALVO=$1; ultimo=$(date +%s)
while true; do
  n=$(ls saida/e4-principal/*/resumo.json 2>/dev/null | wc -l)
  if [ "$n" -ge "$ALVO" ]; then echo "marco: $n sessões"; break; fi
  for m in PARADA COMPLETA REFAZER; do [ -f saida/_controle4/$m ] && { echo "marca $m: $(cat saida/_controle4/$m)"; break 2; }; done
  if [ $(( $(date +%s) - ultimo )) -ge 1800 ]; then /home/user/cronicas-de-aethelgard/saida/_controle4/backup.sh >/dev/null 2>&1; ultimo=$(date +%s); fi
  sleep 60
done
/home/user/cronicas-de-aethelgard/saida/_controle4/backup.sh 2>&1 | tail -1
