#!/bin/bash
# Supervisor da coleta do Estudo 3: reinicia a campanha quando o processo morre,
# passa ao braço Haiku ao fim das 72, faz backup a cada 30 min e aplica as condições de parada.
R=/home/user/cronicas-de-aethelgard; C=$R/saida/_controle; LOG=$R/saida/supervisor.log
cd $R || exit 1
exec 9>$C/.lock; flock -n 9 || exit 0            # uma instância só
log() { echo "$(date -u +%FT%TZ) $*" >> $LOG; }
[ -f $C/PARADA ] && { log "PARADA presente; supervisor não inicia ($(cat $C/PARADA))"; exit 0; }
log "supervisor iniciado (pid $$)"
ultimo_backup=0; reinicios=()
while true; do
  E=$(python3 $C/estado.py) || { log "erro ao ler estado"; sleep 60; continue; }
  vp=$(jq -r '."e3-fatorial".validas' <<<"$E"); vr=$(jq -r '."e3-robustez-modelo".validas' <<<"$E")
  rf=$(jq -r '[."e3-fatorial".refazer, ."e3-robustez-modelo".refazer] | add' <<<"$E")
  custo=$(jq -r .custoReal <<<"$E"); tot=$(jq -r .chamadas <<<"$E"); bad=$(jq -r .falhasEstrutura <<<"$E")
  motivo=""
  python3 -c "import sys; sys.exit(0 if $custo > 180 else 1)" && motivo="custo real US\$ $custo > 180"
  [ "$rf" -gt 3 ] && motivo="$rf sessões a refazer (> 3)"
  [ "$tot" -gt 200 ] && python3 -c "import sys; sys.exit(0 if $bad/$tot > 0.10 else 1)" && motivo="falhas de estrutura $bad/$tot > 10%"
  if [ -n "$motivo" ]; then
    pkill -f "campanha.ts --config campanhas/tese/e3-" ; echo "$motivo" > $C/PARADA
    log "PARADA: $motivo"; $C/backup.sh >> $LOG 2>&1; exit 0
  fi
  if [ "$vp" -lt 72 ]; then cfg=e3-fatorial; elif [ "$vr" -lt 18 ]; then cfg=e3-robustez-modelo; else
    log "coleta completa: principal $vp/72, robustez $vr/18, custo real US\$ $custo"; $C/backup.sh >> $LOG 2>&1
    touch $C/COMPLETA; exit 0
  fi
  if ! pgrep -f "campanha.ts --config campanhas/tese/" >/dev/null; then
    agora=$(date +%s); reinicios=($(for t in "${reinicios[@]}"; do [ $((agora - t)) -lt 1800 ] && echo $t; done) $agora)
    if [ ${#reinicios[@]} -gt 5 ]; then log "muitos reinícios em 30 min; esperando 10 min"; sleep 600; reinicios=(); continue; fi
    log "iniciando $cfg (principal $vp/72, robustez $vr/18, custo real US\$ $custo)"
    echo "=== retomada automática $(date -u)" >> $R/saida/$cfg.log
    setsid nohup npm run campanha -- --config campanhas/tese/$cfg.json --confirmar --saida saida >> $R/saida/$cfg.log 2>&1 < /dev/null &
  fi
  if [ $(( $(date +%s) - ultimo_backup )) -ge 1800 ]; then $C/backup.sh >> $LOG 2>&1; ultimo_backup=$(date +%s); fi
  sleep 60
done
