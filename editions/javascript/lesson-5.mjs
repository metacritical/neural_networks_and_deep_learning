import * as tf from '@tensorflow/tfjs';
import { Network } from './network.mjs';

for (const depth of [1, 2, 4, 8]) {
  const net = new Network([2, ...Array(depth).fill(12), 2], { cost: 'crossEntropy' });
  const norms = tf.tidy(() => {
    const { weights } = net.backprop(net.batch([[0.2, 0.7]]), net.targets([1]));
    return weights.map(gradient => gradient.norm().dataSync()[0]);
  });
  console.log(depth, norms);
  net.dispose();
}
