import { Network } from './network.mjs';
import { loadMNIST } from './mnist.mjs';

const [directory, epochs = 30] = process.argv.slice(2);
const training = loadMNIST(directory, 'train');
const validationSize = Math.min(10_000, Math.floor(training.length / 6));
const validation = training.splice(training.length - validationSize);
const net = new Network([784, 30, 10], { cost: 'crossEntropy' });
try {
  net.sgd(training, {
    epochs: Number(epochs), miniBatchSize: 10, eta: 0.5, l2: 5, validation,
    onEpoch: (epoch, correct) => console.log(`Epoch ${epoch}: ${correct}/${validation.length}`)
  });
} finally {
  net.dispose();
}
