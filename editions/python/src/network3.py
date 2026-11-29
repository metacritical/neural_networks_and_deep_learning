"""network3.py
~~~~~~~~~~~~~~

A PyTorch-based program for training and running simple neural networks.
Supports fully-connected, convolutional-pooling, and softmax layers.
The learning rule is mini-batch stochastic gradient descent, with optional
L2 regularization and dropout.  The emphasis is on clarity, not speed.
"""

import gzip
import pickle
import numpy as np
import torch
from torch import nn
from torch.nn import functional as F

# Activation functions
linear = lambda z: z
ReLU = F.relu
sigmoid = torch.sigmoid
tanh = torch.tanh

# Select the device explicitly: "cpu", "cuda" for NVIDIA, or "mps" for Apple Metal.
DEVICE = torch.device("cpu")


def load_data_shared(filename='../data/mnist.pkl.gz'):
    """Load the three MNIST datasets into tensors on the selected device."""
    with gzip.open(filename, 'rb') as f:
        datasets = pickle.load(f, encoding='latin1')
    return [(torch.as_tensor(x, dtype=torch.float32, device=DEVICE),
             torch.as_tensor(y, dtype=torch.long, device=DEVICE))
            for x, y in datasets]


class Network(nn.Module):

    def __init__(self, layers, mini_batch_size):
        """Construct a network from a list of layers."""
        super().__init__()
        self.layers = nn.ModuleList(layers)
        self.mini_batch_size = mini_batch_size
        self.to(DEVICE)

    def forward(self, x):
        """Compute the network's output for a mini-batch."""
        for layer in self.layers:
            x = layer(x)
        return x

    def SGD(self, training_data, epochs, mini_batch_size, eta,
            validation_data, test_data, lmbda=0.0):
        """Train using mini-batch stochastic gradient descent."""
        if epochs < 1 or mini_batch_size < 1:
            raise ValueError('epochs and mini_batch_size must be positive')
        if any(size(data) < mini_batch_size
               for data in (training_data, validation_data, test_data)):
            raise ValueError('Each dataset must contain at least one mini-batch')
        training_x, training_y = training_data
        validation_x, validation_y = validation_data
        test_x, test_y = test_data
        self._test_x = test_x
        num_training_batches = size(training_data)//mini_batch_size
        num_validation_batches = size(validation_data)//mini_batch_size
        num_test_batches = size(test_data)//mini_batch_size
        best_validation_accuracy = -1.0
        best_iteration = -1
        test_accuracy = 0.0
        for epoch in range(epochs):
            for minibatch_index in range(num_training_batches):
                self.train()
                iteration = num_training_batches*epoch+minibatch_index
                if iteration % 1000 == 0:
                    print('Training mini-batch number {0}'.format(iteration))
                start = minibatch_index*mini_batch_size
                stop = start+mini_batch_size
                self.zero_grad(set_to_none=True)
                self(training_x[start:stop])
                l2_norm_squared = sum((layer.w**2).sum() for layer in self.layers)
                cost = self.layers[-1].cost(training_y[start:stop])+\
                       0.5*lmbda*l2_norm_squared/num_training_batches
                cost.backward()
                with torch.no_grad():
                    for param in self.parameters():
                        param -= eta*param.grad
            self.eval()
            with torch.no_grad():
                validation_accuracy = np.mean([
                    self._mini_batch_accuracy(validation_x, validation_y, j,
                                              mini_batch_size)
                    for j in range(num_validation_batches)])
                print('Epoch {0}: validation accuracy {1:.2%}'.format(
                    epoch, validation_accuracy))
                if validation_accuracy >= best_validation_accuracy:
                    print('This is the best validation accuracy to date.')
                    best_validation_accuracy = validation_accuracy
                    best_iteration = iteration
                    test_accuracy = np.mean([
                        self._mini_batch_accuracy(test_x, test_y, j, mini_batch_size)
                        for j in range(num_test_batches)])
                    print('The corresponding test accuracy is {0:.2%}'.format(
                        test_accuracy))
        print('Finished training network.')
        print('Best validation accuracy of {0:.2%} obtained at iteration {1}'.format(
            best_validation_accuracy, best_iteration))
        print('Corresponding test accuracy of {0:.2%}'.format(test_accuracy))

    def _mini_batch_accuracy(self, x, y, index, mini_batch_size):
        start = index*mini_batch_size
        stop = start+mini_batch_size
        self(x[start:stop])
        return self.layers[-1].accuracy(y[start:stop]).item()

    def test_mb_predictions(self, index):
        """Return predicted labels for a test mini-batch after calling SGD."""
        self.eval()
        start = index*self.mini_batch_size
        stop = start+self.mini_batch_size
        with torch.no_grad():
            return self(self._test_x[start:stop]).argmax(dim=1).cpu().numpy()


class ConvPoolLayer(nn.Module):
    """A convolution followed by max-pooling and an activation function."""

    def __init__(self, filter_shape, image_shape, poolsize=(2, 2),
                 activation_fn=sigmoid):
        super().__init__()
        self.filter_shape = filter_shape
        self.image_shape = image_shape
        self.poolsize = poolsize
        self.activation_fn = activation_fn
        n_out = filter_shape[0]*np.prod(filter_shape[2:])/np.prod(poolsize)
        self.w = nn.Parameter(torch.tensor(
            np.random.normal(0, np.sqrt(1.0/n_out), size=filter_shape),
            dtype=torch.float32))
        self.b = nn.Parameter(torch.tensor(
            np.random.normal(0, 1.0, size=(filter_shape[0],)),
            dtype=torch.float32))

    def forward(self, inpt):
        inpt = inpt.reshape((-1,)+self.image_shape[1:])
        conv_out = F.conv2d(inpt, self.w)
        pooled_out = F.max_pool2d(conv_out, self.poolsize)
        return self.activation_fn(pooled_out+self.b.reshape(1, -1, 1, 1))


class FullyConnectedLayer(nn.Module):

    def __init__(self, n_in, n_out, activation_fn=sigmoid, p_dropout=0.0):
        super().__init__()
        self.n_in = n_in
        self.n_out = n_out
        self.activation_fn = activation_fn
        self.p_dropout = p_dropout
        self.w = nn.Parameter(torch.tensor(
            np.random.normal(0, np.sqrt(1.0/n_in), size=(n_in, n_out)),
            dtype=torch.float32))
        self.b = nn.Parameter(torch.tensor(
            np.random.normal(0, 1.0, size=(n_out,)), dtype=torch.float32))

    def forward(self, inpt):
        inpt = inpt.reshape(-1, self.n_in)
        inpt = dropout_layer(inpt, self.p_dropout, self.training)
        self.output = self.activation_fn(inpt @ self.w+self.b)
        self.y_out = self.output.argmax(dim=1)
        return self.output

    def accuracy(self, y):
        """Return accuracy for the most recent mini-batch."""
        return (y == self.y_out).float().mean()


class SoftmaxLayer(nn.Module):

    def __init__(self, n_in, n_out, p_dropout=0.0):
        super().__init__()
        self.n_in = n_in
        self.n_out = n_out
        self.p_dropout = p_dropout
        self.w = nn.Parameter(torch.zeros(n_in, n_out, dtype=torch.float32))
        self.b = nn.Parameter(torch.zeros(n_out, dtype=torch.float32))

    def forward(self, inpt):
        inpt = inpt.reshape(-1, self.n_in)
        inpt = dropout_layer(inpt, self.p_dropout, self.training)
        self.logits = inpt @ self.w+self.b
        self.output = F.softmax(self.logits, dim=1)
        self.y_out = self.output.argmax(dim=1)
        return self.output

    def cost(self, y):
        """Return the mean negative log-likelihood, computed from logits."""
        return F.cross_entropy(self.logits, y)

    def accuracy(self, y):
        """Return accuracy for the most recent mini-batch."""
        return (y == self.y_out).float().mean()


def size(data):
    """Return the number of examples in a dataset."""
    return data[0].shape[0]


def dropout_layer(layer, p_dropout, training):
    """Use unscaled masks in training and scale by keep probability at test."""
    if not training:
        return (1-p_dropout)*layer
    mask = torch.bernoulli(torch.full_like(layer, 1-p_dropout))
    return layer*mask
