/* Official brand names: English Neipclova; Korean 네잎클로버. */
(() => {
  'use strict';
  const EN = 'Neipclova';
  const KO = '네잎클로버';
  const english = /\bneipclova\b/gi;
  const misspellings = /네\s*(?:이\s*프?|입|잎)\s*클\s*로\s*(?:바|버)/g;
  const protectedSelector = '[data-neipclova-name]';
  const excluded = 'script,style,textarea,input,select,option,code,pre,svg,[contenteditable]:not([contenteditable="false"])';
  let scheduled = false;

  function isKorean() {
    const html = document.documentElement;
    return /^ko(?:-|$)/i.test(html.lang) ||
      (html.matches('.translated-ltr,.translated-rtl') &&
       /^ko(?:-|$)/i.test(html.getAttribute('xml:lang') || html.lang));
  }

  function scan() {
    scheduled = false;
    if (!document.body) return;
    const korean = isKorean();
    // The home page used Korean-only replacements before this shared fix.
    document.querySelectorAll('.brand-name,.h-home,.f-name').forEach(el => {
      if (el.textContent.trim() === KO && !el.querySelector(protectedSelector)) {
        el.removeAttribute('lang');
        el.textContent = EN;
      }
    });
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const parent = node.parentElement;
      if (!parent || parent.closest(excluded) || parent.closest(protectedSelector)) continue;
      const text = node.nodeValue;
      english.lastIndex = 0;
      // Addresses and links are identifiers, not translatable brand labels.
      if (/\bneipclova\.(?:com|site)\b/i.test(text) || /@neipclova\b/i.test(text)) continue;
      if (english.test(text)) {
        english.lastIndex = 0;
        const fragment = document.createDocumentFragment();
        let cursor = 0;
        for (const match of text.matchAll(english)) {
          fragment.append(document.createTextNode(text.slice(cursor, match.index)));
          const span = document.createElement('span');
          span.dataset.neipclovaName = match[0];
          span.className = 'notranslate';
          span.translate = false;
          span.lang = korean ? 'ko' : 'en';
          span.textContent = korean ? KO : match[0];
          fragment.append(span);
          cursor = match.index + match[0].length;
        }
        fragment.append(document.createTextNode(text.slice(cursor)));
        node.replaceWith(fragment);
      } else {
        const corrected = text.replace(misspellings, KO);
        if (corrected !== text) node.nodeValue = corrected;
      }
    }
    document.querySelectorAll(protectedSelector).forEach(span => {
      const desired = korean ? KO : span.dataset.neipclovaName;
      if (span.textContent !== desired) span.textContent = desired;
      const lang = korean ? 'ko' : 'en';
      if (span.lang !== lang) span.lang = lang;
      if (span.getAttribute('translate') !== 'no') span.setAttribute('translate', 'no');
    });
    // Correct Korean misspellings in accessible labels without changing URLs.
    document.querySelectorAll('[aria-label],[title],[alt]').forEach(el => {
      for (const attr of ['aria-label', 'title', 'alt']) {
        const value = el.getAttribute(attr);
        if (value === null) continue;
        const corrected = value.replace(misspellings, KO);
        if (corrected !== value) el.setAttribute(attr, corrected);
      }
    });
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(scan);
  }
  function start() {
    scan();
    new MutationObserver(schedule).observe(document.documentElement, {
      subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: ['lang', 'xml:lang', 'class', 'aria-label', 'title', 'alt', 'translate']
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();
