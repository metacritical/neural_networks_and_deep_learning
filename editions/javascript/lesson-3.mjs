import { Network } from './network.mjs';
import { loadMNIST } from './mnist.mjs';

const [directory, epochs = 30, width = 30, eta = 0.5, l2 = 5, limit = Infinity, initialization = 'scaled'] = process.argv.slice(2);
const training = loadMNIST(directory, 'train');
const validationSize = Math.min(10_000, Math.floor(training.length / 6));
const validation = training.splice(training.length - validationSize);
training.length = Math.min(training.length, Number(limit));
const sizes = Number(width) === 0 ? [784, 10] : [784, Number(width), 10];
const net = new Network(sizes, { cost: 'crossEntropy', scaled: initialization !== 'unscaled' });
try {
  net.sgd(training, {
    epochs: Number(epochs), miniBatchSize: 10, eta: Number(eta), l2: Number(l2), validation,
    onEpoch: (epoch, correct) => console.log(`Epoch ${epoch}: ${correct}/${validation.length}`)
  });
} finally {
  net.dispose();
}
