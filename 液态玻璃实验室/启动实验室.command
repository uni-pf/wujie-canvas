#!/bin/zsh
cd "${0:A:h}"
if curl -fsS --max-time 1 http://127.0.0.1:8780/src/glass.frag >/dev/null; then
  open 'http://127.0.0.1:8780/'
  exit
fi
(
  for attempt in {1..30}; do
    if curl -fsS --max-time 1 http://127.0.0.1:8780/src/glass.frag >/dev/null; then
      open 'http://127.0.0.1:8780/'
      break
    fi
    sleep .15
  done
) &
exec python3 -m http.server 8780 --bind 127.0.0.1
