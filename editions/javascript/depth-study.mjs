import { Network } from './network.mjs';
import { loadMNIST } from './mnist.mjs';

const [directory, epochs = 30, limit = Infinity] = process.argv.slice(2);
const training = loadMNIST(directory, 'train');
const validationSize = Math.min(10_000, Math.floor(training.length / 6));
const validation = training.splice(training.length - validationSize);
training.length = Math.min(training.length, Number(limit));

for (const depth of [1, 2, 3, 4]) {
  const net = new Network([784, ...Array(depth).fill(30), 10], { cost: 'crossEntropy' });
  try {
    net.sgd(training, {
      epochs: Number(epochs), miniBatchSize: 10, eta: 0.1, l2: 5, validation,
      onEpoch: (epoch, correct) =>
        console.log(`Depth ${depth}, epoch ${epoch}: ${correct}/${validation.length}`)
    });
  } finally {
    net.dispose();
  }
}
