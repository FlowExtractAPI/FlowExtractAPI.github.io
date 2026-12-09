// Click a screenshot to see it large over the page; click anywhere or press Esc to close.
// The page does not move, so the reader carries on from the same place.
(function () {
  var imgs = document.querySelectorAll('.doc figure img');
  if (!imgs.length || typeof HTMLDialogElement !== 'function') return;

  var box = document.createElement('dialog');
  box.className = 'zoom';
  box.setAttribute('aria-label', 'Enlarged screenshot');
  var big = document.createElement('img');
  big.alt = '';
  var hint = document.createElement('p');
  hint.textContent = 'Click anywhere or press Esc to close';
  box.appendChild(big);
  box.appendChild(hint);
  document.body.appendChild(box);

  box.addEventListener('click', function () { box.close(); });
  var from = null, y = 0;
  box.addEventListener('close', function () {
    document.documentElement.classList.remove('zoom-open');
    // Put the reader back exactly where they were, without a smooth-scroll jump.
    if (from) from.focus({ preventScroll: true });
    window.scrollTo({ top: y, behavior: 'instant' });
  });

  imgs.forEach(function (img) {
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.title = 'Click to enlarge';
    function open() {
      from = img; y = window.scrollY;
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      document.documentElement.classList.add('zoom-open');
      box.showModal();
    }
    img.addEventListener('click', open);
    img.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
  });
})();
