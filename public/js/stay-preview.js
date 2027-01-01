(() => {
  const grid = document.querySelector('.hg-grid');
  if (!grid) return;
  let active = null;

  function setPreview(card, expanded) {
    card.classList.toggle('hg-expanded', expanded);
    const button = card.querySelector('.hg-preview');
    button.setAttribute('aria-expanded', String(expanded));
    button.setAttribute('aria-label', expanded ? 'Close preview' : 'Preview photo');
    active = expanded ? card : null;
  }

  grid.querySelectorAll('.hg-preview').forEach(button => { button.hidden = false; });

  document.addEventListener('click', event => {
    const card = event.target.closest('.hg-grid article');
    if (active && active !== card) setPreview(active, false);
    if (!card || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    if (event.target.closest('.hg-preview')) {
      setPreview(card, card !== active);
    } else if (card !== active && (event.target === card || event.target.closest('.hg-stay-link'))) {
      event.preventDefault();
      setPreview(card, true);
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && active) setPreview(active, false);
  });
})();
