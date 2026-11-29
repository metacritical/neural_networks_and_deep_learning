require "tensor"

def tower(x, y)
  input = Tensor.from_array([[x], [y]], "float64")
  weights = Tensor.from_array([[1, 0], [-1, 0], [0, 1], [0, -1]], "float64")
  thresholds = Tensor.from_array([[0.2], [-0.6], [0.3], [-0.8]], "float64")
  inside = weights.matmul(input).subtract(thresholds).to_a.flatten.count { |v| v >= 0 }
  inside == 4 ? 1.0 : 0.0
end

p tower(0.4, 0.5) # 1.0
p tower(0.8, 0.5) # 0.0
