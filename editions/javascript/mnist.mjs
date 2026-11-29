import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

export function loadMNIST(directory, prefix, count = Infinity) {
  const read = suffix => gunzipSync(readFileSync(join(directory, `${prefix}-${suffix}.gz`)));
  const images = read('images-idx3-ubyte');
  const labels = read('labels-idx1-ubyte');
  if (images.length < 16 || labels.length < 8) throw new Error('Truncated IDX header');
  const size = images.readUInt32BE(4);
  if (images.readUInt32BE(0) !== 2051 || labels.readUInt32BE(0) !== 2049 ||
      labels.readUInt32BE(4) !== size || images.readUInt32BE(8) !== 28 || images.readUInt32BE(12) !== 28) {
    throw new Error('Invalid MNIST IDX headers');
  }
  if (images.length !== 16 + 784 * size || labels.length !== 8 + size) {
    throw new Error('Invalid MNIST IDX file sizes');
  }
  return Array.from({ length: Math.min(size, count) }, (_, index) => {
    const start = 16 + index * 784;
    return [Array.from(images.subarray(start, start + 784), value => value / 255), labels[8 + index]];
  });
}
