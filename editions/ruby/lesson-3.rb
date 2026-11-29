require_relative "network"
require_relative "mnist"

training = Nielsen::MNIST.load(ARGV.fetch(0), "train")
validation = training.pop([10_000, training.length / 6].min)
width = Integer(ARGV.fetch(2, 30))
eta = Float(ARGV.fetch(3, 0.5))
l2 = Float(ARGV.fetch(4, 5))
training = training.take(Integer(ARGV.fetch(5, training.length)))
scaled = ARGV.fetch(6, "scaled") != "unscaled"
sizes = width.zero? ? [784, 10] : [784, width, 10]
net = Nielsen::Network.new(sizes, cost: :cross_entropy, scaled: scaled)
net.sgd(training, epochs: Integer(ARGV.fetch(1, 30)), mini_batch_size: 10, eta: eta,
        l2: l2, validation: validation) do |epoch, correct|
  puts "Epoch #{epoch}: #{correct}/#{validation.length}"
end
