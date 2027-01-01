(() => {
  const { $, all, request, money, hi, guard, el, toast } = Travel;
  const params = new URLSearchParams(location.search);
  const trip = new URLSearchParams();
  for (const field of ['checkIn', 'checkOut', 'adults', 'children'])
    if (params.get(field)) trip.set(field, params.get(field));
  const suffix = () => (trip.size ? '?' + trip : '');
  const read = (key) => {
    try {
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch {
      return [];
    }
  };
  const remember = (key, value) =>
    localStorage.setItem(
      key,
      JSON.stringify([value, ...read(key).filter((v) => v !== value)].slice(0, 10)),
    );
  const input = $('#desktopSearchInput'),
    form = input.form,
    dialog = $('#trip-dialog');
  const { checkIn, checkOut, adults, children } = form.elements;
  function label() {
    const dates =
      checkIn.value && checkOut.value
        ? [checkIn, checkOut]
            .map((n) =>
              new Date(n.value + 'T00:00:00').toLocaleDateString(hi ? 'hi-IN' : 'en-IN', {
                day: 'numeric',
                month: 'short',
              }),
            )
            .join(' – ')
        : '';
    const count = adults.value || children.value ? (+adults.value || 1) + Number(children.value) : 0;
    $('#trip-options b').textContent =
      [dates, count ? count + (hi ? ' यात्री' : ' guests') : ''].filter(Boolean).join(' · ') ||
      (hi ? 'तारीख और यात्री' : 'Dates & guests');
  }
  function valid() {
    const ok =
      (!checkIn.value && !checkOut.value) ||
      (checkIn.value && checkOut.value > checkIn.value && checkIn.value >= checkIn.min);
    if (!ok) {
      if (!dialog.open) dialog.showModal();
      toast('Choose a check-out date after arrival.');
      return false;
    }
    return true;
  }
  if (!$('#browse')) {
    for (const field of [checkIn, checkOut, adults, children]) {
      if (trip.has(field.name)) field.value = trip.get(field.name);
    }
  }
  label();
  $('#trip-options').onclick = () => dialog.showModal();
  dialog.onclose = label;
  $('#weekend').onclick = () => {
    const friday = new Date();
    friday.setUTCDate(friday.getUTCDate() + ((5 - friday.getUTCDay() + 7) % 7));
    checkIn.value = friday.toISOString().slice(0, 10);
    friday.setUTCDate(friday.getUTCDate() + 2);
    checkOut.value = friday.toISOString().slice(0, 10);
    label();
  };
  $('[data-clear]').onclick = () => {
    for (const field of [checkIn, checkOut, adults, children]) field.value = '';
    label();
  };
  $('[data-apply]').onclick = () => {
    if (valid() && form.reportValidity()) dialog.close();
  };
  form.onsubmit = (e) => {
    if (!valid()) e.preventDefault();
    else if (input.value.trim()) remember('destinations', input.value.trim());
  };
  let delay;
  const fill = (items) => $('#destinations').replaceChildren(...items.map((v) => new Option(v, v)));
  fill(read('destinations'));
  input.onfocus = () => {
    if (!input.value) fill(read('destinations'));
  };
  input.oninput = () => {
    clearTimeout(delay);
    const q = input.value;
    if (!q) return fill(read('destinations'));
    delay = setTimeout(async () => {
      try {
        const items = await request('/travel/places?q=' + encodeURIComponent(q));
        if (input.value === q) fill(items.map((o) => o._id));
      } catch {}
    }, 200);
  };
  if (params.get('q')) remember('destinations', params.get('q').slice(0, 90));
  const browse = $('#browse');
  const selected = new Map();
  function compareCount() {
    const button = $('#compare');
    button.disabled = !selected.size;
    button.textContent =
      (hi ? 'तुलना' : 'Compare') + (selected.size ? ' · ' + selected.size + '/3' : '');
    button.classList.toggle('floating', selected.size > 0);
  }
  function setup(card) {
    const data = JSON.parse(card.dataset.card),
      link = card.querySelector('.hg-stay-link');
    link.href = '/listings/' + data.id + suffix();
    if (!browse) {
      const b = card.querySelector('[data-price]');
      b.dataset.money = b.dataset.price;
      b.textContent = money(+b.dataset.price);
    }
    if (hi && !data.trip) card.querySelector('[data-price]').nextSibling.textContent = ' / रात';
    const button = card.querySelector('.tr-compare');
    if (button)
      button.onclick = () => {
        if (selected.has(data.id)) selected.delete(data.id);
        else if (selected.size === 3) return toast('Compare up to three stays.');
        else selected.set(data.id, data);
        button.setAttribute('aria-pressed', selected.has(data.id));
        compareCount();
      };
    if (data.photos?.length > 1) {
      const img = card.querySelector('img');
      let index = 0,
        start = 0;
      const number = el('small', '1 / ' + data.photos.length, 'tr-number');
      card.querySelector('.hg-media').append(number);
      function move(step) {
        index = (index + step + data.photos.length) % data.photos.length;
        img.src = data.photos[index].url;
        img.alt = data.photos[index].room || '';
        number.textContent = index + 1 + ' / ' + data.photos.length;
      }
      for (const step of [-1, 1]) {
        const control = el('button', step < 0 ? '‹' : '›', 'tr-slide ' + (step < 0 ? 'prev' : 'next'));
        control.setAttribute('aria-label', step < 0 ? 'Previous photo' : 'Next photo');
        control.onclick = () => move(step);
        card.append(control);
      }
      img.ontouchstart = (e) => {
        start = e.touches[0].clientX;
      };
      img.ontouchend = (e) => {
        const dx = e.changedTouches[0].clientX - start;
        if (Math.abs(dx) > 45) move(dx < 0 ? 1 : -1);
      };
    }
  }
  const grid = $('.hg-grid');
  if (grid) {
    // Enhance after stays.js captures a clean template for the next page.
    document.addEventListener('DOMContentLoaded', () => {
      all('.hg-grid article').forEach(setup);
      new MutationObserver((changes) =>
        changes.forEach((c) =>
          c.addedNodes.forEach((n) => {
            if (n.matches?.('article')) setup(n);
          }),
        ),
      ).observe(grid, { childList: true });
    });
  }
  if (browse) {
    for (const range of all('#advanced [type=range]')) {
      const number = range.form.elements[range.dataset.key];
      range.oninput = () => {
        const min = $('[data-key=minPrice]'),
          max = $('[data-key=maxPrice]');
        if (+min.value > +max.value) range.value = range === min ? max.value : min.value;
        number.value = range.value;
      };
      number.oninput = () => (range.value = number.value);
    }
    const advanced = $('#advanced form');
    advanced.onsubmit = (e) => {
      const { minPrice, maxPrice } = advanced.elements;
      if (maxPrice.value && +minPrice.value > +maxPrice.value) {
        e.preventDefault();
        toast('Minimum price exceeds maximum.');
      }
    };
    const go = () => location.assign('/listings?' + params + '#stays');
    $('#sort').onchange = (e) => {
      params.set('sort', e.target.value);
      go();
    };
    $('#compare').onclick = () => {
      const box = $('#comparison div'),
        table = el('table');
      for (const [title, field] of [
        ['Stay', 'title'],
        ['Location', 'location'],
        ['Nightly base', 'price'],
        ['Trip total', 'trip'],
        ['Rating', 'avgRating'],
        ['Max guests', 'capacity'],
        ['Bedrooms', 'bedrooms'],
        ['Bathrooms', 'bathrooms'],
        ['Amenities', 'amenities'],
      ]) {
        const row = el('tr');
        row.append(el('th', title));
        for (const s of selected.values()) {
          const cell = el('td');
          if (field === 'title') {
            const a = el('a', s.title);
            a.href = '/listings/' + s.id + suffix();
            cell.append(a);
          } else
            cell.textContent =
              field === 'price'
                ? money(s.price)
                : field === 'trip'
                  ? s.trip
                    ? money(s.trip.totalPrice)
                    : 'Select dates'
                  : field === 'amenities'
                    ? s.amenities?.join(', ') || '—'
                    : (s[field] ?? '—');
          row.append(cell);
        }
        table.append(row);
      }
      box.replaceChildren(table);
      $('#comparison').showModal();
    };
    const results = $('#results'),
      pins = JSON.parse(browse.dataset.pins);
    let map;
    const markers = new Map();
    function showMap() {
      if (map) return map.invalidateSize();
      map = L.map('stay-map', { scrollWheelZoom: false }).setView([22, 78], 5);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
      }).addTo(map);
      const points = [];
      pins.forEach((pin) => {
        const point = [pin.latitude, pin.longitude];
        points.push(point);
        const marker = L.marker(point, {
          icon: L.divIcon({ className: 'tr-pin', html: money(pin.price), iconSize: [88, 30] }),
        }).addTo(map);
        const a = el('a', pin.title);
        a.href = '/listings/' + pin._id + suffix();
        const photo = el('img', null, 'tr-cover');
        photo.src = pin.image.url;
        a.prepend(photo);
        marker.bindPopup(a);
        markers.set(pin._id, marker);
      });
      if (points.length) map.fitBounds(points, { padding: [32, 32], maxZoom: 13 });
      $('#area p').textContent =
        pins.length + ' approximate locations · Only stays with coordinates appear here (up to 500).';
      map.on('moveend', () => {
        const bounds = map.getBounds();
        for (const card of all('.hg-grid article')) {
          const marker = markers.get(JSON.parse(card.dataset.card).id);
          card.hidden = !!marker && !bounds.contains(marker.getLatLng());
        }
      });
      $('#area-search').onclick = () => {
        const b = map.getBounds();
        params.set('bounds', [b.getSouth(), b.getWest(), b.getNorth(), b.getEast()].join(','));
        sessionStorage.mapMode = results.dataset.mode;
        go();
      };
    }
    document.addEventListener('rates-ready', () => {
      for (const pin of pins) {
        const icon = markers.get(pin._id)?.getElement();
        if (icon) icon.textContent = money(pin.price);
      }
    });
    for (const btn of all('button[data-mode]'))
      btn.onclick = () => {
        results.dataset.mode = btn.dataset.mode;
        all('button[data-mode]').forEach((b) => b.setAttribute('aria-pressed', btn === b));
        all('.hg-grid article').forEach((c) => (c.hidden = false));
        if (btn.dataset.mode !== 'Grid') showMap();
      };
    if (params.has('bounds'))
      $('button[data-mode="' + (sessionStorage.mapMode === 'Map' ? 'Map' : 'Split') + '"]').click();
    for (const event of ['mouseover', 'mouseout'])
      grid.addEventListener(event, (e) => {
        const card = e.target.closest('article');
        if (!card) return;
        const marker = markers.get(JSON.parse(card.dataset.card).id);
        marker?.getElement()?.classList.toggle('active', event === 'mouseover');
      });
  }
  const detail = $('.tr-detail');
  if (detail) {
    const id = detail.dataset.stay;
    remember('seen', id);
    $('#gallery').onclick = (e) => {
      const button = e.target.closest('[data-room]');
      if (button)
        all('[data-space]').forEach(
          (f) => (f.hidden = !!button.dataset.room && f.dataset.space !== button.dataset.room),
        );
      if (e.target.closest('figure button')) e.target.closest('figure').classList.toggle('zoom');
    };
    $('.show-image').onclick = () => $('#gallery').showModal();
    if ($('[data-board]'))
      $('[data-board]').onclick = guard(async () => {
        const boards = await request('/travel/boards'),
          box = $('#board-list');
        box.replaceChildren();
        for (const board of boards) {
          const button = el('button', board.name, 'tr-button');
          button.onclick = guard(async () => {
            const result = await request('/travel/board/' + board._id, { action: 'add', stay: id });
            location.assign(result.url);
          });
          box.append(button);
        }
        $('#choose-board').showModal();
      });
    if ($('[data-watch]'))
      $('[data-watch]').onclick = guard(async (e) => {
        const btn = e.currentTarget;
        const { watching } = await request('/travel/watch/' + id, {
          remove: btn.getAttribute('aria-pressed') === 'true',
        });
        btn.setAttribute('aria-pressed', watching);
        btn.textContent = watching ? 'Stop price alerts' : 'Watch price';
        toast(watching ? 'Price drops will appear in Profile & trips.' : 'Alert removed.');
      });
    $('#nearby').onclick = guard(async () => {
      const box = $('#places');
      box.textContent = 'Looking nearby…';
      const map = $('#map');
      const coords = new URLSearchParams({ lat: map.dataset.lat, lng: map.dataset.lng });
      const places = await request('/travel/nearby/' + id + '?' + coords).catch(() => []);
      box.textContent = places.length
        ? 'Nearby · © OpenStreetMap contributors'
        : 'No map results. Explore the area using the links below.';
      for (const kind of ['Restaurants', 'Attractions']) {
        const link = el('a', kind + ' near ' + detail.dataset.place, 'tr-row');
        link.href =
          'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(link.textContent);
        link.target = '_blank';
        link.rel = 'noopener';
        box.append(link);
        places
          .filter((p) => (p.type === 'restaurant') === (kind === 'Restaurants'))
          .slice(0, 5)
          .forEach((p) => {
            const a = el('a', p.name, 'tr-row');
            a.href = p.url;
            a.target = '_blank';
            a.rel = 'noopener';
            box.append(a);
          });
      }
    });
  }
  const rec = $('#recommend');
  if (rec) {
    request('/travel/suggest?ids=' + read('seen').join(','))
      .then(({ recent, suggestions }) => {
        function draw() {
          rec.replaceChildren();
          for (const [title, items] of [
            [hi ? 'हाल में देखे गए' : 'Recently viewed', recent],
            [
              detail ? 'Similar stays' : recent.length ? 'Picked for you' : 'Highly rated stays',
              suggestions,
            ],
          ]) {
            const list = items.filter((s) => s._id !== detail?.dataset.stay);
            if (!list.length) continue;
            const row = el('div', null, 'tr-strip');
            for (const s of list) {
              const a = el('a'),
                img = el('img');
              img.src = s.image.url;
              img.alt = '';
              img.loading = 'lazy';
              a.href = '/listings/' + s._id + suffix();
              a.append(img, el('strong', s.title), el('small', s.location + ' · ' + money(s.price)));
              row.append(a);
            }
            rec.append(el('h3', title), row);
          }
        }
        draw();
        document.addEventListener('rates-ready', draw);
      })
      .catch(() => {});
  }
})();
