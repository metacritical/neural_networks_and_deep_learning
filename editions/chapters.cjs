const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const lessons = require('./lessons.json');

function addListing($, parent, edition, file) {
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
  parent.append(fragment);
}

exports.addChapters = function addChapters($, edition, editionName) {
  const ruby = edition === 'ruby';
  const library = ruby ? 'TensorGem' : 'TensorFlow.js';
  const extension = ruby ? '.rb' : '.mjs';
  const url = 'https://github.com/metacritical/neural_networks_and_deep_learning/tree/main/editions/' + edition;
  const intro = $('<aside class="edition-note">')
    .append($('<h2>').text('About the ' + editionName + ' edition'))
    .append($('<p>').text('Each chapter includes a runnable ' + editionName +
      ' example using ' + library + '. Nielsen’s original Python excerpts remain for reference.'))
    .append($('<p>').append($('<a>').attr('href', url).text('Download the examples and setup instructions')));
  if (ruby) {
    intro.append($('<p>').text('Examples run on the CPU by default. TensorGem also offers an opt-in Apple Neural Engine backend for float32 matrix products on supported Apple Silicon Macs.'));
  } else {
    intro.append($('<p>').text('Run the examples with Node.js. The network and convolution modules use the TensorFlow.js operations API and implement the gradients explicitly.'));
  }
  $('#index h1').after(intro);

  lessons.forEach(([title, description], index) => {
    const chapter = $('<div class="language-lesson">');
    chapter.append(
      $('<h3>').text(title.replaceAll('TensorGem', library)),
      $('<p>').text(description.replaceAll('TensorGem', library).replaceAll('compact Ruby', 'compact ' + editionName))
    );
    addListing($, chapter, edition, 'lesson-' + (index + 1) + extension);
    $('#chap' + (index + 1)).append(chapter);
  });

  const listings = $('<section id="language-listings">')
    .append($('<h1>').text(editionName + ' reference implementations'))
    .append($('<p>').text('Save each listing under its heading. Run the examples alongside these files after installing the dependency listed in the source repository.'));
  for (const module of ['network', 'convolution', 'mnist', 'train']) {
    const file = module + extension;
    listings.append($('<h3>').text(file));
    addListing($, listings, edition, file);
  }
  $('#faq').after(listings);
};
