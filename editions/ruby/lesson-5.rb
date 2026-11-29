require_relative "network"

[1, 2, 4, 8].each do |depth|
  net = Nielsen::Network.new([2] + [12] * depth + [2], cost: :cross_entropy)
  _, gradients = net.backprop(net.batch([[0.2, 0.7]]), net.targets([1]))
  norms = gradients.map do |gradient|
    Math.sqrt(gradient.to_a.flatten.sum { |value| value * value })
  end
  p [depth, norms]
end
