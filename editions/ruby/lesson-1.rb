require_relative "network"
require_relative "mnist"

directory = ARGV.fetch(0)
training = Nielsen::MNIST.load(directory, "train")
validation = training.pop([10_000, training.length / 6].min)
width = Integer(ARGV.fetch(2, 30))
speed = Float(ARGV.fetch(3, 3.0))
sizes = width.zero? ? [784, 10] : [784, width, 10]
net = Nielsen::Network.new(sizes, scaled: false)
net.sgd(training, epochs: Integer(ARGV.fetch(1, 30)), mini_batch_size: 10, eta: speed,
        validation: validation) do |epoch, correct|
  puts "Epoch #{epoch}: #{correct}/#{validation.length}"
end
