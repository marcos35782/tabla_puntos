#!/usr/bin/env bash
# Arma el video de presentación: datos → figuras → música → escenas → video final.
# Uso: bash tools/intro-video/make.sh   (desde la raíz del repo)
set -euo pipefail
cd "$(dirname "$0")"
python3 prepare.py
python3 music.py
python3 render.py scene all
cd build
ls s[0-9]*.mp4 | grep -v '\.tmp\.' | sort | sed "s/^/file '/;s/$/'/" > list.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -c copy video.mp4
ffmpeg -y -loglevel error -i video.mp4 -i music.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest "intro.mp4"
echo "Listo: tools/intro-video/build/intro.mp4"
