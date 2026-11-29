# JavaScript edition

Original by Michael Nielsen. Translation by Pankaj Doharey.

The six chapter lessons use TensorFlow.js array operations and show the
training algorithm directly. The reference implementations cover dense
networks, explicit backpropagation, MNIST IDX loading, and a trainable
convolutional classifier. The book uses JavaScript code throughout and keeps
Nielsen’s historical figures where they apply. The examples run using Node.js and the TensorFlow.js CPU
backend.

## Run the examples

From this directory, use Node.js 22 or newer.

```sh
npm ci
npm test
node lesson-2.mjs
```

For MNIST, put the standard gzip IDX image and label files in one directory.
Keep their standard names, starting with `train-` and `t10k-`. The trainer
reserves up to 10,000 examples for validation and evaluates the test split
after training.

```sh
node train.mjs /path/to/mnist dense 3
node train.mjs /path/to/mnist regularized 3
node train.mjs /path/to/mnist conv 3
```

The six `lesson-*.mjs` files and `depth-study.mjs` are the exact chapter listings. From the repository
root, build both editions and run `python3 editions/test_listings.py` after
installing both editions’ dependencies to exercise each listing, printed command, and training mode on a small IDX
fixture.

Build the JavaScript PDF and EPUB from the repository root with `npm ci` and
`BOOK_EDITION=javascript npm run build`. The filenames end in `-javascript`.
