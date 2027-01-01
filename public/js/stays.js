(() => {
  const grid = document.querySelector('.hg-grid');
  const tax = document.querySelector('.hg-taxes input') || {checked:false};
  const status = document.querySelector('#hg-status');
  const track = document.querySelector('.hg-track');
  const current = track.querySelector('[aria-current]');
  if (current) track.scrollLeft = current.offsetLeft - track.offsetLeft;
  document.querySelectorAll('[data-scroll]').forEach(button => {
    button.onclick = () => track.scrollBy({ left: button.dataset.scroll * 220, behavior: 'smooth' });
  });

  const photo = document.querySelector('.hg-photo');
  const caption = document.querySelector('.hg-caption a');
  const original = photo.src;
  let slide = 0;
  document.querySelectorAll('[data-step]').forEach(button => {
    button.onclick = () => {
      const count = grid.children.length + 1;
      slide = (slide + Number(button.dataset.step) + count) % count;
      const link = grid.children[slide - 1]?.querySelector('a');
      photo.src = link?.querySelector('img').src || original;
      caption.href = link?.href || '#stays';
      caption.querySelector('span').textContent = link?.querySelector('span').textContent || 'Explore stays';
    };
  });

  function formatPrice(node) {
    const trip=JSON.parse(node.closest('article').dataset.card).trip;
    const price=trip?trip.totalPrice:Number(node.dataset.price)*(tax.checked?1+Number(document.querySelector('#browse').dataset.rate)/100:1);
    node.textContent=window.Travel.money(price);
    if(trip)node.nextSibling.textContent=' / '+(window.Travel.hi?'पूरी यात्रा':'entire stay');
  }
  tax.onchange = () => grid.querySelectorAll('[data-price]').forEach(formatPrice);
  tax.onchange();
  document.addEventListener('rates-ready',tax.onchange);

  function setSaved(button, saved) {
    button.setAttribute('aria-pressed', saved);
    button.setAttribute('aria-label', saved ? 'Remove from wishlist' : 'Save to wishlist');
  }

  grid.addEventListener('click', async event => {
    const button = event.target.closest('button[data-listing-id]');
    if (!button || button.disabled) return;
    button.disabled = true;
    try {
      const url = '/listings/'+button.dataset.listingId;
      const response = await fetch(url + '/wishlist', {method: 'POST'});
      const data = await response.json();
      if (!data.success) throw new Error();
      setSaved(button, data.action === 'added');
      status.textContent = '';
    } catch {
      status.textContent = 'Could not update wishlist. Please try again.';
    } finally {
      button.disabled = false;
    }
  });

  const more = document.querySelector('#hg-more');
  if (!more) return;
  // Keep newly loaded cards independent of the first card's preview and wishlist state.
  const cardTemplate = grid.firstElementChild.cloneNode(true);
  let page = 1;
  const observer = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) loadMore();
  }, { rootMargin: '160px' });

  function makeCard(stay, wishlist) {
    const card = cardTemplate.cloneNode(true);
    card.dataset.card=JSON.stringify({...stay,id:stay._id});
    card.querySelector('a').href = '/listings/' + encodeURIComponent(stay._id);
    card.querySelector('img').src = stay.image.url;
    card.querySelector('strong').textContent = stay.title;
    card.querySelector('small').textContent = stay.avgRating > 0 ? '★ ' + stay.avgRating : '';
    card.querySelector('span').textContent = [stay.location, stay.country].filter(Boolean).join(', ');
    const price = card.querySelector('b');
    price.dataset.price = stay.price;
    formatPrice(price);
    const button = card.querySelector('button[data-listing-id]');
    if (button) {
      button.disabled = false;
      button.dataset.listingId = stay._id;
      setSaved(button, wishlist.includes(stay._id));
    }
    return card;
  }

  async function loadMore() {
    if (more.disabled) return;
    more.disabled = true;
    observer.disconnect();
    more.textContent = 'Loading…';
    const params = new URLSearchParams(location.search);
    params.set('page', page + 1);
    try {
      const response = await fetch('/listings/api?' + params);
      const data = await response.json();
      if (!data.success) throw new Error();
      grid.append(...data.listings.map(stay => makeCard(stay, data.userWishlist)));
      page++;
      if (data.hasMore && data.listings.length) observer.observe(more);
      else more.remove();
      more.textContent = 'Load more stays';
    } catch {
      more.textContent = 'Retry loading stays';
    } finally {
      more.disabled = false;
    }
  }
  more.onclick = loadMore;
  observer.observe(more);
})();
