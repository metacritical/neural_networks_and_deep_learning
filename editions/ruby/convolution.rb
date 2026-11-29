require_relative "network"

module Nielsen
  # Valid convolution, ReLU, and non-overlapping max pooling for square images.
  # Rows of patches correspond to offsets inside one filter.
  class ConvPool
    attr_reader :filters, :biases, :output_size

    def initialize(side:, kernel:, filters:, pool: 2, seed: 42)
      unless [side, kernel, filters, pool].all? { |value| value.is_a?(Integer) && value.positive? } && kernel <= side
        raise ArgumentError, "invalid convolution dimensions"
      end

      @side, @kernel, @pool = side, kernel, pool
      @locations = side - kernel + 1
      @pooled_side = @locations / pool
      raise ArgumentError, "pool exceeds feature map" if @pooled_side.zero?

      @output_size = filters * @pooled_side**2
      random = Random.new(seed)
      @filters = Tensor.build(filters, kernel**2, dtype: "float64") { random.rand(-0.2..0.2) }
      @biases = Tensor.new(filters, 1, dtype: "float64")
      @patch_indices = Array.new(@locations**2) do |position|
        row, column = position.divmod(@locations)
        Array.new(kernel**2) do |offset|
          dy, dx = offset.divmod(kernel)
          (row + dy) * side + column + dx
        end
      end
    end

    def forward(image)
      raise ArgumentError, "incorrect image size" unless image.length == @side**2

      patches = Tensor.from_array(
        @patch_indices.map { |indices| image.values_at(*indices) }.transpose, "float64"
      )
      product = @filters.matmul(patches)
      z = Tensor.build(product.row_count, product.column_count, dtype: "float64") do |f, position|
        product[f, position] + @biases[f, 0]
      end
      activated = z.relu
      winners = Array.new(@filters.row_count) do |f|
        Array.new(@pooled_side**2) do |window|
          y, x = window.divmod(@pooled_side)
          Array.new(@pool**2) do |offset|
            dy, dx = offset.divmod(@pool)
            (y * @pool + dy) * @locations + x * @pool + dx
          end.max_by { |position| activated[f, position] }
        end
      end
      features = winners.each_with_index.flat_map do |positions, f|
        positions.map { |position| activated[f, position] }
      end
      [features, [patches, z, winners]]
    end

    def gradients(cache, feature_gradient)
      patches, z, winners = cache
      upstream = Tensor.new(@filters.row_count, @locations**2, dtype: "float64")
      feature = 0
      winners.each_with_index do |positions, f|
        positions.each do |position|
          upstream[f, position] = feature_gradient.fetch(feature)
          feature += 1
        end
      end
      delta = upstream.hadamard(z.relu_grad)
      [delta.matmul(patches.transpose), Tensor.from_array(delta.to_a.map { |row| [row.sum] }, "float64")]
    end

    def update(filter_gradient, bias_gradient, step:)
      @filters = @filters.subtract(filter_gradient.scale(step))
      @biases = @biases.subtract(bias_gradient.scale(step))
    end
  end

  class ConvClassifier
    def initialize(side: 28, kernel: 5, filters: 8, pool: 2, classes: 10, seed: 42)
      @conv = ConvPool.new(side: side, kernel: kernel, filters: filters, pool: pool, seed: seed)
      @head = Network.new([@conv.output_size, classes], cost: :softmax, seed: seed)
    end

    def predict(images)
      @head.predict(images.map { |image| @conv.forward(image).first })
    end

    def train_batch(images, labels, eta:)
      features, caches = images.map { |image| @conv.forward(image) }.transpose
      upstream = @head.train_batch(@head.batch(features), @head.targets(labels), eta: eta)
      filters, biases = caches.zip(upstream.to_a.transpose).map do |cache, gradient|
        @conv.gradients(cache, gradient)
      end.transpose
      sum = ->(tensors) { tensors.reduce { |left, right| left.subtract(right.scale(-1.0)) } }
      @conv.update(sum.call(filters), sum.call(biases), step: eta / images.length)
    end
  end
end
