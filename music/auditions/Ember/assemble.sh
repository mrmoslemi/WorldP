set -e
cd "$(dirname "$0")"
mkdir -p stems
app='/Applications/MuseScore 4.app/Contents/MacOS/mscore'
"${PYTHON:-python3}" rhythm.py
"${PYTHON:-python3}" score_drums.py
"$app" -o Ember.mscz Ember.musicxml >stems/ember-score.log 2>&1
"$app" -o Ember.mid Ember.mscz >>stems/ember-score.log 2>&1
ls -l Ember.*
