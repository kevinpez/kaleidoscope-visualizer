#!/bin/bash
# Show the kaleidoscope full screen on a small Linux computer at a TV (written for an Intel NUC with KDE and Firefox from Flatpak), on top of whatever is there.
#   nuc.sh on          moves with the built-in demo, no sound from the speakers
#   nuc.sh loud        the same, with the demo audible
#   nuc.sh listen      moves with whatever the NUC itself is playing
#   nuc.sh youtube LINK   play a YouTube video, playlist or live stream and move with it
#   nuc.sh off         close it; the page underneath is still there
#   nuc.sh status
#   nuc.sh front      put the picture back in front of the other windows
#   nuc.sh show NAME   go to one scene and stay there; nuc.sh show auto gives the choice back to the screen
#   nuc.sh playing    what every player on this computer is playing
#   nuc.sh pause | resume | next   the player that is sounding
#   nuc.sh volume [0-100]
#   nuc.sh play LINK   open a link in this computer's everyday Firefox, where its owner is signed in
# After on, loud or listen you can add a scene (glass, warp, hills...), a round (everything, mirrors, stars, classics, places) tone=0 to tone=100 (soft to full color),
# sound=0 to sound=100 (the NUC's own volume) and "info".
# It has its own Firefox profile and touches no other window or service.
set -eu
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
export DBUS_SESSION_BUS_ADDRESS="${DBUS_SESSION_BUS_ADDRESS:-unix:path=$XDG_RUNTIME_DIR/bus}"
ME=$(realpath -- "$0")
HERE=$(dirname -- "$(dirname -- "$ME")")   # the project folder: this script is in its scripts folder
APP=org.mozilla.firefox PORT=8137
PROFILE="$HOME/.var/app/$APP/kaleidoscope-profile"
MUSIC_PROFILE="$HOME/.var/app/$APP/kaleidoscope-music-profile" MUSIC=kaleidoscope-music.service KEEP=kaleidoscope-keep.service
PAGE=kaleidoscope-page.service SCREEN=kaleidoscope-screen.service

pids() { pgrep -u "$(id -u)" -f -- "--profile ${1:-$PROFILE}" || true; }
close_music() {
  local p
  p=$(pids "$MUSIC_PROFILE"); [ -z "$p" ] || kill $p 2>/dev/null || true
  for _ in $(seq 40); do [ -n "$(pids "$MUSIC_PROFILE")" ] || break; sleep 0.2; done
  systemctl --user stop "$KEEP" "$MUSIC" 2>/dev/null || true
  systemctl --user reset-failed "$MUSIC" 2>/dev/null || true
}
running() { systemctl --user is-active --quiet "$SCREEN" || [ -n "$(pids)" ]; }
close_it() {
  local p
  p=$(pids); [ -z "$p" ] || kill $p 2>/dev/null || true
  for _ in $(seq 40); do running || break; sleep 0.2; done
  p=$(pids); [ -z "$p" ] || kill -9 $p 2>/dev/null || true
  systemctl --user stop "$SCREEN" "$PAGE" 2>/dev/null || true
  systemctl --user reset-failed "$SCREEN" "$PAGE" 2>/dev/null || true
}

prefs='' link='' sound=''
case "${1:-}" in
  off) close_music; close_it; echo closed; exit 0;;
  keep)   # started by "youtube" and "listen": press play when the next song was loaded but stays paused
    player=org.mpris.MediaPlayer2.Player at=/org/mpris/MediaPlayer2 told=''
    declare -A last=() tries=()
    while sleep 4; do
      for bus in $(busctl --user list --no-legend | grep -o '^org\.mpris[^ ]*firefox[^ ]*' || true); do
        state=$(busctl --user get-property "$bus" $at $player PlaybackStatus 2>/dev/null) || continue
        song=$(busctl --user get-property "$bus" $at $player Metadata 2>/dev/null | grep -oE 'xesam:(url|title)" s "[^"]*"' || true)
        if [[ $state == *Playing* ]]; then 
          last[$bus]=$song tries[$bus]=0
          # The page shows the song's name and picks scenes that fit it.
          if [ "$song" != "$told" ] && busctl --user --json=short get-property "$bus" $at $player Metadata > "$HERE/now.new" 2>/dev/null; then
            mv "$HERE/now.new" "$HERE/now.json"; told=$song
          fi
          continue
        fi
        # Paused in the middle of a song is somebody's wish; only a pause on a new song is a stall.
        if [ -n "${last[$bus]:-}" ] && [ -n "$song" ] && [ "$song" != "${last[$bus]}" ] && [ "${tries[$bus]:-0}" -lt 5 ]; then
          tries[$bus]=$((${tries[$bus]:-0} + 1)); echo "next song was paused: pressing play"
          busctl --user call "$bus" $at $player Play || true
        fi
      done
    done; exit;;
  front)   # put the picture in front of every other window again, without touching them
    q=$(command -v qdbus6 || command -v qdbus) || { echo "needs qdbus (KDE)" >&2; exit 1; }
    f=$(mktemp --suffix=.js)
    echo 'for (const w of workspace.windowList()) if (/^Kaleidoscope/.test(w.caption)) { w.minimized = false; workspace.activeWindow = w; }' > "$f"
    n=$("$q" org.kde.KWin /Scripting org.kde.kwin.Scripting.loadScript "$f" "kaleidoscope-front-$$")
    "$q" org.kde.KWin "/Scripting/Script$n" org.kde.kwin.Script.run; sleep 1
    "$q" org.kde.KWin "/Scripting/Script$n" org.kde.kwin.Script.stop; rm -f "$f"; echo "in front"; exit 0;;
  playing)   # every player this computer has, and whether it sounds
    for bus in $(busctl --user list --no-legend | grep -o '^org\.mpris[^ ]*' || true); do
      state=$(busctl --user get-property "$bus" /org/mpris/MediaPlayer2 org.mpris.MediaPlayer2.Player PlaybackStatus 2>/dev/null | cut -d'"' -f2)
      song=$(busctl --user get-property "$bus" /org/mpris/MediaPlayer2 org.mpris.MediaPlayer2.Player Metadata 2>/dev/null | grep -oE 'xesam:title" s "[^"]*"' | cut -d'"' -f3)
      echo "${state:-?}: ${song:-no name}"
    done; exit 0;;
  pause|resume|next)   # the player that is sounding; resume wakes the one that pause stopped
    player=org.mpris.MediaPlayer2.Player at=/org/mpris/MediaPlayer2 want=Playing found=''
    [ "$1" = resume ] && want=Paused
    for bus in $( { cat "$HERE/paused.txt" 2>/dev/null; busctl --user list --no-legend | grep -o '^org\.mpris[^ ]*'; } || true); do
      [[ $(busctl --user get-property "$bus" $at $player PlaybackStatus 2>/dev/null) == *$want* ]] && { found=$bus; break; }
    done
    [ -n "$found" ] || { echo "nothing is ${want,,}" >&2; exit 1; }
    case "$1" in
      pause) busctl --user call "$found" $at $player Pause && echo "$found" > "$HERE/paused.txt";;
      resume) busctl --user call "$found" $at $player Play && rm -f "$HERE/paused.txt";;
      next) busctl --user call "$found" $at $player Next;;
    esac
    sleep 2; "$ME" playing; exit 0;;
  volume)   # volume, or volume 0 to 100
    if [ -n "${2:-}" ]; then
      [[ $2 =~ ^[0-9]+$ ]] && [ "$2" -le 100 ] || { echo "volume 0 to 100" >&2; exit 2; }
      pactl set-sink-volume @DEFAULT_SINK@ "$2%"
    fi
    pactl get-sink-volume @DEFAULT_SINK@ | grep -o '[0-9]*%' | head -1; exit 0;;
  play)   # open a link in the everyday Firefox of this computer (the one that is signed in), not in a window of its own
    [[ ${2:-} =~ ^https://[A-Za-z0-9._~:/?#@!\&=+%,-]+$ ]] || { echo "give a link that starts with https://" >&2; exit 2; }
    before=$("$ME" playing | grep '^Playing' || true)
    systemd-run --user --collect --quiet flatpak run "$APP" --new-tab "$2"
    for _ in $(seq 15); do
      sleep 2; now=$("$ME" playing | grep '^Playing' || true)
      [ -n "$now" ] && [ "$now" != "$before" ] && { echo "$now"; exit 0; }
    done
    echo "opened, but it did not start by itself: Firefox wants one click on the page, or leave to play sound for that site" >&2; exit 1;;
  show) word=${2:-auto}; [[ $word =~ ^[A-Za-z]+$ ]] || { echo "show NAME, or show auto" >&2; exit 2; }
    [ "$word" = auto ] && word=''; echo "$word" > "$HERE/show.txt"; echo "${word:-auto}"; exit 0;;
  status) running && echo showing || echo "not showing"; exit 0;;
  on) query='play=demo&volume=0';;
  loud) query='play=demo&volume=0.6';;
  listen|youtube)
    if [ "$1" = youtube ]; then
      link=${2:-}; shift
      [[ $link =~ ^[A-Za-z0-9_-]{11}$ ]] && link="https://www.youtube.com/watch?v=$link"
      [[ $link =~ ^https://((www|music|m)\.)?(youtube\.com|youtu\.be)/ ]] || { echo "give a YouTube link" >&2; exit 2; }
    fi
    # Firefox lists the NUC's own output as an input called "Monitor of ...". Only that one is used.
    source=${KALEIDOSCOPE_SOURCE:-$(pactl get-default-sink).monitor}
    name=$(pactl -f json list sources | python3 -c '
import json, sys, urllib.parse
print(next(urllib.parse.quote(s["description"]) for s in json.load(sys.stdin) if s["name"] == sys.argv[1]))' "$source")
    query="play=mic&device=$name"
    prefs='user_pref("media.navigator.permission.disabled", true);';;
  *) sed -n '2,16s/^# \{0,1\}//p' "$0"; exit 0;;
esac
for word in "${@:2}"; do
  case "$word" in
    sound=[0-9]*) sound=${word#sound=}; [[ $sound =~ ^[0-9]+$ && $sound -le 100 ]] || { echo "sound goes from 0 to 100" >&2; exit 2; };;
    info) query="$query&info";;
    tone=[0-9]*) query="$query&tone=$(awk -v t="${word#tone=}" 'BEGIN { print t / 100 }')";;
    auto|everything|mirrors|stars|classics|glass|ink|lace|crystal|warp|nebula|galaxy|tunnel|waves|spectrum|plate|hills|prism|aurora|places|rain|skyline|fire|lava|sun|smoke|neon|strings|rose|jellies|lanterns|peacock|fireworks|koi|meadow|wires|quilt|liquid|dunes|window|spaces|lifelike|ocean|vinyl|blocks|clouds|avenue|candles|nave|shallows|marbles|snow) query="$query&scene=$word";;
    *) echo "unknown word: $word" >&2; exit 2;;
  esac
done

firefox_profile() {   # folder, extra settings
  mkdir -p "$1"
  cat > "$1/user.js" <<PREFS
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
$2
PREFS
}
if [ -n "$sound" ]; then
  pactl set-sink-volume @DEFAULT_SINK@ "$sound%"; pactl set-sink-mute @DEFAULT_SINK@ 0
fi
close_it
[ "${1:-}" = listen ] || close_music
firefox_profile "$PROFILE" "$prefs"
[ -n "$prefs" ] || sed -i '/media.navigator.permission.disabled/d' "$PROFILE/prefs.js" 2>/dev/null || true
if [ -n "$link" ]; then
  # The music plays in its own window, underneath the picture.
  firefox_profile "$MUSIC_PROFILE" ''
  before=$(pactl list short sink-inputs | wc -l)
  systemd-run --user --quiet --collect --unit="$MUSIC" \
    flatpak run "$APP" --no-remote --profile "$MUSIC_PROFILE" "$link"
  for _ in $(seq 100); do [ "$(pactl list short sink-inputs | wc -l)" -gt "$before" ] && break; sleep 0.2; done
  [ "$(pactl list short sink-inputs | wc -l)" -gt "$before" ] || echo "YouTube has not started playing yet; it may be asking something in its window" >&2
fi

[ -f "$HERE/show.txt" ] || : > "$HERE/show.txt"
systemd-run --user --quiet --collect --unit="$PAGE" \
  /usr/bin/python3 -m http.server "$PORT" --bind 127.0.0.1 --directory "$HERE"
if [[ $query == play=mic* ]]; then
  systemctl --user stop "$KEEP" 2>/dev/null || true
  systemd-run --user --quiet --collect --unit="$KEEP" "$ME" keep
fi
for _ in $(seq 25); do curl -sfo /dev/null "http://127.0.0.1:$PORT/" && break; sleep 0.2; done
systemd-run --user --quiet --collect --unit="$SCREEN" \
  kde-inhibit --power --screenSaver \
  flatpak run "$APP" --no-remote --profile "$PROFILE" --kiosk "http://127.0.0.1:$PORT/live.html?$query"
for _ in $(seq 50); do [ -n "$(pids)" ] && { echo showing; exit 0; }; sleep 0.2; done
echo "Firefox did not start; see: journalctl --user -u $SCREEN" >&2; exit 1
