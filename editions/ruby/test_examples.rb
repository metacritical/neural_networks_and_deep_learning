require_relative "convolution"
require_relative "mnist"
require "tmpdir"

def near(expected, actual, tolerance = 1e-7)
  raise "Expected #{expected}, got #{actual}" unless (expected - actual).abs <= tolerance
end

def numerical_derivative(tensor)
  value = tensor[0, 0]
  epsilon = 1e-5
  tensor[0, 0] = value + epsilon
  plus = yield
  tensor[0, 0] = value - epsilon
  minus = yield
  (plus - minus) / (2 * epsilon)
ensure
  tensor[0, 0] = value
end

inputs = [[0, 1], [1, 0]]
labels = [0, 1]
net = Nielsen::Network.new([2, 3, 2], cost: :cross_entropy)
batch = net.batch(inputs)
targets = net.targets(labels)
_, gradients = net.backprop(batch, targets)
derivative = numerical_derivative(net.weights.first) do
  net.feedforward(batch).to_a.zip(targets.to_a).sum do |row, target_row|
    row.zip(target_row).sum { |value, target| -target * Math.log(value) - (1 - target) * Math.log(1 - value) }
  end
end
near(derivative, gradients.first[0, 0])

data = [[[0, 0], 0], [[0, 1], 0], [[1, 0], 1], [[1, 1], 1]]
net.sgd(data, epochs: 100, mini_batch_size: 4, eta: 1.0, l2: 0.1)
raise "Dense classifier failed to learn" unless net.accuracy(data) == 4

conv = Nielsen::ConvPool.new(side: 3, kernel: 2, filters: 1)
4.times { |index| conv.filters[0, index] = 0.25 }
image = (1..9).map(&:to_f)
features, cache = conv.forward(image)
near(7.0, features.fetch(0))
gradient, = conv.gradients(cache, [1.0])
near(numerical_derivative(conv.filters) { conv.forward(image).first.fetch(0) }, gradient[0, 0])

classifier = Nielsen::ConvClassifier.new(side: 4, kernel: 2, filters: 2, pool: 1, classes: 2)
images = [Array.new(16, 0.0), Array.new(16, 1.0)]
60.times { classifier.train_batch(images, labels, eta: 0.2) }
raise "Convolutional classifier failed to learn" unless classifier.predict(images) == labels

Dir.mktmpdir do |directory|
  Zlib::GzipWriter.open(File.join(directory, "train-images-idx3-ubyte.gz")) do |gzip|
    gzip.write([2051, 1, 28, 28].pack("N4") + 255.chr.b * 784)
  end
  Zlib::GzipWriter.open(File.join(directory, "train-labels-idx1-ubyte.gz")) do |gzip|
    gzip.write([2049, 1].pack("N2") + 7.chr)
  end
  raise "MNIST decode failed" unless Nielsen::MNIST.load(directory, "train") == [[Array.new(784, 1.0), 7]]
end

if ENV["TENSOR_REQUIRE_ANE"] == "1"
  cpu = Nielsen::Network.new([2, 3, 2])
  ane = Nielsen::Network.new([2, 3, 2], backend: :ane)
  expected = cpu.feedforward(cpu.batch(inputs)).to_a
  result = ane.feedforward(ane.batch(inputs)).to_a
  expected.flatten.zip(result.flatten).each { |a, b| near(a, b, 0.002) }
end

puts "Ruby examples passed (CPU: #{Tensor.cpu_backend})"
