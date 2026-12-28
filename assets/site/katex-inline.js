/* Render $...$ and $$...$$ in the text of a page with KaTeX (assets/vendor/katex-*). Load after katex.min.js with defer. */
(function () {
  var formula = /\$\$([^$]+)\$\$|\$([^$]+)\$/g;
  var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, function (node) {
    if (node.parentElement.closest('script,style,textarea,pre,code,option,.katex')) return NodeFilter.FILTER_REJECT;
    return node.data.indexOf('$') < 0 ? NodeFilter.FILTER_SKIP : NodeFilter.FILTER_ACCEPT;
  });
  var nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(function (node) {
    var text = node.data, out = document.createDocumentFragment(), last = 0;
    text.replace(formula, function (match, display, inline, at) {
      out.append(text.slice(last, at));
      var span = document.createElement('span');
      katex.render(display || inline, span, { displayMode: !!display, throwOnError: false });
      out.append(span);
      last = at + match.length;
      return match;
    });
    if (last) { out.append(text.slice(last)); node.replaceWith(out); }
  });
})();
