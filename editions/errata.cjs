// Formula corrections from Andriy Burkov’s November 2026 edition.
const rules = {
  "chap3": [
    [
      "$\\sum_j p_j \\ln q_j$",
      "$-\\sum_j p_j \\ln q_j$"
    ]
  ],
  "chap4": [
    [
      "$f(x) = 0.2+0.4 x^2+0.3 \\sin(15 x) + 0.05 \\cos(50 x)$",
      "$f(x) = 0.2+0.4 x^2+0.3x \\sin(15 x) + 0.05 \\cos(50 x)$"
    ]
  ],
  "chap5": [
    [
      "$|\\sigma'(z)| < 1/4$",
      "$|\\sigma'(z)| \\leq 1/4$"
    ],
    [
      "$(w^j)^T \\Sigma'(z^l)$",
      "$(w^j)^T \\Sigma'(z^j)$"
    ],
    [
      "$w_2 \\sigma(w_1 x+b) \\approx x$",
      "$w_2 \\sigma(w_1 x+b)+c \\approx x$"
    ],
    [
      "Excepting the very last term",
      "Excepting the first and last factors"
    ],
    [
      "a bias $b$, and a weight $w_2$ on the output. Show that by choosing the weights and bias appropriately",
      "a bias $b$, and a weight $w_2$ and bias $c$ on the output. Show that by choosing the weights and biases appropriately"
    ],
    [
      "(up to rescaling by a weight factor)",
      "(up to an affine transformation)"
    ]
  ]
};
exports.applyErrata = function applyErrata($) {
  for (const [chapter, replacements] of Object.entries(rules)) {
    const text = $('#' + chapter).find('*').contents().filter((_, node) =>
      node.type === 'text' && !$(node).parents('pre,code').length);
    for (const [before, after] of replacements) {
      const expression = new RegExp(before.split(/\s+/).map(token =>
        token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), 'g');
      let changed = false;
      text.each((_, node) => {
        const updated = node.data.replace(expression, () => after);
        changed ||= updated !== node.data;
        node.data = updated;
      });
      if (!changed) throw new Error('Erratum formula missing: ' + before);
    }
  }
  const credit = $('<p>').text('The mathematical errata in this adaptation also draw on ')
    .append($('<a>').attr('href', 'https://nielsendeeplearningbook.org/book-updated/')
      .text('Andriy Burkov’s independent 2026 update'), '.');
  $('.license').append(credit);
};
