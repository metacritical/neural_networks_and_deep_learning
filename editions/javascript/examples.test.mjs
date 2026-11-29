import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as tf from '@tensorflow/tfjs';
import { ConvClassifier, ConvPool } from './convolution.mjs';
import { Network, miniBatches, seededRandom } from './network.mjs';

function close(actual, expected, tolerance = 1e-5) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} differs from ${expected}`);
}

test('dense backprop agrees with a numerical derivative', () => {
  const net = new Network([2, 3, 2], { cost: 'crossEntropy' });
  tf.tidy(() => {
    const input = net.batch([[0, 1], [1, 0]]);
    const targets = net.targets([0, 1]).toFloat();
    const original = net.weights[0];
    const { weights } = net.backprop(input, targets);
    const perturbation = tf.tensor2d([[1, 0], [0, 0], [0, 0]]).mul(0.001);
    const loss = weight => {
      net.weights[0] = weight;
      const output = net.feedforward(input);
      const one = tf.scalar(1);
      return targets.mul(output.log()).add(one.sub(targets).mul(one.sub(output).log())).sum().neg().dataSync()[0];
    };
    const numerical = (loss(original.add(perturbation)) - loss(original.sub(perturbation))) / 0.002;
    net.weights[0] = original;
    close(weights[0].dataSync()[0], numerical, 0.0003);
  });
  net.dispose();
});

test('dense training learns and releases its tensors', () => {
  const startingCount = tf.memory().numTensors;
  const net = new Network([2, 3, 2], { cost: 'crossEntropy' });
  const samples = [[[0, 0], 0], [[0, 1], 0], [[1, 0], 1], [[1, 1], 1]];
  net.sgd(samples, { epochs: 120, miniBatchSize: 3, eta: 1, l2: 0.1 });
  assert.equal(net.accuracy(samples), 4);
  net.dispose();
  assert.equal(tf.memory().numTensors, startingCount);
  const order = [...miniBatches([0, 1, 2], 2, seededRandom(42))].flat().sort();
  assert.deepEqual(order, [0, 1, 2]);
});

test('convolution patches, pooling, and filter gradient agree with a hand calculation', () => {
  const layer = new ConvPool({ side: 3, kernel: 2, filters: 1 });
  layer.filters.dispose();
  layer.filters = tf.fill([1, 4], 0.25);
  tf.tidy(() => {
    const cache = layer.forward([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert.deepEqual(cache.features, [7]);
    const gradient = layer.gradients(cache, [1]);
    assert.deepEqual(gradient.filters.arraySync(), [[5, 6, 8, 9]]);
    assert.deepEqual(gradient.biases.arraySync(), [[1]]);
  });
  layer.dispose();
});

test('end-to-end convolution training learns and releases its tensors', () => {
  const startingCount = tf.memory().numTensors;
  const net = new ConvClassifier({ side: 4, kernel: 2, filters: 2, pool: 1, classes: 2 });
  const images = [Array(16).fill(0), Array(16).fill(1)];
  for (let step = 0; step < 80; step++) net.trainBatch(images, [0, 1], 0.2);
  assert.deepEqual(net.predict(images), [0, 1]);
  net.dispose();
  assert.equal(tf.memory().numTensors, startingCount);
});
