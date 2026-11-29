require_relative "convolution"
require_relative "mnist"

# One mini-batch. Use train.rb for an epoch loop and validation.
samples = Nielsen::MNIST.load(ARGV.fetch(0), "train", count: 10)
images, labels = samples.transpose
net = Nielsen::ConvClassifier.new
net.train_batch(images, labels, eta: 0.05)
p net.predict(images)
