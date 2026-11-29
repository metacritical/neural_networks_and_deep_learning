#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p output
for clip in source/movies/*.mp4; do
  ffmpeg -v error -y -i "$clip" \
    -vf 'fps=12,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse' \
    -loop 0 "${clip%.mp4}.gif"
  ffmpeg -v error -y -sseof -1 -i "${clip%.mp4}.gif" -frames:v 1 "${clip%.mp4}.png"
done
node typeset.cjs
(
  cd source
  pandoc reader.html -f html -t epub3 --epub-cover-image=../media/cover.png \
    --css=../code.css --metadata title='Neural Networks and Deep Learning' --metadata author='Michael Nielsen' \
    -o ../output/neural-networks-and-deep-learning.epub
  weasyprint print.html ../output/neural-networks-and-deep-learning.pdf
)
python3 - <<'PY'
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
archive = Path("output/neural-networks-and-deep-learning-debug.zip")
archive.unlink(missing_ok=True)
with ZipFile(archive, "w", ZIP_DEFLATED) as bundle:
    for path in (Path("source/print.html"), Path("media/cover.png")):
        bundle.write(path)
    for directory in ("source/formulas", "source/images", "source/movies"):
        for path in sorted(Path(directory).glob("*")):
            if path.suffix != ".mp4":
                bundle.write(path)
PY
