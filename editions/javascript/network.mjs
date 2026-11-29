import * as tf from '@tensorflow/tfjs';

// Each column is one example. TensorFlow.js supplies the array operations.
// The forward pass, derivatives and parameter updates are explicit.
export class Network {
  constructor(sizes, { hidden = 'sigmoid', cost = 'quadratic', scaled = true, seed = 42 } = {}) {
    if (sizes.length < 2 || !sizes.every(size => Number.isInteger(size) && size > 0)) {
      throw new RangeError('Provide at least two positive layer sizes');
    }
    if (!['sigmoid', 'relu'].includes(hidden) || !['quadratic', 'crossEntropy', 'softmax'].includes(cost)) {
      throw new RangeError('Unknown activation or cost');
    }
    this.hidden = hidden;
    this.cost = cost;
    this.random = seededRandom(seed);
    this.weights = sizes.slice(1).map((outputs, index) => {
      const inputs = sizes[index];
      return tf.randomNormal([outputs, inputs], 0, scaled ? 1 / Math.sqrt(inputs) : 1,
        'float32', this.random());
    });
    this.biases = sizes.slice(1).map(outputs => tf.randomNormal([outputs, 1], 0, 1, 'float32', this.random()));
  }

  batch(examples) {
    return tf.tidy(() => tf.tensor2d(examples).transpose());
  }

  targets(labels) {
    const classes = this.biases.at(-1).shape[0];
    if (classes === 1) {
      return tf.tensor2d([labels]);
    }
    return tf.tidy(() => tf.oneHot(labels, classes).transpose());
  }

  forwardPass(input) {
    const activations = [input];
    const weightedInputs = [];
    for (const [layer, weight] of this.weights.entries()) {
      const z = weight.matMul(activations.at(-1)).add(this.biases[layer]);
      weightedInputs.push(z);
      const output = layer === this.weights.length - 1;
      if (output && this.cost === 'softmax') {
        activations.push(z.transpose().softmax().transpose());
      } else {
        activations.push(!output && this.hidden === 'relu' ? z.relu() : z.sigmoid());
      }
    }
    return { activations, weightedInputs };
  }

  feedforward(input) {
    return tf.tidy(() => this.forwardPass(input).activations.at(-1));
  }

  predict(examples) {
    return tf.tidy(() => {
      const scores = this.feedforward(this.batch(examples));
      return Array.from((scores.shape[0] === 1 ? scores.greaterEqual(0.5).flatten() : scores.argMax(0)).dataSync());
    });
  }

  // Equations BP1-BP4. The gradient sums over the examples in the batch.
  backprop(input, target) {
    return tf.tidy(() => {
      const { activations, weightedInputs } = this.forwardPass(input);
      let delta = activations.at(-1).sub(target);
      if (this.cost === 'quadratic') delta = delta.mul(sigmoidPrime(activations.at(-1)));

      const biases = Array(this.weights.length);
      const weights = Array(this.weights.length);
      for (let layer = weights.length - 1; layer >= 0; layer--) {
        biases[layer] = delta.sum(1, true);
        weights[layer] = delta.matMul(activations[layer], false, true);
        if (layer > 0) {
          const prime = this.hidden === 'relu'
            ? weightedInputs[layer - 1].greater(0).cast('float32')
            : sigmoidPrime(activations[layer]);
          delta = this.weights[layer].matMul(delta, true).mul(prime);
        }
      }
      const inputGradient = this.weights[0].matMul(delta, true);
      return { biases, weights, inputGradient };
    });
  }

  trainBatch(input, target, { eta, l2 = 0, trainingSize = input.shape[1] }) {
    const oldWeights = this.weights;
    const oldBiases = this.biases;
    const result = tf.tidy(() => {
      const gradients = this.backprop(input, target);
      const step = eta / input.shape[1];
      const decay = 1 - eta * l2 / trainingSize;
      return {
        weights: oldWeights.map((weight, index) => weight.mul(decay).sub(gradients.weights[index].mul(step))),
        biases: oldBiases.map((bias, index) => bias.sub(gradients.biases[index].mul(step))),
        inputGradient: gradients.inputGradient
      };
    });
    // Parameters belong to the network and survive any enclosing batch scope.
    this.weights = result.weights.map(weight => tf.keep(weight));
    this.biases = result.biases.map(bias => tf.keep(bias));
    tf.dispose([oldWeights, oldBiases]);
    return result.inputGradient;
  }

  sgd(training, { epochs, miniBatchSize, eta, l2 = 0, validation, onEpoch }) {
    if (!training.length || !Number.isInteger(miniBatchSize) || miniBatchSize < 1) {
      throw new RangeError('Provide training samples and a positive mini-batch size');
    }
    for (let epoch = 1; epoch <= epochs; epoch++) {
      for (const samples of miniBatches(training, miniBatchSize, this.random)) {
        tf.tidy(() => {
          const input = this.batch(samples.map(([pixels]) => pixels));
          const target = this.targets(samples.map(([, label]) => label));
          this.trainBatch(input, target, { eta, l2, trainingSize: training.length });
        });
      }
      onEpoch?.(epoch, validation ? this.accuracy(validation) : undefined);
    }
  }

  accuracy(samples) {
    let correct = 0;
    for (let start = 0; start < samples.length; start += 128) {
      const batch = samples.slice(start, start + 128);
      this.predict(batch.map(([input]) => input)).forEach((prediction, index) => {
        if (prediction === batch[index][1]) correct++;
      });
    }
    return correct;
  }

  dispose() {
    tf.dispose([this.weights, this.biases]);
  }
}

function sigmoidPrime(activation) {
  return activation.mul(tf.scalar(1).sub(activation));
}

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

export function* miniBatches(samples, size, random) {
  if (!Number.isInteger(size) || size < 1) throw new RangeError('Invalid batch size');
  const order = [...samples];
  for (let index = order.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [order[index], order[other]] = [order[other], order[index]];
  }
  for (let index = 0; index < order.length; index += size) {
    yield order.slice(index, index + size);
  }
}
