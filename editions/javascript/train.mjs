import { Network, miniBatches, seededRandom } from './network.mjs';
import { ConvClassifier } from './convolution.mjs';
import { loadMNIST } from './mnist.mjs';

const [directory, model = 'dense', epochArgument = '3', countArgument] = process.argv.slice(2);
const epochs = Number(epochArgument);
const count = countArgument === undefined ? Infinity : Number(countArgument);
if (!directory || !['dense', 'regularized', 'conv'].includes(model) ||
    !Number.isInteger(epochs) || epochs < 1 || !(count === Infinity || Number.isInteger(count) && count > 0)) {
  throw new Error('Usage: node train.mjs MNIST_DIR [dense|regularized|conv] [epochs] [training_count]');
}
const training = loadMNIST(directory, 'train', count + 10_000);
const validationSize = Math.min(10_000, Math.floor(training.length / 6));
const validation = training.splice(training.length - validationSize);
training.length = Math.min(training.length, count);
const test = loadMNIST(directory, 't10k');
if (!training.length) throw new Error('Training split is empty');

if (model === 'conv') {
  const net = new ConvClassifier();
  try {
    const random = seededRandom(42);
    const score = samples => samples.reduce((correct, [image, label]) =>
      correct + Number(net.predict([image])[0] === label), 0);
    for (let epoch = 1; epoch <= epochs; epoch++) {
      for (const samples of miniBatches(training, 10, random)) {
        net.trainBatch(samples.map(([image]) => image), samples.map(([, label]) => label), 0.05);
      }
      console.log(`Epoch ${epoch}: ${score(validation)}/${validation.length} validation`);
    }
    console.log(`${score(test)}/${test.length} test`);
  } finally {
    net.dispose();
  }
} else {
  const regularized = model === 'regularized';
  const net = new Network([784, 30, 10], {
    scaled: regularized, cost: regularized ? 'crossEntropy' : 'quadratic'
  });
  try {
    net.sgd(training, {
      epochs, miniBatchSize: 10, eta: regularized ? 0.5 : 3, l2: regularized ? 5 : 0, validation,
      onEpoch: (epoch, correct) => console.log(`Epoch ${epoch}: ${correct}/${validation.length} validation`)
    });
    console.log(`${net.accuracy(test)}/${test.length} test`);
  } finally {
    net.dispose();
  }
}
