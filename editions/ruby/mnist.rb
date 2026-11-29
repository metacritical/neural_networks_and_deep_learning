require "zlib"

module Nielsen
  module MNIST
    module_function

    # Reads the standard gzip-compressed IDX files without Python pickle.
    def load(directory, prefix, count: nil)
      Zlib::GzipReader.open(File.join(directory, "#{prefix}-images-idx3-ubyte.gz")) do |images|
        Zlib::GzipReader.open(File.join(directory, "#{prefix}-labels-idx1-ubyte.gz")) do |labels|
          image_magic, image_count, rows, columns = exact(images, 16).unpack("N4")
          label_magic, label_count = exact(labels, 8).unpack("N2")
          unless image_magic == 2051 && label_magic == 2049 &&
                 image_count == label_count && rows == 28 && columns == 28
            raise ArgumentError, "invalid MNIST IDX headers"
          end

          Array.new(count ? [count, image_count].min : image_count) do
            pixels = exact(images, rows * columns).bytes.map { |value| value / 255.0 }
            [pixels, exact(labels, 1).getbyte(0)]
          end
        end
      end
    end

    def exact(stream, bytes)
      data = stream.read(bytes)
      raise EOFError, "truncated MNIST IDX data" unless data&.bytesize == bytes

      data
    end
  end
end
