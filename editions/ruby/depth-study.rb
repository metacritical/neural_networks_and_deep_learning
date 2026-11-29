require_relative "network"
require_relative "mnist"

training = Nielsen::MNIST.load(ARGV.fetch(0), "train")
validation = training.pop([10_000, training.length / 6].min)
epochs = Integer(ARGV.fetch(1, 30))
training = training.take(Integer(ARGV.fetch(2, training.length)))

(1..4).each do |depth|
  net = Nielsen::Network.new([784] + [30] * depth + [10], cost: :cross_entropy)
  net.sgd(training, epochs: epochs, mini_batch_size: 10, eta: 0.1,
          l2: 5.0, validation: validation) do |epoch, correct|
    puts "Depth #{depth}, epoch #{epoch}: #{correct}/#{validation.length}"
  end
end
