#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p output
case "${BOOK_EDITION:-original}" in
  original) prefix='' ; suffix='' ; cover='cover.png' ; title='Neural Networks and Deep Learning' ;;
  ruby) prefix='ruby-' ; suffix='-ruby' ; cover='cover-ruby.png' ; title='Neural Networks and Deep Learning — Ruby Edition' ;;
  javascript) prefix='javascript-' ; suffix='-javascript' ; cover='cover-javascript.png' ; title='Neural Networks and Deep Learning — JavaScript Edition' ;;
  python3) prefix='python3-' ; suffix='-python3' ; cover='cover-python3.png' ; title='Neural Networks and Deep Learning — Python 3 and PyTorch Edition' ;;
  *) echo "Unknown BOOK_EDITION: $BOOK_EDITION" >&2; exit 1 ;;
esac
for clip in source/movies/*.mp4; do
  ffmpeg -v error -y -i "$clip" \
    -vf 'fps=12,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse' \
    -loop 0 "${clip%.mp4}.gif"
  ffmpeg -v error -y -sseof -1 -i "${clip%.mp4}.gif" -frames:v 1 "${clip%.mp4}.png"
done
node typeset.cjs
(
  cd source
  pandoc "${prefix}reader.html" -f html -t epub3 --epub-title-page=false --epub-cover-image="../media/$cover" \
    --css=../code.css --css=../epub.css --metadata title="$title" --metadata author='Michael Nielsen' \
    -o "../output/neural-networks-and-deep-learning${suffix}.epub"
  python3 ../epub_layout.py "../output/neural-networks-and-deep-learning${suffix}.epub"
  weasyprint "${prefix}print.html" "../output/neural-networks-and-deep-learning${suffix}.pdf"
)
python3 - "$prefix" "$suffix" "$cover" <<'PY'
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
prefix, suffix, cover = sys.argv[1:]
archive = Path(f"output/neural-networks-and-deep-learning{suffix}-debug.zip")
archive.unlink(missing_ok=True)
with ZipFile(archive, "w", ZIP_DEFLATED) as bundle:
    for path in (Path(f"source/{prefix}print.html"), Path("media") / cover):
        bundle.write(path)
    for directory in ("source/formulas", "source/images", "source/movies", "source/python3-assets"):
        if directory.endswith("python3-assets") and prefix != "python3-":
            continue
        for path in sorted(Path(directory).rglob("*")):
            if path.is_file() and path.suffix != ".mp4":
                bundle.write(path)
PY
