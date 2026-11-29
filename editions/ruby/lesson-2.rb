require_relative "network"

net = Nielsen::Network.new([2, 3, 2])
inputs = net.batch([[0.2, 0.7]])
targets = net.targets([1])
bias_gradients, weight_gradients = net.backprop(inputs, targets)
p bias_gradients.map(&:shape)   # [[3, 1], [2, 1]]
p weight_gradients.map(&:shape) # [[3, 2], [2, 3]]
