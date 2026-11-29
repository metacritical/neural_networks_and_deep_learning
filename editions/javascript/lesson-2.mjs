import * as tf from '@tensorflow/tfjs';
import { Network } from './network.mjs';

const net = new Network([2, 3, 2]);
tf.tidy(() => {
  const inputs = net.batch([[0.2, 0.7]]);
  const targets = net.targets([1]);
  const { biases, weights } = net.backprop(inputs, targets);
  console.log(biases.map(gradient => gradient.shape));  // [[3, 1], [2, 1]]
  console.log(weights.map(gradient => gradient.shape)); // [[3, 2], [2, 3]]
});
net.dispose();
