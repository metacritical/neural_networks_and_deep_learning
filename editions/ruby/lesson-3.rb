require_relative "network"
require_relative "mnist"

training = Nielsen::MNIST.load(ARGV.fetch(0), "train")
validation = training.pop([10_000, training.length / 6].min)
net = Nielsen::Network.new([784, 30, 10], cost: :cross_entropy)
net.sgd(training, epochs: Integer(ARGV.fetch(1, 30)), mini_batch_size: 10, eta: 0.5,
        l2: 5.0, validation: validation) do |epoch, correct|
  puts "Epoch #{epoch}: #{correct}/#{validation.length}"
end
