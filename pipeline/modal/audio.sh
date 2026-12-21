#!/usr/bin/env bash
# Drive a Modal audio run from a cloud session (pipeline/modal/audio_gpu.py's control API).
# The proxy adds the Authorization header from the environment's network secret for the API's host.
#
#   audio.sh start <course> [--no-check] [--no-align] [--fresh]
#   audio.sh status <course> [lines]      status.json, the call's state, the log's tail (JSON)
#   audio.sh wait <course> [seconds]      a line whenever the state or clip count moves; exits when
#                                         the run is over (status: done, failed, stopped; or the call ended)
#   audio.sh report <course>              nabu audio report's output
#   audio.sh clips <course> <dir>         index.yaml and every clip it lists, extracted into <dir>
#   audio.sh stop <course>
#   audio.sh runs
#
# NABU_AUDIO_URL overrides the API's address (the deploy job prints it).
set -euo pipefail
url=${NABU_AUDIO_URL:-https://iwsfutcmd--nabu-audio-api.us-east.modal.run}
cmd=${1:?usage: audio.sh start|status|wait|report|clips|stop|runs <course>}
course=${2:-}
if [ "$cmd" != runs ]; then
  [[ "$course" =~ ^[a-z][a-z0-9-]*$ ]] || { echo "bad course id: $course" >&2; exit 2; }
fi
# -L: Modal answers a request that runs past 150 s with a 303 to the same result (a large `clips`).
call() { curl -fsSL --retry 3 --retry-all-errors --max-time 590 "$@"; }

case $cmd in
  start)
    check=true fresh=false align=true
    for a in "${@:3}"; do
      case $a in
        --no-check) check=false ;; --no-align) align=false ;; --fresh) fresh=true ;;
        *) echo "unknown: $a" >&2; exit 2 ;;
      esac
    done
    call -X POST "$url/start/$course?check=$check&fresh=$fresh&align=$align"; echo ;;
  status) call "$url/status/$course?lines=${3:-40}"; echo ;;
  report) call "$url/report/$course" ;;
  stop) call -X POST "$url/stop/$course"; echo ;;
  runs) call "$url/runs"; echo ;;
  clips)
    dir=${3:?audio.sh clips <course> <dir>}
    mkdir -p "$dir"
    call "$url/clips/$course" -o "$dir/audio.tar"
    tar -xf "$dir/audio.tar" -C "$dir" && rm "$dir/audio.tar"
    echo "$dir: index.yaml and $(find "$dir/clips" -type f | wc -l) clips" ;;
  wait)
    every=${3:-120} last=""
    while :; do
      if out=$(call "$url/status/$course?lines=1" 2>&1); then
        # A reply that is not a JSON object (e.g. just after start, before status.json exists)
        # is like no answer: say so and poll again (issue #195).
        if ! line=$(python3 -c '
import json, sys
try:
    r = json.loads(sys.argv[1])
except json.JSONDecodeError:
    sys.exit(1)
if not isinstance(r, dict):
    sys.exit(1)
s = r.get("status") or {}; c = r.get("call") or {}
print(s.get("state"), s.get("clips"), c.get("state"), sep="\t")' "$out"); then
          echo "$(date -u +%H:%M) not JSON: $(head -c 200 <<<"$out" | tr '\n' ' ')"
          sleep "$every"; continue
        fi
        if [ "$line" != "$last" ]; then echo "$(date -u +%H:%M) $line"; last=$line; fi
        state=$(cut -f1 <<<"$line") callstate=$(cut -f3 <<<"$line")
        case $state in done|failed|stopped) exit 0 ;; esac
        case $callstate in finished|ended*) exit 0 ;; esac
      else
        echo "$(date -u +%H:%M) unreachable: ${out##*$'\n'}"
      fi
      sleep "$every"
    done ;;
  *) echo "unknown command: $cmd" >&2; exit 2 ;;
esac
