const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const { portChapters } = require('./port.cjs');

function formatListing($, edition, file) {
  const path = 'editions/' + edition + '/' + file;
  const source = fs.readFileSync(path, 'utf8').trimEnd();
  const fence = '`'.repeat(3);
  const html = execFileSync('pandoc', ['-f', 'markdown', '-t', 'html'], {
    input: fence + edition + '\n' + source + '\n' + fence + '\n',
    encoding: 'utf8'
  });
  const fragment = $(html.replaceAll(/\bcb1\b/g, edition + '-' + file.replace('.', '-')));
  if (fragment.find('pre code').text() !== source) {
    throw new Error('Code highlighting changed the listing: ' + path);
  }
  fragment.attr('data-listing', path);
  return fragment;
}

exports.addChapters = function addChapters($, edition, editionName) {
  const ruby = edition === 'ruby';
  const library = ruby ? 'TensorGem' : 'TensorFlow.js';
  const extension = ruby ? '.rb' : '.mjs';
  const url = 'https://github.com/metacritical/neural_networks_and_deep_learning/tree/main/editions/' + edition;
  const intro = $('<aside class="edition-note">')
    .append($('<h2>').text('About the ' + editionName + ' edition'))
    .append($('<p>').text('Each chapter includes a runnable ' + editionName +
      ' example using ' + library + '. The runnable code appears alongside the chapter that explains it.'))
    .append($('<p>').append($('<a>').attr('href', url).text('Download the examples and setup instructions')));
  if (ruby) {
    intro.append($('<p>').text('Examples run on the CPU by default. TensorGem also offers an opt-in Apple Neural Engine backend for float32 matrix products on supported Apple Silicon Macs.'));
  } else {
    intro.append($('<p>').text('Run the examples with Node.js. The network and convolution modules use the TensorFlow.js operations API and implement the gradients explicitly.'));
  }
  $('#index h1').after(intro);

  portChapters($, {
    edition, label: editionName, library, extension, url,
    listing: name => formatListing($, edition, name + extension).toString()
  });

  const listings = $('<section id="language-listings">')
    .append($('<h1>').text(editionName + ' reference implementations'))
    .append($('<p>').text('Save each listing under its heading. Run the examples alongside these files after installing the dependency listed in the source repository.'));
  for (const module of ['network', 'convolution', 'mnist', 'train']) {
    const file = module + extension;
    listings.append($('<h3>').append($('<a>').attr('id', 'listing-' + module)).append(file));
    listings.append(formatListing($, edition, file));
  }
  $('#faq').after(listings);
};
