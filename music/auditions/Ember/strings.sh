set -e
cd "$(dirname "$0")"
mkdir -p stems
"${PYTHON:-python3}" compose.py
app='/Applications/MuseScore 4.app/Contents/MacOS/mscore'
"$app" --sound-profile MuseSounds --tracks-diff stems/ember-tracks.json -o stems/ember-strings.wav stems/ember-strings.musicxml > stems/ember.log 2>&1
cat stems/ember-tracks.json
ffprobe -hide_banner stems/ember-strings.wav
