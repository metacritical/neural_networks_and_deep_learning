require_relative "network"
require_relative "mnist"

directory = ARGV.fetch(0)
training = Nielsen::MNIST.load(directory, "train")
validation = training.pop([10_000, training.length / 6].min)
net = Nielsen::Network.new([784, 30, 10], scaled: false)
net.sgd(training, epochs: Integer(ARGV.fetch(1, 30)), mini_batch_size: 10, eta: 3.0,
        validation: validation) do |epoch, correct|
  puts "Epoch #{epoch}: #{correct}/#{validation.length}"
end
