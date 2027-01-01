(() => {
  const $ = (s) => document.querySelector(s);
  const all = (s) => [...document.querySelectorAll(s)];
  const hi = localStorage.language === 'hi';
  const el = (tag, value, cls) => {
    const node = document.createElement(tag);
    if (value != null) node.textContent = value;
    if (cls) node.className = cls;
    return node;
  };
  let timeout;
  function toast(message) {
    const box = $('dialog[open]') || document.body;
    const node = $('#tr-toast');
    box.append(node);
    node.textContent = message;
    node.hidden = false;
    clearTimeout(timeout);
    timeout = setTimeout(() => (node.hidden = true), 4200);
  }
  async function request(url, body) {
    const response = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.headers.get('content-type')?.includes('application/json'))
      throw Error('Please sign in again.');
    const result = await response.json();
    if (!response.ok || result.success === false)
      throw Error(result.error || result.message || 'Please try again.');
    return result;
  }
  const guard = (fn) => async (event) => {
    try {
      await fn(event);
    } catch (err) {
      toast(err.message);
    }
  };
  const currency = $('#currency');
  currency.value = localStorage.currency || 'INR';
  let rate = 1,
    unit = 'INR';
  const money = (amount) =>
    (unit === 'INR' ? '' : '≈ ') +
    new Intl.NumberFormat(hi ? 'hi-IN' : 'en-IN', {
      style: 'currency',
      currency: unit,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount * rate);
  window.Travel = { $, all, el, guard, toast, request, money, hi };
  async function refresh() {
    try {
      if (currency.value !== 'INR') {
        const results = await request('/travel/rates');
        if (!results.values[currency.value]) throw Error();
        rate = results.values[currency.value];
        unit = currency.value;
        toast('Estimates at ' + results.date + ' rates. Checkout is in INR.');
      } else {
        rate = 1;
        unit = 'INR';
      }
    } catch {
      currency.value = unit = 'INR';
      rate = 1;
      toast('Rates unavailable. Showing INR.');
    }
    localStorage.currency = unit;
    for (const node of all('[data-money]')) node.textContent = money(+node.dataset.money);
    document.dispatchEvent(new Event('rates-ready'));
  }
  currency.onchange = refresh;
  refresh();
  $('#language').value = hi ? 'hi' : 'en';
  $('#language').onchange = (e) => {
    localStorage.language = e.target.value;
    location.reload();
  };
  if (hi) {
    document.documentElement.lang = 'hi';
    const dict = {
      Explore: 'खोजें',
      Wishlist: 'पसंदीदा',
      'Explore stays': 'ठहरने की जगहें',
      'Find your': 'अपना सुकून',
      'escape.': 'खोजें।',
      'TravelOn collection': 'ट्रैवलऑन संग्रह',
      Search: 'खोजें',
      'Popular stays': 'लोकप्रिय ठिकाने',
      'Matching stays': 'उपलब्ध ठिकाने',
      'Clear all': 'सभी हटाएँ',
      'All stays': 'सभी',
      Trending: 'लोकप्रिय',
      Rooms: 'कमरे',
      Iconic: 'प्रसिद्ध',
      Mountains: 'पहाड़',
      Castles: 'महल',
      Pools: 'पूल',
      Camping: 'कैंपिंग',
      Farms: 'फार्म',
      Arctic: 'आर्कटिक',
      Domes: 'गुंबद',
      Boats: 'नाव',
      Filters: 'फ़िल्टर',
      'Include taxes': 'कर सहित',
      Grid: 'ग्रिड',
      Map: 'नक्शा',
      Split: 'दोनों',
      Compare: 'तुलना',
      'View stay': 'विवरण देखें',
      '/ night': '/ रात',
      'Dates & guests': 'तारीख और यात्री',
      'Plan a stay': 'यात्रा की योजना',
      Adults: 'वयस्क',
      Children: 'बच्चे',
      'Check-in': 'आगमन',
      'Check-out': 'प्रस्थान',
      Clear: 'हटाएँ',
      Apply: 'लागू करें',
      Newest: 'नवीनतम',
      'Lowest price': 'सबसे कम कीमत',
      'Highest price': 'सबसे अधिक कीमत',
      'Top rated': 'सर्वश्रेष्ठ',
      'Most reviewed': 'सर्वाधिक समीक्षाएँ',
      'Find your stay': 'अपनी पसंद चुनें',
      'Show stays': 'परिणाम देखें',
      'Min base rate ₹': 'न्यूनतम ₹',
      'Max base rate ₹': 'अधिकतम ₹',
      Type: 'प्रकार',
      'Min bedrooms': 'न्यूनतम शयनकक्ष',
      'Min bathrooms': 'न्यूनतम स्नानघर',
      'Min rating': 'न्यूनतम रेटिंग',
      Any: 'कोई भी',
      'Log in': 'लॉग इन',
      'Sign up': 'साइन अप',
      'Profile & trips': 'प्रोफ़ाइल और यात्राएँ',
      'My bookings': 'मेरी बुकिंग',
      'My Bookings': 'मेरी बुकिंग',
      'Trip planner': 'यात्रा योजनाकार',
      Inbox: 'संदेश',
      'Host dashboard': 'मेज़बान डैशबोर्ड',
      'New listing': 'नई लिस्टिंग',
      'Log out': 'लॉग आउट',
      'Change password': 'पासवर्ड बदलें',
      'Toggle dark mode': 'डार्क मोड',
      'Book Now': 'बुक करें',
      'Book Your Stay': 'अपना ठहराव बुक करें',
      'Check availability': 'उपलब्धता देखें',
      Save: 'सहेजें',
      Share: 'साझा करें',
      'Add to board': 'बोर्ड में जोड़ें',
      'Watch price': 'मूल्य अलर्ट',
      'Contact host': 'मेज़बान से संपर्क करें',
      'Select Dates': 'तारीख चुनें',
      Guests: 'यात्री',
      'Coupon code': 'कूपन कोड',
      'Leave a review': 'समीक्षा लिखें',
      Submit: 'भेजें',
      Comment: 'टिप्पणी',
      Rating: 'रेटिंग',
      'My Wishlist': 'मेरी पसंद',
      'Welcome Back': 'स्वागत है',
      Username: 'उपयोगकर्ता नाम',
      Password: 'पासवर्ड',
      Login: 'लॉग इन',
      'Create Account': 'खाता बनाएँ',
      'Travel history': 'यात्रा इतिहास',
      'Trip boards': 'यात्रा बोर्ड',
      'Price alerts': 'मूल्य अलर्ट',
      Send: 'भेजें',
      'All conversations': 'सभी संदेश',
      Upcoming: 'आगामी',
      Cancelled: 'रद्द',
      Past: 'पिछली',
      'Receipt PDF': 'रसीद PDF',
      'Message host': 'मेज़बान को संदेश',
      'Weekend getaway': 'सप्ताहांत यात्रा',
      'Save profile': 'प्रोफ़ाइल सहेजें',
      'Profile photo': 'प्रोफ़ाइल फ़ोटो',
      'About me': 'मेरे बारे में',
      'Create board': 'बोर्ड बनाएँ',
      Destination: 'गंतव्य',
      Days: 'दिन',
      Interests: 'रुचियाँ',
      'Daily plan': 'दैनिक योजना',
      'Download plan': 'योजना डाउनलोड करें',
      'Generate with AI': 'एआई से बनाएँ',
      'Select dates to continue': 'आगे बढ़ने के लिए तारीखें चुनें',
      'Your wishlist is empty': 'आपकी पसंदीदा सूची खाली है',
      'Special Requests (Optional)': 'विशेष अनुरोध (वैकल्पिक)',
      'Where you’ll be': 'स्थान',
      'Create New Listing': 'नई लिस्टिंग बनाएँ',
      'Edit your stay': 'लिस्टिंग बदलें',
      'Save changes': 'बदलाव सहेजें',
      Title: 'शीर्षक',
      Description: 'विवरण',
      Location: 'स्थान',
      'Price per night': 'प्रति रात मूल्य',
      Country: 'देश',
      Category: 'श्रेणी',
      'Upload photos': 'फ़ोटो अपलोड करें',
      'Host Dashboard': 'मेज़बान डैशबोर्ड',
      'Host calendar': 'मेज़बान कैलेंडर',
      'Nearby restaurants & attractions': 'आसपास के रेस्तरां और आकर्षण',
      'Search this area': 'यहाँ खोजें',
      'All rooms': 'सभी कमरे',
      'Photo tour': 'फ़ोटो टूर',
      Language: 'भाषा',
      Currency: 'मुद्रा',
      'Install TravelOn': 'TravelOn इंस्टॉल करें',
    };
    for (const node of all(
      'a,button,h1,h2,h3,h4,label,option,summary,.guest-item span,.hg-copy div,.hg-copy i,.hg-caption span,.hg-rate,.hg-media em,.hg-search b,.hg-search span',
    )) {
      if (node.matches('option:not([value])')) node.value = node.textContent.trim();
      for (const item of node.childNodes)
        if (item.nodeType === 3) {
          const key = item.textContent.trim();
          if (node.closest('.tr-strip,.tr-row,.hg-grid .hg-title,.tr-cover,.hg-stay h3,.tr-panel a'))
            continue;
          if (Object.hasOwn(dict, key)) item.textContent = item.textContent.replace(key, dict[key]);
        }
    }
    $('#desktopSearchInput').placeholder = 'कहाँ जाना है?';
    const count = $('#browse > span');
    if (count) count.textContent = count.textContent.replace('stays', 'ठिकाने');
  }
  all('.tr-close').forEach((b) => (b.onclick = () => b.closest('dialog').close()));
  all('[data-open]').forEach(
    (b) =>
      (b.onclick = () => {
        if (b.closest('details')) b.closest('details').open = false;
        document.getElementById(b.dataset.open).showModal();
      }),
  );
  all('form[data-post]').forEach(
    (form) =>
      (form.onsubmit = guard(async (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(form, e.submitter));
        const result = await request(form.dataset.post, data);
        if (result.url) location.assign(result.url);
        else location.reload();
      })),
  );
  if ($('[data-copy]'))
    $('[data-copy]').onclick = guard(async (e) => {
      await navigator.clipboard.writeText(location.origin + e.currentTarget.dataset.copy);
      toast('Invitation link copied');
    });
  if ($('#split')) {
    $('#split').oninput = () =>
      all('[data-split]').forEach(
        (n) => (n.textContent = money(+n.dataset.split / Math.max(1, +$('#split').value))),
      );
    $('#split').oninput();
    document.addEventListener('rates-ready', $('#split').oninput);
  }
  if ($('#planner')) {
    const input = $('#daily'),
      key = 'plan:' + $('#planner').closest('dialog').dataset.owner;
    input.value = localStorage.getItem(key) || '';
    input.oninput = () => localStorage.setItem(key, input.value);
    $('#planner').onsubmit = async (e) => {
      e.preventDefault();
      const button = e.submitter,
        status = $('#planner p');
      button.disabled = true;
      status.textContent = 'Planning…';
      try {
        const data = Object.fromEntries(new FormData(e.target));
        const { plan } = await request('/travel/plan', { ...data, language: hi ? 'hi' : 'en' });
        input.value = plan;
        input.oninput();
        status.textContent = 'Saved on this device. Check opening times before traveling.';
      } catch (err) {
        status.textContent = err.message;
      } finally {
        button.disabled = false;
      }
    };
    $('[data-download]').onclick = () => {
      const a = el('a');
      a.href = URL.createObjectURL(new Blob([input.value], { type: 'text/plain' }));
      a.download = 'TravelOn-plan.txt';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
  }
  async function poll() {
    if (document.hidden) return;
    if ($('#feed')) {
      const messages = await request(location.pathname + '?feed=1');
      const feed = $('#feed'),
        bottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 40;
      if (feed.dataset.last !== messages.at(-1)?.time) {
        feed.replaceChildren();
        messages.forEach((m) => {
          const p = el('p', m.text, m.mine ? 'mine' : '');
          p.append(el('small', new Date(m.time).toLocaleString()));
          feed.append(p);
        });
        feed.dataset.last = messages.at(-1)?.time || '';
        if (bottom) feed.scrollTop = feed.scrollHeight;
      }
    }
    const { messages, alerts } = await request('/travel/updates');
    const count = $('[data-count]');
    count.hidden = !(messages + alerts);
    count.textContent = messages + alerts;
    $('[data-inbox]').textContent = messages || '';
    $('[data-alerts]').textContent = alerts || '';
  }
  if ($('[data-inbox]')) {
    const update = () => poll().catch(() => {});
    update();
    setInterval(update, $('#feed') ? 3500 : 45000);
  }
  if ($('#chat'))
    $('#chat').onsubmit = guard(async (e) => {
      e.preventDefault();
      const field = e.target.elements.text;
      await request(location.pathname, { text: field.value });
      field.value = '';
      await poll();
      $('#feed').scrollTop = $('#feed').scrollHeight;
    });
  for (const section of all('.tr-host')) {
    const { booked, blocked, rates } = section.dataset;
    const month = section.querySelector('[type=month]'),
      calendar = section.querySelector('.tr-calendar');
    const stays = JSON.parse(booked),
      closed = JSON.parse(blocked),
      special = JSON.parse(rates);
    month.onchange = () => {
      if (!month.value) return;
      const date = new Date(month.value + '-01T00:00:00Z');
      let occupied = 0;
      calendar.replaceChildren();
      for (const name of ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']) calendar.append(el('b', name));
      for (let i = 0; i < date.getUTCDay(); i++) calendar.append(el('span'));
      let days = 0;
      while (date.toISOString().startsWith(month.value)) {
        const day = date.toISOString().slice(0, 10),
          booked = stays.find((s) => s.from <= day && s.to > day);
        const cell = el('span', ++days, booked?.status || (closed.includes(day) ? 'closed' : ''));
        const rate = special.find((r) => r.date === day);
        if (rate) {
          cell.title = '₹' + rate.price;
          cell.append(' •');
        }
        if (booked && booked.status !== 'pending') occupied++;
        calendar.append(cell);
        date.setUTCDate(days + 1);
      }
      section.querySelector('.tr-occupancy').textContent =
        Math.round((100 * occupied) / days) + '% occupied · ' + occupied + ' of ' + days + ' nights';
    };
    month.onchange();
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    $('#install').hidden = false;
    $('#install').onclick = () => {
      e.prompt();
      $('#install').hidden = true;
    };
  });
})();
