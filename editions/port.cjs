// Locations are child indices in the archived draft, captured before typesetting.
exports.portChapters = function portChapters($, { edition, label, library, extension, listing, url }) {
  const nodes = Object.fromEntries($('section').map((_, section) =>
    [[section.attribs.id, $(section).children().toArray()]]).get());
  const file = name => '<code>' + name + extension + '</code>';
  const link = name => '<a href="#listing-' + name + '">' + file(name) + '</a>';
  const run = (name, args) => '<p><code class="example-command">' +
    (edition === 'ruby' ? 'bundle exec ruby ' : 'node ') + name + extension + (args ? ' ' + args : '') + '</code></p>';
  const paragraph = text => '<p>' + text + '</p>';
  const heading = (id, text) => '<h4 id="' + id + '">' + text + '</h4>';

  function replace(chapter, start, end, html) {
    const range = nodes[chapter].slice(start, end + 1);
    if (range.length !== end - start + 1 || range.some(node => !node.parent)) {
      throw new Error('Overlapping or missing source range in ' + chapter + ' at ' + start);
    }
    const before = $(range[0]);
    if (html) before.before(html);
    $(range).remove();
  }

  replace('about', 14, 14, paragraph('You’ll need some programming experience to follow the examples. This edition uses ' +
    label + ' and ' + library + ' for array operations. The network, training loop, and backpropagation are implemented in the listings.'));

  replace('chap1', 208, 303, paragraph('We’ll implement a digit classifier using stochastic gradient descent and MNIST. ' +
    'Install the dependencies using the <a href="' + url + '">setup instructions</a>, and put the original compressed IDX image and label files in a single directory. ' +
    'The standard split has 60,000 training images and 10,000 test images. The loader reserves up to 10,000 of the training images for validation.') +
    paragraph('The implementation in ' + link('network') + ' stores incoming weights in one row per output neuron. A batch puts one example in each column. ' +
    'Feedforward multiplies the weight matrix by the activations, adds the bias to each column, and applies the sigmoid. In each epoch, SGD shuffles the examples and groups them into mini-batches. It scales the summed gradients by the learning rate divided by the batch size before updating the parameters.') +
    heading('digit-recognition', 'Digit recognition with ' + library) +
    paragraph('This program trains a 784–30–10 network with quadratic cost and unscaled initial weights. It reports validation accuracy at the end of each epoch.') +
    listing('lesson-1') + run('lesson-1', '/path/to/mnist 30 30 3.0') +
    paragraph('The arguments after the dataset path set the number of epochs, hidden width, and learning rate. Nielsen’s original 30-neuron run reached about 95 percent. ' +
    'A 100-neuron run did better. Repeat the experiment with width 100, then change only the learning rate to 0.001 or 100. Compare the validation curves. Different initial values and splits can give different results.') +
    heading('digit-recognition-exercises', 'Exercises') +
    '<ul><li>Write the formula for one output component of the matrix product plus bias.</li>' +
    '<li>Set the hidden width to 0 to train a network with just an input and output layer. How does its validation accuracy compare?</li></ul>' +
    paragraph('The ' + link('mnist') + ' listing reads the IDX headers and converts the pixels to values between zero and one. ' +
    'Use ' + link('train') + ' to evaluate on the separate test set after tuning.'));

  replace('chap1', 311, 312, paragraph('Nielsen also compared the network with a support vector machine. The default classifier in his comparison correctly classified 9,435 of the 10,000 test images. This gives us a stronger baseline than image darkness.'));

  replace('chap2', 50, 50, paragraph('After developing the equations, we’ll connect them to the ' + label +
    ' implementation and build an intuitive picture of what backpropagation does.'));
  replace('chap2', 53, 53, paragraph('The matrix form lets ' + library + ' compute a layer’s weighted inputs for an entire batch in a single matrix product.'));
  replace('chap2', 107, 123, paragraph('In ' + link('network') + ', the forward pass stores each layer’s activations and weighted inputs. ' +
    'For the quadratic cost, the output error multiplies the difference between the prediction and target by the sigmoid derivative. ' +
    'Working backward, the transposed weights propagate the error, and the activation derivative scales it element by element. ' +
    'Each example is a column. Summing the error across columns gives the bias gradients, and multiplying by the transpose of the previous activations gives the weight gradients.') +
    heading('inspect-gradients', 'Inspecting the backpropagation gradients') +
    listing('lesson-2') + run('lesson-2', '') +
    '<ul><li>Compute the gradients for a two-example batch. Check that each batched gradient equals the sum of the two individual gradients.</li>' +
    '<li>Change one weight by a small positive and negative amount. Compare the resulting finite difference with the backpropagated gradient.</li></ul>');

  replace('chap3', 70, 80, paragraph('For a controlled comparison, run the Chapter 1 quadratic-cost experiment and then run ' + file('lesson-3') +
    ' with the same hidden width, learning rate, initial weight scale, and training size. The cross-entropy error at the output simplifies to the prediction minus the target. ' +
    'The companion program below accepts a weight-decay coefficient. Set it to zero when comparing only the two costs.') +
    run('lesson-3', '/path/to/mnist 30 30 3.0 0 50000 unscaled'));
  replace('chap3', 130, 134, paragraph('To see overfitting, train on only 1,000 examples with weight decay turned off. ' +
    'The graphs below are from Nielsen’s original experiment and show the divergence between the training and held-out curves.') +
    run('lesson-3', '/path/to/mnist 400 30 0.5 0 1000 unscaled'));
  replace('chap3', 157, 157, paragraph('The trainer separates training, validation, and test samples. Use the validation set to select hyperparameters.'));
  replace('chap3', 202, 204, paragraph('Repeat the small-data run with weight decay enabled. Compare the historical graph below with the unregularized case.') +
    run('lesson-3', '/path/to/mnist 400 30 0.5 0.1 1000 unscaled'));
  replace('chap3', 214, 216, paragraph('Now try the full training split with weight decay and unscaled weights. Nielsen’s historical accuracy curve is shown below.') +
    run('lesson-3', '/path/to/mnist 30 30 0.5 5 50000 unscaled'));
  replace('chap3', 223, 227, paragraph('Repeat with 100 hidden neurons to compare model capacity under the same regularization. Nielsen reported 97.92 percent in his original run.') +
    run('lesson-3', '/path/to/mnist 30 100 0.5 5 50000 unscaled'));
  replace('chap3', 350, 355, paragraph('Use the same architecture, learning rate, and training split to compare scaled and unscaled weights. ' +
    'The historical curves below illustrate how scaling the weights can make early training faster.') +
    run('lesson-3', '/path/to/mnist 30 30 0.1 5 50000 unscaled') +
    run('lesson-3', '/path/to/mnist 30 30 0.1 5 50000 scaled'));
  replace('chap3', 372, 420, paragraph('The same ' + link('network') + ' implementation handles both the quadratic and cross-entropy experiments. ' +
    'Weight initialization scales each weight by the inverse square root of the layer’s input count when scaling is enabled. ' +
    'The cross-entropy case omits the output sigmoid derivative from the error because it cancels when differentiating the loss. ' +
    'Regularization shrinks the weights before each gradient step. The bias update remains unregularized.') +
    heading('cross-entropy-and-weight-decay', 'Cross entropy and weight decay') + listing('lesson-3') +
    run('lesson-3', '/path/to/mnist 30 30 0.5 5 50000 scaled') +
    paragraph('After the dataset path, the arguments are epochs, hidden width, learning rate, weight decay, training example limit, and initial weight scale. The validation split is taken before applying the training limit.') +
    '<ul><li>Replace weight decay with an L1 penalty and compare held-out accuracy.</li></ul>');
  replace('chap3', 423, 428, paragraph('Begin with a deliberately poor set of hyperparameters. On a small training subset, an excessive learning rate or regularization coefficient may leave accuracy near chance. The single-layer configuration is quick to rerun while adjusting one parameter at a time.'));
  replace('chap3', 433, 450, paragraph('For fast feedback, use a small training subset and no hidden layer. Compare these runs, which change the regularization coefficient and learning rate in turn.') +
    run('lesson-3', '/path/to/mnist 30 0 10 1000 1000') +
    run('lesson-3', '/path/to/mnist 30 0 10 20 1000') +
    run('lesson-3', '/path/to/mnist 30 0 100 20 1000') +
    run('lesson-3', '/path/to/mnist 30 0 1 20 1000') +
    paragraph('Use the validation results to choose the next change. Once a simple model learns reliably, increase the training set or add a hidden layer.'));
  replace('chap3', 495, 495, paragraph('The port computes a whole mini-batch with matrix operations. Experiment with batch sizes above and below 10 and compare time per epoch and validation accuracy.'));

  replace('chap4', 79, 79, paragraph('A step contributes one when its input reaches the threshold and zero otherwise. The difference of two steps is a bump.'));
  replace('chap4', 159, 159, paragraph('Compare a single input to the threshold.'));
  replace('chap4', 163, 163, paragraph('Apply the same threshold operation to the combined output from the hidden neurons.'));
  replace('chap4', 240, 240, $(nodes.chap4[240]).toString() +
    heading('tower-in-code', 'Building a tower from four step functions') +
    paragraph('Two steps in each coordinate delimit an interval. The output fires only if all four comparisons succeed.') +
    listing('lesson-4') + run('lesson-4', ''));

  replace('chap5', 32, 67, paragraph('Let’s compare networks with one through four hidden layers of 30 neurons apiece. Keep the data, number of epochs, learning rate, and weight decay fixed, then compare their validation accuracy.') +
    listing('depth-study') + run('depth-study', '/path/to/mnist 30 50000') +
    paragraph('In Nielsen’s original runs, one hidden layer reached 96.48 percent, and two reached 96.90 percent. Three and four layers gave 96.57 and 96.53 percent. ' +
    'The important observation is that adding capacity did not reliably improve training. The results of this program depend on the data split and initialization.') +
    heading('measure-gradients', 'Measuring gradients as depth grows') +
    paragraph('Measure the Euclidean norm of the weight gradient at each layer for the same input. Change the seed to see how much the norms vary.') +
    listing('lesson-5') + run('lesson-5', ''));

  const architecture = '<figure><img src="images/simple_conv.png" alt="Convolutional network architecture">' +
    '<figcaption>A convolutional network with a fully connected hidden layer, from Nielsen’s original experiments.</figcaption></figure>';
  const errors = '<figure><img src="images/ensemble_errors.png" alt="MNIST digits misclassified by the original ensemble">' +
    '<figcaption>Errors from Nielsen’s original ensemble. The labels show the dataset class and the ensemble prediction.</figcaption></figure>';
  replace('chap6', 90, 182, paragraph('Start with a dense baseline, then train a convolutional classifier on the same split. The listing uses a 5 by 5 filter, ReLU, and 2 by 2 max pooling. ' +
    'The pooled features feed a softmax classifier. This is a small network you can use to inspect how gradients move through the layers. Nielsen used deeper architectures in his original experiments.') +
    run('train', '/path/to/mnist dense 3') + run('train', '/path/to/mnist conv 3') +
    heading('train-convolution', 'Training a convolutional classifier') +
    listing('lesson-6') + run('lesson-6', '/path/to/mnist') +
    paragraph('A convolution learns local spatial structure. Pooling reduces the spatial size of each feature map. In a second convolutional layer, each filter has a component for every input feature map, and it sums those contributions at each position.') +
    architecture +
    '<h4>ReLU, data augmentation, and dropout</h4>' +
    paragraph('ReLU keeps the derivative equal to one for positive inputs. Data augmentation adds plausible variants of each image. ' +
    'Try shifting training images by a pixel along either axis and leaving the validation and test images unchanged. ' +
    'Dropout randomly suppresses selected activations during training. Nielsen’s experiments applied it to the fully connected layers and used larger hidden layers. ' +
    'These changes interact, so compare runs that change one feature at a time.') +
    '<h4 id="final_conv">Nielsen’s final architecture</h4>' +
    paragraph('Nielsen used two convolution and pooling stages with 20 and 40 feature maps. Both used 5 by 5 filters, ReLU, and 2 by 2 pooling. Two fully connected layers of 1,000 units and a 10-class softmax followed. He trained on the expanded dataset for 40 epochs with a learning rate of 0.03.') +
    '<h4>Ensembles</h4>' +
    paragraph('Multiple models trained with different initial weights can make complementary mistakes. An ensemble combines their predictions by voting or by averaging class probabilities. ' +
    'Nielsen reported that his best single network reached 99.60 percent and his ensemble reduced the number of errors further. These figures come from his original architecture and training procedure.') +
    errors +
    paragraph('The original examples illustrate how convolutional structure, regularization, and more data can work together. Deep networks can still be hard to train. ' +
    'Inspect the validation curve as you vary depth, and keep a simpler reference network for comparison.'));
  replace('chap6', 184, 222, paragraph('The implementation in ' + link('convolution') +
    ' reshapes the image into a matrix with one patch per column. Multiplying it by the filter matrix evaluates every filter at every location. ' +
    'ReLU and max pooling produce the features for the softmax head. In the backward pass, the pooling gradient returns to the position that won each window. ' +
    'The ReLU derivative gates that gradient before a matrix product computes the filter gradients.') +
    paragraph('Read ' + link('train') + ' for the epoch and mini-batch loops. The convolutional path uses the gradient from the softmax head to update each filter. ' +
    'Try changing the filter count or pooling size, checking the shape of the flattened feature vector, and comparing validation accuracy.') +
    '<ul><li>Implement early stopping in the trainer. Compare runs with different patience values.</li>' +
    '<li>Add a second convolutional layer that accepts multiple feature maps and check its gradients on a small numeric example.</li></ul>');

  replace('faq', 2, 3, paragraph('This edition is available as a PDF, an EPUB, and an offline preview. The original online book includes interactive diagrams. The language editions include figures, animations, and runnable code files.'));
  replace('chap6', 269, 269, paragraph('These are small demonstrations. Predicting the result of a simple addition program is much easier than implementing an interpreter for a general-purpose language. The research is interesting because it connects learning to tasks where conventional algorithms typically excel.'));
  $('a').each((_, element) => {
    const anchor = $(element);
    const target = anchor.attr('href') || '';
    if (target.includes('github.com/mnielsen/') && /\.py(?:$|#)/.test(target)) {
      anchor.text('Nielsen’s original experiment source');
    }
  });
  $('section').find('tt').each((_, element) => {
    const code = $(element);
    if (/^(?:network2|network3|network)\.py$/.test(code.text())) code.text('network' + extension);
  });

  // The archived source is fixed. If a new original block appears, require
  // an explicit porting decision rather than silently shipping mixed listings.
  $('pre').each((_, element) => {
    if (!$(element).closest('[data-listing]').length) throw new Error('Unported code block: ' + $(element).text().slice(0, 100));
  });
};
