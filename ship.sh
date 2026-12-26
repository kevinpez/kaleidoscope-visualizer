#!/bin/bash
# Send a new version to the running screen. The picture fades over to it; the music is not touched.
#   ./ship.sh          check, send, and wait for the screen's answer
#   ./ship.sh back     return to the version before
#   ./ship.sh list     what was sent
#   ./ship.sh speed    how fast each scene really ran there: pictures a second, size in %, and the mood
#   ./ship.sh taste    which scenes got Like or Less on the screen
set -eu
cd "$(dirname -- "$(realpath -- "$0")")"
HOST=${KALEIDOSCOPE_HOST:-my-nuc} DIR=Projects/kaleidoscope-visualizer
case "${1:-}" in
  list) ssh "$HOST" "cd $DIR && tail -n 15 releases/log.txt; echo \"now: \$(cat current.txt)\""; exit;;
  speed) ssh "$HOST" "XDG_RUNTIME_DIR=/run/user/\$(id -u) journalctl --user -u kaleidoscope-page --since -6h -o cat --no-pager | grep -oE 'report/speed/[^ ]*' | tail -n 40 | cut -d/ -f3- | tr / ' ' | sort | uniq"; exit;;
  taste) ssh "$HOST" "XDG_RUNTIME_DIR=/run/user/\$(id -u) journalctl --user -u kaleidoscope-page --since -30d --no-pager -o short | grep -E 'report/taste/' | sed -E 's/^(.{15}).*report.taste.([^ /]*).([^ ]*).*/\\1  \\2 \\3/' | tail -n 40"; exit;;
  back)
    v=$(ssh "$HOST" "cat $DIR/current.txt; tac $DIR/releases/log.txt" | awk 'NR == 1 { now = $1; next } found && $1 != now { print $1; exit } $1 == now { found = 1 }')
    [ -n "$v" ] || { echo "there is no version before this one" >&2; exit 1; };;
  '')
    [ -z "$(git status --porcelain -- index.html live.html nuc.sh)" ] || { echo "commit index.html, live.html and nuc.sh first" >&2; exit 1; }
    node check.mjs
    v=$(git log -1 --format=%h -- index.html)
    ssh "$HOST" "mkdir -p $DIR/releases/$v"
    scp -q index.html "$HOST:$DIR/releases/$v/index.html"
    scp -q index.html live.html nuc.sh README.md "$HOST:$DIR/"
    git log -1 --format='%h %s' -- index.html | ssh "$HOST" "cat >> $DIR/releases/log.txt";;
  *) sed -n '2,7s/^# \{0,1\}//p' "$0"; exit 2;;
esac
# The name is written last and in one step, so the screen never sees half a version.
ssh "$HOST" bash -s "$v" "$DIR" <<'THERE'
v=$1; cd "$2"; export XDG_RUNTIME_DIR=/run/user/$(id -u)
since=$(date '+%F %T')
echo "$v" > current.new && mv current.new current.txt
[ "$(./nuc.sh status)" = showing ] || { echo "$v is ready; the screen is off now"; exit; }
for _ in $(seq 90); do
  said=$(journalctl --user -u kaleidoscope-page --since "$since" -o cat --no-pager | grep -oE "report/(good|refused)/$v[^ ]*" | tail -1)
  case "$said" in
    *good*) echo "$v is on the screen"; exit;;
    *refused*) echo "$v was refused, the old version stays: $(python3 -c 'import sys, urllib.parse; print(urllib.parse.unquote(sys.argv[1]))' "${said#*\?}")"; exit 1;;
  esac
  sleep 1
done
echo "no answer from the screen in 90 seconds"; exit 1
THERE
