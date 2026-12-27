#!/bin/bash
# Send a new version to the running screen. The picture fades over to it; the music is not touched.
#   scripts/ship.sh          check, send, and wait for the screen's answer
#   scripts/ship.sh back     return to the version before
#   scripts/ship.sh list     what was sent
#   scripts/ship.sh speed    how fast each scene really ran there: pictures a second, size in %, and the mood
#   scripts/ship.sh taste    which scenes got Like or Less on the screen
#   scripts/ship.sh parts    when the screen heard a new part of a song, and whether it knew it from before
# The screen's computer is named in KALEIDOSCOPE_HOST (an ssh name), here or in a file local.env next to the README.
set -eu
cd "$(dirname -- "$(realpath -- "$0")")/.."
case "${1:-}" in ''|back|list|speed|taste|parts) ;; *) sed -n '2,9s/^# \{0,1\}//p' "$0"; exit 2;; esac
[ ! -f local.env ] || . ./local.env
HOST=${KALEIDOSCOPE_HOST:?name the computer at the screen: KALEIDOSCOPE_HOST=its-ssh-name, here or in local.env}
DIR=${KALEIDOSCOPE_DIR:-Projects/kaleidoscope-visualizer}
case "${1:-}" in
  list) ssh "$HOST" "cd $DIR && tail -n 15 releases/log.txt; echo \"now: \$(cat current.txt)\""; exit;;
  speed) ssh "$HOST" "XDG_RUNTIME_DIR=/run/user/\$(id -u) journalctl --user -u kaleidoscope-page --since -6h -o cat --no-pager | grep -oE 'report/speed/[^ ]*' | tail -n 40 | cut -d/ -f3- | tr / ' ' | sort | uniq"; exit;;
  parts) ssh "$HOST" "XDG_RUNTIME_DIR=/run/user/\$(id -u) journalctl --user -u kaleidoscope-page --since -${2:-2}h --no-pager -o short | grep -E 'report/part/' | sed -E 's/^.{7}(.{8}).*report.part.([^ ]*).*/\\1  \\2/' | tr / ' ' | tail -n 60"; exit;;
  taste) ssh "$HOST" "XDG_RUNTIME_DIR=/run/user/\$(id -u) journalctl --user -u kaleidoscope-page --since -30d --no-pager -o short | grep -E 'report/taste/' | sed -E 's/^(.{15}).*report.taste.([^ /]*).([^ ]*).*/\\1  \\2 \\3/' | tail -n 40"; exit;;
  back)
    v=$(ssh "$HOST" "cat $DIR/current.txt; tac $DIR/releases/log.txt" | awk 'NR == 1 { now = $1; next } found && $1 != now { print $1; exit } $1 == now { found = 1 }')
    [ -n "$v" ] || { echo "there is no version before this one" >&2; exit 1; };;
  '')
    [ -z "$(git status --porcelain -- index.html live.html src scripts/nuc.sh scripts/follow.sh)" ] || { echo "commit index.html, live.html, src, scripts/nuc.sh and scripts/follow.sh first" >&2; exit 1; }
    node --test test/*.test.mjs > /dev/null || { echo "the sound tests fail: npm test" >&2; exit 1; }
    node scripts/check.mjs
    # A version is the page and its sound analysis together.
    v=$(git log -1 --format=%h -- index.html src)
    ssh "$HOST" "mkdir -p $DIR/releases/$v/src $DIR/src $DIR/scripts"
    scp -q index.html "$HOST:$DIR/releases/$v/index.html"
    scp -q src/analysis.js "$HOST:$DIR/releases/$v/src/analysis.js"
    scp -q index.html live.html README.md "$HOST:$DIR/"
    scp -q src/analysis.js "$HOST:$DIR/src/"
    scp -q scripts/nuc.sh scripts/follow.sh "$HOST:$DIR/scripts/"
    ssh "$HOST" "chmod +x $DIR/scripts/nuc.sh $DIR/scripts/follow.sh"
    git log -1 --format='%h %s' -- index.html src | ssh "$HOST" "cat >> $DIR/releases/log.txt";;
esac
# The name is written last and in one step, so the screen never sees half a version.
ssh "$HOST" bash -s "$v" "$DIR" <<'THERE'
v=$1; cd "$2"; export XDG_RUNTIME_DIR=/run/user/$(id -u)
since=$(date '+%F %T')
echo "$v" > current.new && mv current.new current.txt
[ "$(scripts/nuc.sh status)" = showing ] || { echo "$v is ready; the screen is off now"; exit; }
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
