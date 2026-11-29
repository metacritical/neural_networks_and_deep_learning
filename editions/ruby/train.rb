require_relative "convolution"
require_relative "mnist"

abort "Usage: ruby train.rb MNIST_DIR [dense|regularized|conv] [epochs] [training_count]" unless ARGV[0]
directory, model, epochs, count = ARGV
model ||= "dense"
epochs = Integer(epochs || 3)
count = Integer(count) if count
training = Nielsen::MNIST.load(directory, "train", count: count ? count + 10_000 : nil)
validation = training.pop([10_000, training.length / 6].min)
training = training.take(count) if count
abort "Training split is empty" if training.empty?
test = Nielsen::MNIST.load(directory, "t10k")
case model
when "dense", "regularized"
  regularized = model == "regularized"
  net = Nielsen::Network.new([784, 30, 10],
    cost: regularized ? :cross_entropy : :quadratic, scaled: regularized)
  net.sgd(training, epochs: epochs, mini_batch_size: 10, eta: regularized ? 0.5 : 3.0,
          l2: regularized ? 5.0 : 0.0, validation: validation) do |epoch, correct|
    puts "Epoch #{epoch}: #{correct}/#{validation.length} validation"
  end
  puts "#{net.accuracy(test)}/#{test.length} test"
when "conv"
  net = Nielsen::ConvClassifier.new
  rng = Random.new(42)
  score = lambda do |examples|
    examples.each_slice(64).sum do |slice|
      inputs, labels = slice.transpose
      net.predict(inputs).zip(labels).count { |guess, expected| guess == expected }
    end
  end
  epochs.times do |epoch|
    training.shuffle(random: rng).each_slice(10) do |slice|
      inputs, labels = slice.transpose
      net.train_batch(inputs, labels, eta: 0.05)
    end
    puts "Epoch #{epoch + 1}: #{score.call(validation)}/#{validation.length} validation"
  end
  puts "#{score.call(test)}/#{test.length} test"
else
  abort "Unknown model #{model.inspect}"
end
