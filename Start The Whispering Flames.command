#!/bin/zsh
set -eu
cd "${0:A:h}"
for port in 8000 8001 8002 8010; do
  url="http://127.0.0.1:$port"
  if curl -fs --max-time 2 "$url/studio/app.js" | grep -q 'makeExplorer'; then
    open "$url/"
    exit 0
  fi
  if ! curl -s --max-time 2 -o /dev/null "$url/"; then
    echo "The Whispering Flames is running at $url/"
    echo 'Keep this window open while you work. Press Control-C to stop the server.'
    (sleep 1; open "$url/") &
    exec python3 serve.py --port "$port"
  fi
done
echo 'The usual local ports are in use. Run python3 serve.py --port 8020 to choose another.'
exit 1
