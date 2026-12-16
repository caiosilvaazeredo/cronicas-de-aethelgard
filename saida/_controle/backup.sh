#!/bin/bash
# Backup de saida/ para a branch remota claude/instrucoes-md-tzuy31 sem tocar no índice nem na branch de trabalho.
set -e
exec 8>/home/user/cronicas-de-aethelgard/saida/_controle/.backup.lock; flock 8
cd /home/user/cronicas-de-aethelgard
BR=claude/instrucoes-md-tzuy31
IDX=$(mktemp)
export GIT_INDEX_FILE=$IDX
git read-tree HEAD
git add -f saida/
TREE=$(git write-tree)
unset GIT_INDEX_FILE; rm -f $IDX
TIP=$(git rev-parse -q --verify refs/heads/backup-e3 || git rev-parse HEAD)
[ "$(git rev-parse $TIP^{tree})" = "$TREE" ] && { echo "nada novo"; exit 0; }
PAIS="-p $TIP"
git merge-base --is-ancestor HEAD $TIP || PAIS="$PAIS -p HEAD"
N=$(ls saida/*/*/resumo.json 2>/dev/null | wc -l)
C=$(git commit-tree $TREE $PAIS -m "backup(estudo3): sessões concluídas em saida/ ($N resumos)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_016Pyv4eHPKm16HccM1aWEVz")
git update-ref refs/heads/backup-e3 $C
for t in 2 4 8 16 0; do git push -q origin $C:refs/heads/$BR && { echo "push ok $C ($N resumos)"; exit 0; }; [ $t = 0 ] && exit 1; sleep $t; done
