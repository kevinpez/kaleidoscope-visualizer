#!/bin/bash
# Show the kaleidoscope full screen on the NUC's display, on top of whatever is there.
#   nuc.sh on          moves with the built-in demo, no sound from the speakers
#   nuc.sh loud        the same, with the demo audible
#   nuc.sh listen      moves with whatever the NUC itself is playing
#   nuc.sh off         close it; the page underneath is still there
#   nuc.sh status
# After on, loud or listen you can add a scene (glass, warp, hills...), a round (everything, mirrors, stars, classics) tone=0 to tone=100 (soft to full color) and "info".
# It has its own Firefox profile and touches no other window or service.
set -eu
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
export DBUS_SESSION_BUS_ADDRESS="${DBUS_SESSION_BUS_ADDRESS:-unix:path=$XDG_RUNTIME_DIR/bus}"
HERE=$(dirname -- "$(realpath -- "$0")")
APP=org.mozilla.firefox PORT=8137
PROFILE="$HOME/.var/app/$APP/kaleidoscope-profile"
PAGE=kaleidoscope-page.service SCREEN=kaleidoscope-screen.service

pids() { pgrep -u "$(id -u)" -f -- "--profile $PROFILE" || true; }
running() { systemctl --user is-active --quiet "$SCREEN" || [ -n "$(pids)" ]; }
close_it() {
  local p
  p=$(pids); [ -z "$p" ] || kill $p 2>/dev/null || true
  for _ in $(seq 40); do running || break; sleep 0.2; done
  p=$(pids); [ -z "$p" ] || kill -9 $p 2>/dev/null || true
  systemctl --user stop "$SCREEN" "$PAGE" 2>/dev/null || true
  systemctl --user reset-failed "$SCREEN" "$PAGE" 2>/dev/null || true
}

prefs=''
case "${1:-}" in
  off) close_it; echo closed; exit 0;;
  status) running && echo showing || echo "not showing"; exit 0;;
  on) query='play=demo&volume=0';;
  loud) query='play=demo&volume=0.6';;
  listen)
    # Firefox lists the NUC's own output as an input called "Monitor of ...". Only that one is used.
    source=${KALEIDOSCOPE_SOURCE:-$(pactl get-default-sink).monitor}
    name=$(pactl -f json list sources | python3 -c '
import json, sys, urllib.parse
print(next(urllib.parse.quote(s["description"]) for s in json.load(sys.stdin) if s["name"] == sys.argv[1]))' "$source")
    query="play=mic&device=$name"
    prefs='user_pref("media.navigator.permission.disabled", true);';;
  *) sed -n '2,9s/^# \{0,1\}//p' "$0"; exit 0;;
esac
for word in "${@:2}"; do
  case "$word" in
    info) query="$query&info";;
    tone=[0-9]*) query="$query&tone=$(awk -v t="${word#tone=}" 'BEGIN { print t / 100 }')";;
    auto|everything|mirrors|stars|classics|glass|ink|lace|crystal|warp|nebula|galaxy|tunnel|waves|spectrum|plate|hills) query="$query&scene=$word";;
    *) echo "unknown word: $word" >&2; exit 2;;
  esac
done

close_it
mkdir -p "$PROFILE"
cat > "$PROFILE/user.js" <<PREFS
user_pref("browser.aboutwelcome.enabled", false);
user_pref("browser.startup.homepage_override.mstone", "ignore");
user_pref("browser.startup.page", 0);
user_pref("browser.shell.checkDefaultBrowser", false);
user_pref("browser.sessionstore.resume_from_crash", false);
user_pref("datareporting.policy.dataSubmissionEnabled", false);
user_pref("toolkit.telemetry.reportingpolicy.firstRun", false);
user_pref("termsofuse.bypassNotification", true);
user_pref("toolkit.startup.max_resumed_crashes", -1);
user_pref("media.autoplay.default", 0);
$prefs
PREFS
[ -n "$prefs" ] || sed -i '/media.navigator.permission.disabled/d' "$PROFILE/prefs.js" 2>/dev/null || true

systemd-run --user --quiet --collect --unit="$PAGE" \
  /usr/bin/python3 -m http.server "$PORT" --bind 127.0.0.1 --directory "$HERE"
for _ in $(seq 25); do curl -sfo /dev/null "http://127.0.0.1:$PORT/" && break; sleep 0.2; done
systemd-run --user --quiet --collect --unit="$SCREEN" \
  kde-inhibit --power --screenSaver \
  flatpak run "$APP" --no-remote --profile "$PROFILE" --kiosk "http://127.0.0.1:$PORT/?$query"
for _ in $(seq 50); do [ -n "$(pids)" ] && { echo showing; exit 0; }; sleep 0.2; done
echo "Firefox did not start; see: journalctl --user -u $SCREEN" >&2; exit 1
