# Python 3 and PyTorch edition

Original by Michael Nielsen. Updated by Andriy Burkov, November 29, 2026.
PDF and EPUB layout by Pankaj Doharey.

The updated examples in `src/` come from Burkov’s [v4 companion bundle](https://nielsendeeplearningbook.org/book-updated/code/examples-python3-v4.zip).
The original MIT license is included. The [Python 2 listings](legacy/) are
preserved for the original edition. Chapter 6 in the updated edition uses
PyTorch, while the earlier dense networks use NumPy and explicit backpropagation.

## Run the examples

Use Python 3.12 and install the pinned dependencies from this directory.

```sh
python3.12 -m venv .venv
. .venv/bin/activate
pip install -r src/requirements.txt -r src/requirements-baselines.txt
python test_examples.py
```

The smoke test creates a small local fixture and exercises the data loader,
dense and regularized training, model serialization, PyTorch convolution,
augmentation, and both baselines. For the full MNIST experiments, follow
the dataset setup in the [updated Chapter 1](https://nielsendeeplearningbook.org/book-updated/chap1.html).
Run examples from `src/` with `mnist.pkl.gz` in `../data/`. Pickle files
can execute code when loaded, so use the pinned dataset from the edition
instructions.

## Build the book

From the repository root, install the JavaScript build dependencies with
`npm ci`, then run `BOOK_EDITION=python3 npm run build`. The build reads the
checked-in snapshot. To refresh the snapshot, save the updated edition’s
chapter and front matter HTML files and their image assets in a directory
matching the site paths. Generate the image list with
`LIST_IMAGES=1 node editions/python/import_book.cjs /path/to/snapshot`,
then run the same command without `LIST_IMAGES` after fetching those assets.
