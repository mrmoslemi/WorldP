set -e
app='/Applications/MuseScore 4.app/Contents/MacOS/mscore'
cd "$(dirname "$0")"
temp=stems
mkdir -p "$temp"
"$app" -o Guitar.mscz Guitar.musicxml
"$app" --sound-profile MuseSounds --tracks-diff "$temp/actual.json" -o "$temp/strings.wav" "$temp/strings.musicxml"
"$app" -o "$temp/imported.mid" Guitar.mscz
