// Import a local copy of the 2026 pages into the shared build format.
const cheerio = require('cheerio');
const fs = require('node:fs');
const path = require('node:path');

const snapshot = process.argv[2];
const updated = 'https://nielsendeeplearningbook.org/book-updated/';
const $ = cheerio.load(fs.readFileSync('source/book.html', 'utf8'));
const images = new Set();
$('section').each((_, section) => {
  const content = $(section);
  const title = content.find('h1').first().clone();
  const page = section.attribs.id + '.html';
  const raw = fs.readFileSync(path.join(snapshot, page), 'utf8').replace(/\r/g, '\n');
  const marker = raw.indexOf('By <a href="http://michaelnielsen.org">Michael Nielsen</a>');
  const start = raw.indexOf('</div>', marker) + '</div>'.length;
  const end = raw.indexOf('<div class="footer">', start);
  if (marker < 0 || start < marker || end <= start) {
    throw new Error('Unexpected archive structure: ' + page);
  }
  content.html(raw.slice(start, end));
  content.prepend(title);
  content.find('script,link,form').remove();
  content.find('video').each((_, video) => {
    const clip = $(video).find('source[src$=".mp4"]').attr('src');
    if (!clip || !fs.existsSync(path.join('source', clip.replace(/\.mp4$/, '.gif')))) {
      throw new Error('Missing animation: ' + clip);
    }
    $(video).replaceWith($('<figure>').append(
      $('<img>').attr({src: clip.replace(/\.mp4$/, '.gif'), alt: 'Animation from the original chapter'}),
      $('<figcaption>').text('Animation: ' + path.basename(clip, '.mp4').replaceAll('_', ' '))
    ));
  });
  content.find('a[href]').each((_, element) => {
    const link = $(element);
    const href = link.attr('href');
    if (/^(code|assets)\//.test(href)) link.attr('href', new URL(href, updated).href);
  });
  content.find('img[src]').each((_, element) => {
    const src = element.attribs.src;
    if (/^(images|assets)\//.test(src) && src !== 'images/play.png') images.add(src);
  });
});

if (process.env.LIST_IMAGES === '1') {
  console.log([...images].sort().join('\n'));
} else {
  for (const src of images) {
    const verified = path.join(snapshot, src);
    if (!fs.existsSync(verified)) throw new Error('Missing source image: ' + src);
    const archived = path.join('source', src);
    const bytes = fs.readFileSync(verified);
    if (fs.existsSync(archived) && bytes.equals(fs.readFileSync(archived))) continue;
    const fresh = path.join('python3-assets', src);
    fs.mkdirSync(path.dirname(path.join('source', fresh)), { recursive: true });
    fs.writeFileSync(path.join('source', fresh), bytes);
    $('img').filter((_, el) => el.attribs.src === src).attr('src', fresh);
  }
  const credit = $('<p>').text('Original by Michael A. Nielsen, Determination Press, 2015. Independent Python 3 and PyTorch update by Andriy Burkov, November 29, 2026. PDF and EPUB layout by Pankaj Doharey. ');
  credit.append($('<a>').attr('href', updated).text('Updated online edition'), ' · ',
    $('<a>').attr('href', 'https://creativecommons.org/licenses/by-nc/3.0/').text('CC BY-NC 3.0'));
  $('.license p').replaceWith(credit);
  fs.writeFileSync('source/python3-book.html', $.html().replace(/[ \t]+$/gm, ''));
}
