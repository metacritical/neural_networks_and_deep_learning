import { ConvClassifier } from './convolution.mjs';
import { loadMNIST } from './mnist.mjs';

// One mini-batch. Use train.mjs for an epoch loop and validation.
const samples = loadMNIST(process.argv[2], 'train', 10);
const images = samples.map(([pixels]) => pixels);
const labels = samples.map(([, label]) => label);
const net = new ConvClassifier();
try {
  net.trainBatch(images, labels, 0.05);
  console.log(net.predict(images));
} finally {
  net.dispose();
}
