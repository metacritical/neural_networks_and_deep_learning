import * as tf from '@tensorflow/tfjs';

function tower(x, y) {
  return tf.tidy(() => {
    const input = tf.tensor2d([[x], [y]]);
    const weights = tf.tensor2d([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    const thresholds = tf.tensor2d([[0.2], [-0.6], [0.3], [-0.8]]);
    const inside = weights.matMul(input).sub(thresholds).greaterEqual(0).sum();
    return inside.dataSync()[0] === 4 ? 1 : 0;
  });
}

console.log(tower(0.4, 0.5)); // 1
console.log(tower(0.8, 0.5)); // 0
