# Neural Networks and Deep Learning

By Michael Nielsen / Oct 2018.

This offline edition of Michael Nielsen’s textbook follows six chapters from handwritten digit recognition through backpropagation, regularization, universal approximation, the vanishing gradient problem, and convolutional networks. It includes a new cover, typeset equations, a bibliography of selected works linked from the text, and a topic index.

## Editions

| Edition | PDF | EPUB | Offline preview | Code |
| --- | --- | --- | --- | --- |
| Python 3 and PyTorch · updated by Andriy Burkov | [PDF](output/neural-networks-and-deep-learning-python3.pdf) | [EPUB](output/neural-networks-and-deep-learning-python3.epub) | [ZIP](output/neural-networks-and-deep-learning-python3-debug.zip) | [Python 3 examples](editions/python/) |
| Original Python 2 archive | [PDF](output/neural-networks-and-deep-learning.pdf) | [EPUB](output/neural-networks-and-deep-learning.epub) | [ZIP](output/neural-networks-and-deep-learning-debug.zip) | [Python 2 listings](editions/python/legacy/) |
| Ruby | [PDF](output/neural-networks-and-deep-learning-ruby.pdf) | [EPUB](output/neural-networks-and-deep-learning-ruby.epub) | [ZIP](output/neural-networks-and-deep-learning-ruby-debug.zip) | [Ruby examples](editions/ruby/) |
| JavaScript | [PDF](output/neural-networks-and-deep-learning-javascript.pdf) | [EPUB](output/neural-networks-and-deep-learning-javascript.epub) | [ZIP](output/neural-networks-and-deep-learning-javascript-debug.zip) | [JavaScript examples](editions/javascript/) |

The Ruby and JavaScript editions use TensorGem and TensorFlow.js, respectively.
Their examples appear in the chapters that explain them. Both covers credit
Michael Nielsen, and the interior title pages credit Pankaj Doharey for the
translation. Applicable mathematical errata from Andriy Burkov’s [November 2026 update](https://nielsendeeplearningbook.org/book-updated/) are included. The Python 3 edition also includes Burkov’s updated examples and experimental results.

The PDFs include animation previews with embedded GIFs and browser playback
links. The EPUBs include animated GIFs. The offline editions also include rendered figures from the website’s JavaScript demonstrations. You can change the weights and biases in the [interactive Chapter 4](https://nielsendeeplearningbook.org/book-updated/chap4.html). To use an offline preview, extract
its ZIP and open the HTML file under `source/`.

For a single column in Apple Books on Mac, open Appearance, choose your theme, select Customize, and turn off **Allow Multiple Columns**. [Apple Books appearance settings](https://support.apple.com/guide/books/ibks8923126d/mac)

## Build from source

Install Node.js 22 or newer, Python 3.8 or newer, Pandoc, FFmpeg, and WeasyPrint. Ensure `pandoc` and `weasyprint` are on your PATH. Install Georgia or a compatible serif font for similar PDF pagination.

```sh
npm ci
npm run build
```

Set `BOOK_EDITION` to `python3`, `ruby`, or `javascript` before running `npm run build` for the corresponding edition.

The build starts from [the assembled HTML draft](source/book.html) and uses the figures and media stored in this repository. MathJax typesets the equations as SVG, Pandoc packages the EPUB, and WeasyPrint lays out the PDF. All three downloads are written to `output/`. The original three MP4 files are in `source/movies/`.

## Attribution

Michael A. Nielsen, *Neural Networks and Deep Learning*, Determination Press, 2015. The text and original figures are reproduced from the October 2018 edition under [Creative Commons Attribution-NonCommercial 3.0 Unported](https://creativecommons.org/licenses/by-nc/3.0/). This edition reformats the archived material and adds a newly generated cover. [Internet Archive source](https://web.archive.org/web/20190105184345/http://neuralnetworksanddeeplearning.com/index.html).

The original archived HTML pages are also included in `source/`, alongside the assembled draft and downloaded media.
