import * as tf from '@tensorflow/tfjs';
import { Network } from './network.mjs';

// Valid convolution with explicit patch extraction, ReLU and max pooling.
export class ConvPool {
  constructor({ side, kernel, filters, pool = 2, seed = 42 }) {
    if (![side, kernel, filters, pool].every(n => Number.isInteger(n) && n > 0) || kernel > side) {
      throw new RangeError('Invalid convolution dimensions');
    }
    this.side = side;
    this.pool = pool;
    this.locations = side - kernel + 1;
    this.pooledSide = Math.floor(this.locations / pool);
    if (!this.pooledSide) throw new RangeError('Pool exceeds feature map');
    this.outputSize = filters * this.pooledSide ** 2;
    this.filters = tf.randomUniform([filters, kernel ** 2], -0.2, 0.2, 'float32', seed);
    this.biases = tf.zeros([filters, 1]);
    this.patchIndices = Array.from({ length: this.locations ** 2 }, (_, position) => {
      const row = Math.floor(position / this.locations);
      const column = position % this.locations;
      return Array.from({ length: kernel ** 2 }, (_, offset) =>
        (row + Math.floor(offset / kernel)) * side + column + offset % kernel);
    });
  }

  forward(image) {
    if (image.length !== this.side ** 2) throw new RangeError('Incorrect image size');
    return tf.tidy(() => {
      const patches = tf.tensor2d(this.patchIndices.map(indices => indices.map(index => image[index]))).transpose();
      const z = this.filters.matMul(patches).add(this.biases);
      const activated = z.relu().arraySync();
      const winners = activated.map(row => Array.from({ length: this.pooledSide ** 2 }, (_, window) => {
        const y = Math.floor(window / this.pooledSide) * this.pool;
        const x = (window % this.pooledSide) * this.pool;
        let winner = y * this.locations + x;
        for (let dy = 0; dy < this.pool; dy++) {
          for (let dx = 0; dx < this.pool; dx++) {
            const position = (y + dy) * this.locations + x + dx;
            if (row[position] > row[winner]) winner = position;
          }
        }
        return winner;
      }));
      const features = winners.flatMap((positions, filter) => positions.map(position => activated[filter][position]));
      return { features, patches, z, winners };
    });
  }

  gradients({ patches, z, winners }, featureGradient) {
    return tf.tidy(() => {
      let feature = 0;
      const upstream = winners.map(positions => {
        const row = Array(this.locations ** 2).fill(0);
        for (const position of positions) row[position] = featureGradient[feature++];
        return row;
      });
      const delta = tf.tensor2d(upstream).mul(z.greater(0).cast('float32'));
      return { filters: delta.matMul(patches, false, true), biases: delta.sum(1, true) };
    });
  }

  update(gradients, step) {
    const oldFilters = this.filters;
    const oldBiases = this.biases;
    const { filters, biases } = tf.tidy(() => ({
      filters: oldFilters.sub(tf.addN(gradients.map(gradient => gradient.filters)).mul(step)),
      biases: oldBiases.sub(tf.addN(gradients.map(gradient => gradient.biases)).mul(step))
    }));
    this.filters = tf.keep(filters);
    this.biases = tf.keep(biases);
    tf.dispose([oldFilters, oldBiases]);
  }

  dispose() {
    tf.dispose([this.filters, this.biases]);
  }
}

export class ConvClassifier {
  constructor({ side = 28, kernel = 5, filters = 8, pool = 2, classes = 10, seed = 42 } = {}) {
    this.conv = new ConvPool({ side, kernel, filters, pool, seed });
    this.head = new Network([this.conv.outputSize, classes], { cost: 'softmax', seed });
  }

  predict(images) {
    return tf.tidy(() => this.head.predict(images.map(image => this.conv.forward(image).features)));
  }

  trainBatch(images, labels, eta) {
    tf.tidy(() => {
      const caches = images.map(image => this.conv.forward(image));
      const features = this.head.batch(caches.map(cache => cache.features));
      const upstream = this.head.trainBatch(features, this.head.targets(labels), { eta }).transpose().arraySync();
      this.conv.update(caches.map((cache, index) => this.conv.gradients(cache, upstream[index])), eta / images.length);
    });
  }

  dispose() {
    this.conv.dispose();
    this.head.dispose();
  }
}
