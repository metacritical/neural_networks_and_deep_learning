#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p output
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
