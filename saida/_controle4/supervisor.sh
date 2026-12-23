#!/bin/bash
# Supervisor da coleta do Estudo 4: reinicia a campanha quando o processo morre, faz backup a cada 30 min
# e aplica as condições de parada do pré-registro. Uma instância só (flock).
R=/home/user/cronicas-de-aethelgard; C=$R/saida/_controle4; LOG=$R/saida/supervisor4.log
TOTAL=126; CFG=e4-principal
cd $R || exit 1
exec 9>$C/.lock; flock -n 9 || exit 0
log() { echo "$(date -u +%FT%TZ) $*" >> $LOG; }
for m in PARADA COMPLETA REFAZER; do [ -f $C/$m ] && { log "marca $m presente ($(head -c 200 $C/$m)); supervisor não inicia"; exit 0; }; done
[ -f $C/INICIO ] || { log "INICIO ausente; supervisor não inicia"; exit 1; }
log "supervisor iniciado (pid $$)"
ultimo_backup=0; reinicios=()
while true; do
  mkdir -p $R/saida/$CFG
  cmp -s $R/experimentos/tese/estudo4/pre-registro.md $R/saida/$CFG/pre-registro.md || cp $R/experimentos/tese/estudo4/pre-registro.md $R/saida/$CFG/pre-registro.md
  E=$(python3 $C/estado.py) || { log "erro ao ler estado"; sleep 60; continue; }
  v=$(jq -r .validas <<<"$E"); rf=$(jq -r .refazer <<<"$E"); custo=$(jq -r .custoReal <<<"$E")
  tot=$(jq -r .chamadas <<<"$E"); bad=$(jq -r .falhasEstrutura <<<"$E"); mods=$(jq -r '.modelosEfetivos | join(",")' <<<"$E")
  motivo=""
  python3 -c "import sys; sys.exit(0 if $custo > 180 else 1)" && motivo="custo real US\$ $custo > 180"
  [ "$rf" -gt 3 ] && motivo="$rf sessões a refazer (> 3): $(jq -rc .refazerIds <<<"$E")"
  [ "$tot" -gt 200 ] && python3 -c "import sys; sys.exit(0 if $bad/$tot > 0.10 else 1)" && motivo="falhas de estrutura $bad/$tot > 10%"
  [ -n "$mods" ] && [ "$mods" != "claude-sonnet-5" ] && motivo="modelo efetivo diferente de claude-sonnet-5: $mods"
  if [ -n "$motivo" ]; then
    pkill -f "campanha.ts --config campanhas/tese/e4-" ; echo "$motivo" > $C/PARADA
    log "PARADA: $motivo"; $C/backup.sh >> $LOG 2>&1; exit 0
  fi
  if [ $((v + rf)) -ge $TOTAL ]; then
    pkill -f "campanha.ts --config campanhas/tese/e4-" 2>/dev/null
    if [ "$rf" -gt 0 ]; then echo "$rf sessões a refazer: $(jq -rc .refazerIds <<<"$E")" > $C/REFAZER; log "REFAZER: $(cat $C/REFAZER)"
    else log "coleta completa: $v/$TOTAL, custo real US\$ $custo"; touch $C/COMPLETA; fi
    $C/backup.sh >> $LOG 2>&1; exit 0
  fi
  if ! pgrep -f "campanha.ts --config campanhas/tese/$CFG.json" >/dev/null; then
    agora=$(date +%s); reinicios=($(for t in "${reinicios[@]}"; do [ $((agora - t)) -lt 1800 ] && echo $t; done) $agora)
    if [ ${#reinicios[@]} -gt 5 ]; then log "muitos reinícios em 30 min; esperando 10 min"; sleep 600; reinicios=(); continue; fi
    log "iniciando $CFG (válidas $v/$TOTAL, a refazer $rf, custo real US\$ $custo)"
    echo "=== retomada automática $(date -u)" >> $R/saida/$CFG.log
    setsid nohup npm run campanha -- --config campanhas/tese/$CFG.json --confirmar --saida saida >> $R/saida/$CFG.log 2>&1 < /dev/null &
    sleep 25   # a campanha regrava pre-registro.md da raiz na saída ao iniciar; o laço recopia o do Estudo 4
  fi
  if [ $(( $(date +%s) - ultimo_backup )) -ge 1800 ]; then $C/backup.sh >> $LOG 2>&1; ultimo_backup=$(date +%s); fi
  sleep 60
done
