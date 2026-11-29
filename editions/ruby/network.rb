require "tensor"

module Nielsen
  # A batch is a matrix with one example per column.
  class Network
    attr_reader :weights, :biases

    def initialize(sizes, hidden: :sigmoid, cost: :quadratic, scaled: true,
                   seed: 42, backend: :cpu)
      raise ArgumentError, "provide at least two positive layer sizes" unless
        sizes.length >= 2 && sizes.all? { |size| size.is_a?(Integer) && size.positive? }
      raise ArgumentError, "unknown hidden activation" unless %i[sigmoid relu].include?(hidden)
      raise ArgumentError, "unknown cost" unless %i[quadratic cross_entropy softmax].include?(cost)

      @hidden = hidden
      @cost = cost
      @backend = backend
      @dtype = backend == :ane ? "float32" : "float64"
      @random = Random.new(seed)
      @weights = sizes.each_cons(2).map do |inputs, outputs|
        scale = scaled ? 1.0 / Math.sqrt(inputs) : 1.0
        Tensor.build(outputs, inputs, dtype: @dtype) { normal * scale }
      end
      @biases = sizes.drop(1).map do |outputs|
        Tensor.build(outputs, 1, dtype: @dtype) { normal }
      end
    end

    def batch(examples)
      Tensor.from_array(examples.transpose, @dtype)
    end

    def feedforward(input)
      forward_pass(input).first.last
    end

    def predict(examples)
      feedforward(batch(examples)).to_a.transpose.map do |scores|
        scores.each_index.max_by { |index| scores[index] }
      end
    end

    # Equations BP1-BP4. Keep the derivatives visible instead of using autodiff.
    def backprop(input, target)
      activations, weighted_inputs = forward_pass(input)
      delta = activations.last.subtract(target)
      if @cost == :quadratic
        delta = delta.hadamard(activation_prime(weighted_inputs.last, :sigmoid))
      end

      bias_gradients = Array.new(@weights.length)
      weight_gradients = Array.new(@weights.length)
      (@weights.length - 1).downto(0) do |layer|
        bias_gradients[layer] = Tensor.from_array(delta.to_a.map { |row| [row.sum] }, @dtype)
        weight_gradients[layer] = multiply(delta, activations[layer].transpose)
        if layer.positive?
          delta = multiply(@weights[layer].transpose, delta)
            .hadamard(activation_prime(weighted_inputs[layer - 1], @hidden))
        end
      end
      input_gradient = multiply(@weights.first.transpose, delta)
      [bias_gradients, weight_gradients, input_gradient]
    end

    def train_batch(input, target, eta:, l2: 0.0, training_size: input.column_count)
      bias_gradients, weight_gradients, input_gradient = backprop(input, target)
      step = eta / input.column_count.to_f
      decay = 1.0 - eta * l2 / training_size
      @weights = @weights.zip(weight_gradients).map do |weight, gradient|
        weight.scale(decay).subtract(gradient.scale(step))
      end
      @biases = @biases.zip(bias_gradients).map do |bias, gradient|
        bias.subtract(gradient.scale(step))
      end
      input_gradient
    end

    def sgd(training, epochs:, mini_batch_size:, eta:, l2: 0.0, validation: nil)
      raise ArgumentError, "training data required" if training.empty?
      raise ArgumentError, "mini_batch_size must be positive" unless mini_batch_size.positive?

      epochs.times do |epoch|
        training.shuffle(random: @random).each_slice(mini_batch_size) do |examples|
          inputs, labels = examples.transpose
          train_batch(batch(inputs), targets(labels), eta: eta, l2: l2, training_size: training.length)
        end
        yield epoch + 1, accuracy(validation) if block_given? && validation
      end
      self
    end

    def targets(labels)
      outputs = @biases.last.row_count
      Tensor.build(outputs, labels.length, dtype: @dtype) do |index, example|
        index == labels.fetch(example) ? 1.0 : 0.0
      end
    end

    def accuracy(examples)
      examples.each_slice(128).sum do |slice|
        inputs, labels = slice.transpose
        predict(inputs).zip(labels).count { |guess, expected| guess == expected }
      end
    end

    private

    def multiply(left, right)
      left.matmul(right, backend: @backend)
    end

    def forward_pass(input)
      activations = [input]
      weighted_inputs = []
      @weights.each_with_index do |weight, layer|
        product = multiply(weight, activations.last)
        bias = @biases[layer].to_a.flatten
        z = Tensor.from_array(product.to_a.each_with_index.map do |row, index|
          row.map { |value| value + bias[index] }
        end, @dtype)
        weighted_inputs << z
        output = layer == @weights.length - 1
        activations << if output && @cost == :softmax
          z.transpose.softmax.transpose
        else
          activate(z, output ? :sigmoid : @hidden)
        end
      end
      [activations, weighted_inputs]
    end

    def activate(z, activation)
      return z.relu if activation == :relu

      Tensor.from_array(z.to_a.map { |row| row.map { |value| sigmoid(value) } }, @dtype)
    end

    def activation_prime(z, activation)
      return z.relu_grad if activation == :relu

      Tensor.from_array(z.to_a.map do |row|
        row.map { |value| a = sigmoid(value); a * (1.0 - a) }
      end, @dtype)
    end

    def sigmoid(value)
      if value >= 0
        1.0 / (1.0 + Math.exp(-value))
      else
        exp = Math.exp(value)
        exp / (1.0 + exp)
      end
    end

    def normal
      radius = Math.sqrt(-2.0 * Math.log(1.0 - @random.rand))
      radius * Math.cos(2.0 * Math::PI * @random.rand)
    end
  end
end
