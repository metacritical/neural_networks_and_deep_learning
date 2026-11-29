"""Smoke test Burkov's Python 3 code with a fixture created locally.

Run with the dependencies in src/requirements.txt and requirements-baselines.txt.
"""
import contextlib
import gzip
import pickle
import tempfile
import sys
from pathlib import Path

import numpy as np
import torch


sys.path.insert(0, str(Path(__file__).resolve().parent / "src"))
import expand_mnist
import mnist_average_darkness
import mnist_loader
import mnist_svm
import network
import network2
import network3


def fixture(count):
    images = np.zeros((count, 784), dtype=np.float32)
    labels = np.arange(count) % 2
    for image, label in zip(images, labels):
        image.reshape(28, 28)[:, 4 + 8 * label] = 1.0
    return images, labels


def main():
    np.random.seed(42)
    torch.manual_seed(42)
    torch.set_num_threads(1)
    with tempfile.TemporaryDirectory() as temporary:
        root = Path(temporary)
        (root / "src").mkdir()
        (root / "data").mkdir()
        with gzip.open(root / "data/mnist.pkl.gz", "wb") as stream:
            pickle.dump((fixture(40), fixture(12), fixture(12)), stream)

        with contextlib.chdir(root / "src"):
            training, validation, test = mnist_loader.load_data_wrapper()
            training, validation, test = list(training), list(validation), list(test)
            assert len(training) == 40 and training[0][1].shape == (10, 1)

            dense = network.Network([784, 8, 10])
            dense.SGD(training, 3, 4, 0.5, test_data=test)
            assert np.isfinite(dense.feedforward(training[0][0])).all()

            regularized = network2.Network([784, 8, 10], cost=network2.CrossEntropyCost)
            _, scores, _, _ = regularized.SGD(
                training, 3, 4, 0.5, lmbda=1.0, evaluation_data=validation,
                monitor_evaluation_accuracy=True,
            )
            assert len(scores) == 3
            regularized.save("network.json")
            np.testing.assert_array_equal(
                regularized.feedforward(training[0][0]),
                network2.load("network.json").feedforward(training[0][0]),
            )

            training_t, validation_t, test_t = network3.load_data_shared()
            convolutional = network3.Network([
                network3.ConvPoolLayer(
                    filter_shape=(3, 1, 5, 5), image_shape=(4, 1, 28, 28),
                    activation_fn=network3.ReLU,
                ),
                network3.FullyConnectedLayer(3 * 12 * 12, 8, activation_fn=network3.ReLU,
                                             p_dropout=0.25),
                network3.SoftmaxLayer(8, 10),
            ], 4)
            convolutional.SGD(training_t, 2, 4, 0.25, validation_t, test_t, lmbda=0.1)
            assert convolutional.test_mb_predictions(0).shape == (4,)
            assert all(p.isfinite().all() for p in convolutional.parameters())

            assert expand_mnist.expand() == 200
            augmented, _, _ = network3.load_data_shared("../data/mnist_expanded.pkl.gz")
            assert augmented[0].shape == (200, 784)
            mnist_average_darkness.main()
            mnist_svm.svm_baseline()

    print("Python 3 MNIST loader, dense networks, PyTorch convolution, augmentation, and baselines passed.")


if __name__ == "__main__":
    main()
