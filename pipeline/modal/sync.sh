#!/usr/bin/env bash
# Copy a Modal run's state from the volume nabu-audio to the branch audio-<course>, from the
# workflow .github/workflows/audio-modal.yml (needs the modal CLI and its token in the environment).
# Always: .modal/<course>/status.json, report.txt and the last 200 lines of generate.log. With
# --clips, or once the run is done or failed: courses/<course>/audio/index.yaml and every clip.
set -euo pipefail
course=$1
clips=${2:-}
out=$(mktemp -d)
for f in status.json report.txt generate.log; do
  modal volume get nabu-audio "$course/$f" "$out/" > /dev/null 2>&1 || true
done
state=$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['state'])" "$out/status.json")
git checkout -q -B "audio-$course" "$GITHUB_SHA"
mkdir -p ".modal/$course"
cp "$out/status.json" ".modal/$course/"
[ -f "$out/report.txt" ] && cp "$out/report.txt" ".modal/$course/"
[ -f "$out/generate.log" ] && tail -n 200 "$out/generate.log" > ".modal/$course/generate-tail.log"
if [ "$clips" = --clips ] || [ "$state" = done ] || [ "$state" = failed ]; then
  mkdir -p "$out/vol"  # an existing folder: modal writes every file to a path that is not one
  modal volume get nabu-audio "$course/audio" "$out/vol" > /dev/null
  src=$(dirname "$(find "$out/vol" -name index.yaml | head -1)")
  dest="courses/$course/audio"
  mkdir -p "$dest/clips"
  cp "$src/index.yaml" "$dest/index.yaml"
  cp -r "$src/clips/." "$dest/clips/"
  git add "$dest/index.yaml" "$dest/clips"
fi
git add ".modal/$course"
git -c user.name="github-actions[bot]" \
  -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
  commit -q -m "chore($course): the Modal run, $state (unreviewed transport branch)"
git push -q -f origin "audio-$course"
echo "audio-$course: $state"
cat "$out/status.json"
