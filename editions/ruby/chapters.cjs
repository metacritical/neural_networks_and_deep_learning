const fs = require('node:fs');
const { execFileSync } = require('node:child_process');

const examples = [
  ['Digit recognition with TensorGem',
    'A batch is a matrix with one digit per column. Each pixel contributes one input row. The first run uses the quadratic cost and the original unscaled weight initialization.',
    `require_relative "network"
require_relative "mnist"

directory = ARGV.fetch(0)
training = Nielsen::MNIST.load(directory, "train")
validation = training.pop(10_000)
net = Nielsen::Network.new([784, 30, 10], scaled: false)
net.sgd(training, epochs: 30, mini_batch_size: 10, eta: 3.0,
        validation: validation) do |epoch, correct|
  puts "Epoch #{epoch}: #{correct}/#{validation.length}"
end`],
  ['Inspecting the backpropagation gradients',
    'The two gradient arrays are ordered from the input end of the network to the output end. This example uses one observation, so the gradients are for that observation alone.',
    `require_relative "network"

net = Nielsen::Network.new([2, 3, 2])
inputs = net.batch([[0.2, 0.7]])
targets = net.targets([1])
bias_gradients, weight_gradients = net.backprop(inputs, targets)
p bias_gradients.map(&:shape)   # [[3, 1], [2, 1]]
p weight_gradients.map(&:shape) # [[3, 2], [2, 3]]`],
  ['Cross entropy and weight decay',
    'This example uses scaled initial weights, sigmoid cross entropy, and L2 weight decay. Use the validation set to compare hyperparameters before measuring test accuracy.',
    `require_relative "network"
require_relative "mnist"

training = Nielsen::MNIST.load(ARGV.fetch(0), "train")
validation = training.pop(10_000)
net = Nielsen::Network.new([784, 30, 10], cost: :cross_entropy)
net.sgd(training, epochs: 30, mini_batch_size: 10, eta: 0.5,
        l2: 5.0, validation: validation) do |epoch, correct|
  puts "Epoch #{epoch}: #{correct}/#{validation.length}"
end`],
  ['Building a tower from four step functions',
    'Two steps in each coordinate delimit an interval. The output threshold fires only when the input falls inside both intervals.',
    `require "tensor"

def tower(x, y)
  input = Tensor.from_array([[x], [y]], "float64")
  weights = Tensor.from_array([[1, 0], [-1, 0], [0, 1], [0, -1]], "float64")
  thresholds = Tensor.from_array([[0.2], [-0.6], [0.3], [-0.8]], "float64")
  inside = weights.matmul(input).subtract(thresholds).to_a.flatten.count { |v| v >= 0 }
  inside == 4 ? 1.0 : 0.0
end

p tower(0.4, 0.5) # 1.0
p tower(0.8, 0.5) # 0.0`],
  ['Measuring gradients as depth grows',
    'Compare the Euclidean norm of the weight gradient at each layer. A single seed illustrates the diagnostic. Change the seed and input to see how much the pattern varies.',
    `require_relative "network"

[1, 2, 4, 8].each do |depth|
  net = Nielsen::Network.new([2] + [12] * depth + [2], cost: :cross_entropy)
  _, gradients = net.backprop(net.batch([[0.2, 0.7]]), net.targets([1]))
  norms = gradients.map do |gradient|
    Math.sqrt(gradient.to_a.flatten.sum { |value| value * value })
  end
  p [depth, norms]
end`],
  ['Training a convolutional classifier',
    'TensorGem multiplies the filter matrix by a matrix of image patches. The example applies ReLU and max pooling, then trains a softmax classifier. The backward pass routes each pooled gradient through its winning position. This compact Ruby example uses its own architecture.',
    `require_relative "convolution"
require_relative "mnist"

# One mini-batch. Use train.rb for an epoch loop and validation.
samples = Nielsen::MNIST.load(ARGV.fetch(0), "train", count: 10)
images, labels = samples.transpose
net = Nielsen::ConvClassifier.new
net.train_batch(images, labels, eta: 0.05)
p net.predict(images)`]
];

function highlight(code, language) {
  return execFileSync('pandoc', ['-f', 'markdown', '-t', 'html'], {
    input: '\u0060\u0060\u0060'+language+'\n'+code+'\n\u0060\u0060\u0060\n',
    encoding: 'utf8'
  });
}

exports.addRubyChapters = function addRubyChapters($) {
  const url = 'https://github.com/metacritical/neural_networks_and_deep_learning/tree/main/editions/ruby';
  const intro = $('<aside class="edition-note"><h2>About the Ruby edition</h2><p>Each chapter includes a runnable Ruby example using TensorGem. Nielsen’s original Python excerpts remain in the text for reference. The examples run on the CPU by default. On supported Apple Silicon Macs, TensorGem also offers an opt-in Apple Neural Engine backend for float32 matrix products.</p></aside>');
  intro.append($('<p>').append($('<a>').attr('href', url).text('Download the Ruby examples and setup instructions')));
  $('#index h1').after(intro);

  examples.forEach(([title, description, code], index) => {
    const chapter = $('<div class="ruby-lesson">');
    chapter.append($('<h3>').text(title), $('<p>').text(description));
    chapter.append(highlight(code, 'ruby').replaceAll(/\bcb1\b/g, 'ruby-example-'+(index+1)));
    $('#chap'+(index+1)).append(chapter);
  });

  const listings = $('<section id="ruby-listings"><h1>Ruby reference implementations</h1><p>Save each listing under its heading. Run the examples alongside these files with the TensorGem version listed in the source repository.</p></section>');
  for (const file of ['network.rb', 'convolution.rb', 'mnist.rb', 'train.rb']) {
    const code = fs.readFileSync('editions/ruby/'+file, 'utf8').trimEnd();
    listings.append($('<h3>').text(file));
    listings.append(highlight(code, 'ruby').replaceAll(/\bcb1\b/g, 'ruby-'+file.replace('.', '-')));
  }
  $('#faq').after(listings);
};
