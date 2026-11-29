# Ruby edition

Original by Michael Nielsen. Translation by Pankaj Doharey.

The Ruby examples use TensorGem for matrix products, transposes, elementwise
operations, and activations. The book uses Ruby code throughout and retains
Nielsen’s exposition and historical figures where they apply.
The convolutional example is a compact implementation of convolution, ReLU,
max pooling, and a softmax classifier with explicit gradients. Nielsen's
historical experiments used a different architecture and training environment.

## Run the examples

From this directory, install the pinned TensorGem revision with Bundler.

```sh
bundle install
bundle exec ruby test_examples.rb
bundle exec ruby lesson-2.rb
```

For MNIST, put the standard gzip IDX image and label files in one directory.
Keep their standard names, starting with `train-` and `t10k-`. The trainer
reserves up to 10,000 examples for validation and reports test accuracy after training.

```sh
bundle exec ruby train.rb /path/to/mnist dense 3
bundle exec ruby train.rb /path/to/mnist regularized 3
bundle exec ruby train.rb /path/to/mnist conv 3
```

The examples use the native CPU backend by default. On a supported Apple Silicon
Mac, run `TENSOR_REQUIRE_ANE=1 bundle exec ruby test_examples.rb` to also compare
an ANE forward pass against the CPU. The gem uses float16 internally on the ANE.

The six `lesson-*.rb` files and `depth-study.rb` are the exact chapter listings. From the repository
root, build both editions and run `python3 editions/test_listings.py` after
installing both editions’ dependencies to exercise each listing, printed command, and training mode on a small IDX fixture.

To build the Ruby PDF and EPUB from the repository root, run
`npm ci` and `BOOK_EDITION=ruby npm run build`. The filenames end in `-ruby`.
