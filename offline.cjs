// Preserve diagrams drawn by the chapter scripts in readers without JavaScript.
exports.prepare = function ($) {
  const fs = require('node:fs');
  for (const chapter of [1, 3, 4, 5]) {
    const section = $('#chap' + chapter);
    const directory = 'images/chapter' + chapter;
    for (const filename of fs.readdirSync('source/' + directory)) {
      const id = filename.replace(/\.png$/, '');
      const target = section.find('[id="' + id + '"]');
      if (!target.length) continue;
      if (target.next().is('div[style*="230px"]')) target.next().remove();
      target.replaceWith($('<img>').attr({
        id, src: directory + '/' + filename,
        alt: id === 'many_towers' || id === 'many_towers_2'
          ? 'Surface formed by adding towers of different heights at different positions'
          : id.replaceAll('_', ' '),
        style: 'max-width:100%;height:auto'
      }));
    }
  }
  // The web pages use repeated breaks for scrolling past the chapter footer.
  $('br').each((_, br) => {
    if ($(br).next().is('br') && $(br).prev().is('br')) $(br).replaceWith(' ');
  });
  $('ul > p, ol > p').filter((_, el) => !$(el).text().trim() && !$(el).children().length).remove();
  $('a[name]').each((_, el) => {
    const anchor = $(el);
    const name = anchor.attr('name').replace(/\s+/g, '');
    anchor.attr('name', name);
    if (!anchor.parent().is('[id]') || anchor.parent().attr('id') !== name) anchor.attr('id', name);
  });
  // These anchors occur in multiple web pages, which now share one document.
  const repeated = new Set(['weight_initialization', 'sigmoid_graph']);
  for (const name of repeated) {
    $('[id="' + name + '"]').each((_, el) => {
      const scoped = $(el).closest('section').attr('id') + '-' + name;
      $(el).attr('id', scoped);
      if ($(el).attr('name')) $(el).attr('name', scoped);
    });
  }
  const targets = new Set($('[id]').map((_, el) => el.attribs.id).get());
  $('a[href]').each((_, el) => {
    const link = $(el);
    const href = link.attr('href');
    const match = href.match(/^(?:(chap[1-6]|about|index|faq|exercises_and_problems)\.html)?(?:#(.+))?$/s);
    if (match && href) {
      const page = match[1] || link.closest('section').attr('id');
      const fragment = (match[2] || '').replace(/\s+/g, '');
      const target = repeated.has(fragment) ? page + '-' + fragment : fragment || page;
      if (targets.has(target)) link.attr('href', '#' + target);
      else if (page) link.attr('href', 'https://nielsendeeplearningbook.org/book-updated/' + page + '.html#' + fragment);
    } else if (/^[\w-]+\.html/.test(href)) link.attr('href', 'https://nielsendeeplearningbook.org/book-updated/' + href);
  });
  $('a[href^="js/"], a[href^="assets/"]').each((_, node) => {
    const link = $(node);
    link.attr('href', 'https://nielsendeeplearningbook.org/book-updated/' + link.attr('href'));
  });
  $('a').each((_, node) => {
    for (const key of ['href', 'id', 'name']) {
      const value = $(node).attr(key);
      if (value && value.includes('the_hadamard_product_$')) {
        $(node).attr(key, (key === 'href' ? '#' : '') + 'the_hadamard_product');
      }
    }
  });
  $('section').each((_, section) => {
    const notes = $('<ol></ol>');
    const chapter = $(section).attr('id');
    $(section).find('.marginnote').each((_, node) => {
      const previous = node.prev;
      if (previous?.type !== 'text' || !previous.data.endsWith('*')) return;
      previous.data = previous.data.slice(0, -1);
      const first = $(node).contents().first()[0];
      if (first?.type === 'text') first.data = first.data.replace(/^\s*\*/, '');
      const number = notes.children().length + 1;
      const id = chapter + '-note-' + number;
      notes.append($('<li>').attr('id', id).append($(node).contents(), ' ',
        $('<a>').attr('href', '#' + id + '-ref').text('↩')));
      $(node).replaceWith($('<sup>').append($('<a>').attr({id: id + '-ref', href: '#' + id}).text(number)));
    });
    if (notes.children().length) $(section).append($('<h4>').text('Notes'), notes);
  });
  // Match the displayed initial state captured in design_function.png.
  $('#chap4 #h, #chap4 #w1').text('-1.3');
  $('#chap4 #w2').text('1.3');
  const exercise = $('#chap4 a[name="problem_863961"]').closest('h4').next('ul').children('li').first();
  if (exercise.length) {
    const parts = exercise.html().match(/^([\s\S]*?showing that:)\s*\(a\) ([\s\S]*?);\s*\(b\) ([\s\S]*?);\s*\(c\)\s+([\s\S]*?function\.)([\s\S]*)$/);
    if (parts) {
      const steps = $('<ol type="a">');
      for (const part of parts.slice(2, 5)) steps.append($('<li>').html(part));
      exercise.html(parts[1]).append(steps, parts[5]);
    }
  }
  const softmax = [2.5, -1, 3.2, 0.5];
  const sum = softmax.reduce((total, x) => total + Math.exp(x), 0);
  softmax.forEach((x, i) => {
    $('#amount' + (i + 1)).replaceWith(String(x));
    $('#activation' + (i + 1)).replaceWith((Math.exp(x) / sum).toFixed(3));
  });
};
