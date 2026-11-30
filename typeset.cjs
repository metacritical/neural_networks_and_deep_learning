const fs=require('fs'),crypto=require('crypto'), cheerio=require('cheerio');
const {mathjax}=require('mathjax-full/js/mathjax.js'),{TeX}=require('mathjax-full/js/input/tex.js'),{SVG}=require('mathjax-full/js/output/svg.js'),{liteAdaptor}=require('mathjax-full/js/adaptors/liteAdaptor.js'),{RegisterHTMLHandler}=require('mathjax-full/js/handlers/html.js'),{AllPackages}=require('mathjax-full/js/input/tex/AllPackages.js');
const a=liteAdaptor();RegisterHTMLHandler(a);
const doc=mathjax.document('',{InputJax:new TeX({packages:AllPackages,tags:'ams'}),OutputJax:new SVG({fontCache:'local'})});
const edition=process.env.BOOK_EDITION || 'original';
const draft=edition==='python3'?'source/python3-book.html':'source/book.html';
const $=cheerio.load(fs.readFileSync(draft,'utf8'));fs.mkdirSync('source/formulas',{recursive:true});
let count=0;const cache=new Map();
function render(tex,display){if(tex.trim()==='\\mbox{}')return '';const key=tex+display;if(cache.has(key))return cache.get(key);
let svg=a.innerHTML(doc.convert(display?tex.replaceAll("eqnarray","aligned").replace(/\\tag\{([^}]+)\}/g,"\\quad ($1)").replaceAll("\\nonumber",""):tex,{display,containerWidth:60}));if(svg.includes('data-mml-node="merror"'))console.error('ERROR',tex.slice(0,200));
const name='formulas/'+crypto.createHash('sha256').update(key).digest('hex').slice(0,16)+'.svg';
let w=svg.match(/width="([.\d]+)ex"/),h=svg.match(/height="([.\d]+)ex"/);fs.writeFileSync('source/'+name,svg);let img=$('<img>').attr({src:name,alt:tex,class:display?'equation':'symbol',style:'width:'+(w?w[1]:12)+'ex;height:auto;max-width:100%;vertical-align:'+(svg.match(/vertical-align: ([-.\d]+ex)/)?.[1]||'middle')}).toString();cache.set(key,img);return img}
const editionName={ruby:'Ruby',javascript:'JavaScript',python3:'Python 3'}[edition];
if (edition==='python3') $('.cover img').attr('src','../media/cover-python3.png');
if (edition==='ruby' || edition==='javascript') {
  $('.cover img').attr('src','../media/cover-'+edition+'.png');
  require('./editions/chapters.cjs').addChapters($,edition,editionName);
}
if (edition==='ruby' || edition==='javascript') {
  require('./editions/errata.cjs').applyErrata($);
}
require('./offline.cjs').prepare($);
$('body *').contents().filter((i,n)=>n.type==='text').each((i,n)=>{if($(n).parents('pre,code,style,script').length)return;let t=n.data,rx=/\\begin\{eqnarray\}[\s\S]*?\\end\{eqnarray\}|\$([^$]+?)\$/g,m,last=0,out='';function esc(s){return s.replaceAll('&','&amp;').replaceAll('<','&lt;')}while(m=rx.exec(t)){out+=esc(t.slice(last,m.index))+render(m[1]||m[0],!m[1]);last=rx.lastIndex;count++}if(last)$(n).replaceWith(out+esc(t.slice(last)))});
let toc=[],idx=[],refs=new Map();
$('section').each((i,n)=>{const sec=$(n),id=sec.attr('id'),h=sec.find('h1').first();if(/^chap\d$/.test(id))h.prepend('Chapter '+id.slice(4)+' · ');toc.push([id,h.text()]);sec.find('h3').each((j,e)=>{const el=$(e),anchor=id+'-section-'+j;el.attr('id',anchor);if(/^chap/.test(id))idx.push([anchor,el.text()])});sec.find('a[href^="http"]').each((j,e)=>{let label=$(e).text().trim(),url=$(e).attr('href');if(label.length>16 && /arxiv|papers\.nips|proceedings|doi\.org|jmlr|ieee|acm\.org|\.pdf/i.test(url))refs.set(url,label)})});
function list(entries){return entries.map(([id,t])=>$('<a>').attr('href','#'+id).text(t).toString()).join('')}
$('.license').before('<article class="title"><p>MICHAEL NIELSEN</p><h1>Neural Networks<br>and Deep Learning</h1>'+(
  edition==='python3' ? '<p>Python 3 and PyTorch Edition</p><p>Original by Michael Nielsen<br>Updated by Andriy Burkov<br>Layout by Pankaj Doharey</p>' :
  editionName ? '<p>'+editionName+' Edition</p><p>Original by Michael Nielsen<br>Translation by Pankaj Doharey</p>' : '<p>October 2018</p>'
)+'</article>');
$('.license').after('<article class="directory"><h1>Contents</h1>'+list([...toc,['references','Bibliography'],['index-topics','Topic index']])+'</article>');
$('body').append('<section id="references"><h1>Bibliography</h1><p>Selected works linked in the text.</p></section>');for(const [url,t] of refs)$('#references').append($('<p>').append($('<a>').attr('href',url).text(t)));
$('body').append('<section id="index-topics" class="directory"><h1>Topic index</h1>'+list(idx.sort((a,b)=>a[1].localeCompare(b[1])))+'</section>');
$('head').append('<style>@page{size:7.5in 10in;margin:.78in .8in .8in;@bottom-center{content:counter(page);font:9pt Georgia;color:#475569}}@page:first{margin:0;@bottom-center{content:none}}body{margin:0;font:11.5pt/1.5 Georgia,serif;color:#202631}.cover{height:10in;overflow:hidden}.cover img{width:100%;height:100%;object-fit:fill}.title,.directory,.license,section{break-before:page}.title{padding-top:1.5in}.title h1{font:36pt Georgia;break-before:auto}.directory a{display:block;text-decoration:none;padding:4pt 0}.directory a::after{content:leader(dotted) target-counter(attr(href),page)}h1,h3,h4{color:#173956}h3 a{color:inherit;text-decoration:none}.equation{display:block;margin:1em auto}pre{font:8.5pt/1.3 monospace;background:#f4f5f5;padding:8pt}a{color:#22556b}</style>');
$('head').append('<style>'+fs.readFileSync('code.css','utf8')+'</style>');
// The archived player controls cannot play in a static or reflowable edition.
$('.videoOverlay').remove();
$('figure img[src^="movies/"]').each((_, element)=>{
  const image=$(element);
  const gif=image.attr('src');
  image.attr('src',gif.replace(/\.gif$/,'.png'));
  const caption=image.next('figcaption');
  const online='https://raw.githubusercontent.com/metacritical/neural_networks_and_deep_learning/main/source/'+gif;
  caption.append($('<span class="animation-links">').append(' · ', $('<a>').attr('href',online).text('Play in browser'), ' · ', $('<a rel="attachment">').attr('href',gif).text('Open embedded GIF')));
});
const prefix=editionName?edition+'-':'';
fs.writeFileSync('source/'+prefix+'print.html',$.html());
$('.cover').remove();
$('.title > p').first().remove(); // The byline follows the title in the reading edition.
$('.directory > a').each((_, el) => $(el).wrap('<p></p>'));
$('figure img[src^="movies/"]').each((_, element)=>{
  const image=$(element);
  image.attr('src',image.attr('src').replace(/\.png$/,'.gif'));
  const caption=image.next('figcaption');
  caption.find('.animation-links').remove();
});
// Pandoc reads code blocks as plain text and applies its own Python lexer.
$('pre').each((i, element)=>{
  const block=$(element);
  if (!block.find('span[class]').length) return;
  const code=block.text();
  const language=['ruby','javascript'].find(name=>block.hasClass(name)) || 'python';
  block.removeClass('sourceCode').addClass(language).empty().append($('<code>').text(code));
});
fs.writeFileSync('source/'+prefix+'reader.html',$.html());
console.log(count,cache.size,refs.size)
