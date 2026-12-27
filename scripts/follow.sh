#!/bin/bash
# Put each new version from GitHub on the screen by itself. Runs on the computer at the screen, as its normal user.
#   follow.sh on       look every ten minutes, from now on (a systemd timer of this user; nothing is installed)
#   follow.sh off      stop looking and remove the timer; the picture and everything else stay as they are
#   follow.sh status   is it on, what it last did, which version is named for the screen
#   follow.sh look     look once, now
# A version goes to the screen only when GitHub's own check passed for the newest commit of the branch.
# live.html then proves it before the picture fades over. A version the screen refuses is not offered again.
# This computer asks GitHub; nothing reaches into it. It needs git, curl and python3.
# Another repository or branch: KALEIDOSCOPE_REPO=owner/name KALEIDOSCOPE_BRANCH=name scripts/follow.sh on
set -eu
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
export DBUS_SESSION_BUS_ADDRESS="${DBUS_SESSION_BUS_ADDRESS:-unix:path=$XDG_RUNTIME_DIR/bus}"
ME=$(realpath -- "$0")
HERE=$(dirname -- "$(dirname -- "$ME")")   # the project folder: this script is in its scripts folder
REPO=${KALEIDOSCOPE_REPO:-kevinpez/kaleidoscope-visualizer} BRANCH=${KALEIDOSCOPE_BRANCH:-main}
WAIT=${KALEIDOSCOPE_WAIT:-180}   # seconds to wait for the screen's answer
[[ $REPO =~ ^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$ && $BRANCH =~ ^[A-Za-z0-9._/-]+$ ]] || { echo "KALEIDOSCOPE_REPO is owner/name, KALEIDOSCOPE_BRANCH a branch name" >&2; exit 2; }
URL="https://github.com/$REPO.git"
NAME=kaleidoscope-follow UNITS="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
PAGE=kaleidoscope-page.service   # the page server that nuc.sh starts; the screen's answers are in its log

case "${1:-}" in
  on)
    mkdir -p "$UNITS"
    cat > "$UNITS/$NAME.service" <<UNIT
[Unit]
Description=Kaleidoscope: look on GitHub for a new version for the screen

[Service]
Type=oneshot
Environment=KALEIDOSCOPE_REPO=$REPO KALEIDOSCOPE_BRANCH=$BRANCH
ExecStart="$ME" look
UNIT
    cat > "$UNITS/$NAME.timer" <<UNIT
[Unit]
Description=Kaleidoscope: look on GitHub every ten minutes

[Timer]
OnCalendar=*:0/10
RandomizedDelaySec=30

[Install]
WantedBy=timers.target
UNIT
    systemctl --user daemon-reload
    systemctl --user enable --quiet --now "$NAME.timer"
    echo "on: following $BRANCH of $REPO every ten minutes. To stop: scripts/follow.sh off"; exit 0;;
  off)
    systemctl --user disable --quiet --now "$NAME.timer" 2>/dev/null || true
    systemctl --user stop "$NAME.service" 2>/dev/null || true
    rm -f "$UNITS/$NAME.timer" "$UNITS/$NAME.service"
    systemctl --user daemon-reload
    echo "off: the timer is removed. The screen keeps the version it has."; exit 0;;
  status)
    if systemctl --user is-active --quiet "$NAME.timer"; then
      echo "on; next look: $(systemctl --user show "$NAME.timer" -p NextElapseUSecRealtime --value)"
    else echo "off"; fi
    echo "named for the screen: $(cat "$HERE/current.txt" 2>/dev/null || echo nothing)"
    [ ! -s "$HERE/.follow/refused" ] || echo "refused by the screen: $(tr '\n' ' ' < "$HERE/.follow/refused")"
    journalctl --user -u "$NAME.service" -n 40 -o short --no-pager 2>/dev/null | grep -F 'follow.sh[' | tail -n 6 || true
    exit 0;;
  look) ;;
  *) sed -n '2,10s/^# \{0,1\}//p' "$0"; exit 0;;
esac

cd "$HERE"
mkdir -p .follow releases
exec 9> .follow/lock
flock -n 9 || exit 0
G() { git --git-dir=.follow/repo.git "$@"; }
name() { echo "$1" > current.new && mv current.new current.txt; }   # in one step, so the screen never sees half a name
answer() {   # version, since when: what the screen said about it
  journalctl --user -u "$PAGE" --since "$2" -o cat --no-pager | grep -oE "report/(good|refused)/$1[^ ]*" | tail -1 || true
}
refuse() {   # version, the version before it, what the screen said
  echo "$1" >> .follow/refused
  [ "$(cat current.txt 2>/dev/null)" != "$1" ] || name "$2"
  rm -f .follow/pending
  echo "$1 was refused, the old version ${2:+$2 }stays: $(python3 -c 'import sys, urllib.parse; print(urllib.parse.unquote(sys.argv[1]))' "${3#*\?}")"
}
settle() {   # version, the version before it, since when: true once the screen has answered
  local said; said=$(answer "$1" "$3")
  case "$said" in
    *good*) rm -f .follow/pending; echo "$1 is on the screen";;
    *refused*) refuse "$1" "$2" "$said";;
    *) return 1;;
  esac
}

# A version sent earlier that the screen had not answered yet.
before=''
if [ -s .follow/pending ]; then
  IFS='|' read -r pv before since < .follow/pending
  settle "$pv" "$before" "$since" || true
  [ -e .follow/pending ] || before=''
fi

head=$(git ls-remote "$URL" "refs/heads/$BRANCH" 2>/dev/null | cut -f1) || head=''
[[ $head =~ ^[0-9a-f]{40}$ ]] || { echo "GitHub did not answer; next time"; exit 0; }
[ "$head" != "$(cat .follow/done 2>/dev/null)" ] || exit 0   # this commit is dealt with
finish() { echo "$head" > .follow/done; echo "$1"; exit 0; }

verdict=$(curl -sf --max-time 30 -H 'Accept: application/vnd.github+json' "https://api.github.com/repos/$REPO/commits/$head/check-runs?per_page=100" | python3 -c '
import json, sys
runs = json.load(sys.stdin)["check_runs"]
if not runs: print("none yet")
elif any(r["status"] != "completed" for r in runs): print("still running")
elif all(r["conclusion"] in ("success", "skipped", "neutral") for r in runs) and any(r["conclusion"] == "success" for r in runs): print("passed")
else: print("failed")' 2>/dev/null) || verdict='not known'
[ "$verdict" = passed ] || { echo "${head:0:7}: GitHub's check: $verdict. Nothing is sent."; exit 0; }

[ -d .follow/repo.git ] || git init -q --bare .follow/repo.git
G fetch -q --no-tags "$URL" "+refs/heads/$BRANCH:refs/heads/follow" || { echo "could not fetch from GitHub; next time"; exit 0; }
[ "$(G rev-parse refs/heads/follow)" = "$head" ] || { echo "$BRANCH moved while looking; next time"; exit 0; }
# A version is the page and its sound analysis together, named as ship.sh names it.
v=$(G log -1 --format=%h "$head" -- index.html src)
[[ $v =~ ^[0-9a-f]{7,40}$ ]] || finish "${head:0:7} has no page"
now=$(cat current.txt 2>/dev/null || true)
[ "$v" != "$now" ] || finish "${head:0:7}: the page is the same as $v, which the screen has"
! grep -qxF "$v" .follow/refused 2>/dev/null || finish "${head:0:7}: its page $v was refused before"
[ "$v" != "$(cat .follow/sent 2>/dev/null)" ] || finish "${head:0:7}: its page $v was sent before"

mkdir -p "releases/$v"
G archive "$head" index.html src | tar -x -C "releases/$v"
[ -s "releases/$v/index.html" ] || { echo "could not copy $v"; exit 1; }
G log -1 --format='%h %s' "$head" -- index.html src >> releases/log.txt
since=$(date '+%F %T')
name "$v"
echo "$v" > .follow/sent; echo "$head" > .follow/done
[ -x scripts/nuc.sh ] && [ "$(scripts/nuc.sh status)" = showing ] || { echo "$v is ready; the screen is off now"; exit 0; }
echo "$v|${before:-$now}|$since" > .follow/pending
for _ in $(seq "$WAIT"); do
  ! settle "$v" "${before:-$now}" "$since" || exit 0
  sleep 1
done
echo "$v is named; no answer from the screen in $WAIT seconds. It is asked again at the next look."
