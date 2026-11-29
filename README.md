# Neural Networks and Deep Learning

By Michael Nielsen / Oct 2018.

This offline edition of Michael Nielsen’s textbook follows six chapters from handwritten digit recognition through backpropagation, regularization, universal approximation, the vanishing gradient problem, and convolutional networks. It includes a new cover, typeset equations, a bibliography of selected works linked from the text, and a topic index.

- [PDF](output/neural-networks-and-deep-learning.pdf) with page numbers, clickable contents, and animation previews with embedded GIF attachments and browser playback links
- [EPUB](output/neural-networks-and-deep-learning.epub) with reflowable text and three animated GIFs
- [Debug bundle](output/neural-networks-and-deep-learning-debug.zip) for previewing the typeset HTML offline. Extract it and open `source/print.html`.

## Ruby edition

This edition adds runnable TensorGem examples to all six chapters and includes the Ruby source listings. It credits Michael Nielsen on the cover and Pankaj Doharey for the translation on the interior title page.

- [Ruby PDF](output/neural-networks-and-deep-learning-ruby.pdf)
- [Ruby EPUB](output/neural-networks-and-deep-learning-ruby.epub)
- [Ruby offline preview](output/neural-networks-and-deep-learning-ruby-debug.zip)
- [Source and setup instructions](editions/ruby/README.md)

## JavaScript edition

The JavaScript examples use TensorFlow.js for tensor arithmetic and implement backpropagation, optimization, and convolution explicitly. The cover names Michael Nielsen. The interior title page credits Pankaj Doharey for the translation.

- [JavaScript PDF](output/neural-networks-and-deep-learning-javascript.pdf)
- [JavaScript EPUB](output/neural-networks-and-deep-learning-javascript.epub)
- [JavaScript offline preview](output/neural-networks-and-deep-learning-javascript-debug.zip)
- [Source and setup instructions](editions/javascript/README.md)

## Build from source

Install Node.js 22 or newer, Python 3.8 or newer, Pandoc, FFmpeg, and WeasyPrint. Ensure `pandoc` and `weasyprint` are on your PATH. Install Georgia or a compatible serif font for similar PDF pagination.

```sh
npm ci
npm run build
```

The build starts from [the assembled HTML draft](source/book.html) and uses the figures and media stored in this repository. MathJax typesets the equations as SVG, Pandoc packages the EPUB, and WeasyPrint lays out the PDF. All three downloads are written to `output/`. The original three MP4 files are in `source/movies/`.

## Attribution

Michael A. Nielsen, *Neural Networks and Deep Learning*, Determination Press, 2015. The text and original figures are reproduced from the October 2018 edition under [Creative Commons Attribution-NonCommercial 3.0 Unported](https://creativecommons.org/licenses/by-nc/3.0/). This edition reformats the archived material and adds a newly generated cover. [Internet Archive source](https://web.archive.org/web/20190105184345/http://neuralnetworksanddeeplearning.com/index.html).

The original archived HTML pages are also included in `source/`, alongside the assembled draft and downloaded media.
