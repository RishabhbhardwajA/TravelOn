(async () => {
  const { $, request, money, guard, toast, hi } = Travel;
  const data = $('#serverData')?.dataset;
  const id = data?.listingId || $('.tr-detail')?.dataset.stay;
  const start = data ? $('#checkInInput') : $('#arrival');
  const end = data ? $('#checkOutInput') : $('#departure');
  if (!start) return;
  const params = new URLSearchParams(location.search);
  const guests = {
    adults: Number(params.get('adults')) || 1,
    children: Number(params.get('children')) || 0,
  };
  const book = $('#bookBtn'),
    box = $('#priceBreakdown'),
    status = $('#statusMsg') || $('#estimate');
  const link = $('.book-now-main-btn');
  let version = 0,
    quote,
    busy = false;
  const ranges = data
    ? JSON.parse(data.booked)
    : await request('/travel/availability/' + id).catch(() => []);
  const settings = { disableMobile: true, minDate: 'today', dateFormat: 'Y-m-d' };
  const depart = flatpickr(end, { ...settings, defaultDate: params.get('checkOut'), onChange: update });
  flatpickr(start, {
    ...settings,
    defaultDate: params.get('checkIn'),
    disable: ranges,
    onChange: () => {
      depart.clear(false);
      depart.set('minDate', start.value || 'today');
      update();
      depart.open();
    },
  });
  function message(value, error = false) {
    status.textContent = value;
    if (data) status.className = 'status-msg show ' + (error ? 'error' : 'success');
  }
  function payload() {
    return {
      checkIn: start.value,
      checkOut: end.value,
      guests: { ...guests },
      coupon: $('#coupon')?.value || '',
    };
  }
  async function update() {
    const current = ++version,
      body = payload();
    quote = null;
    if (book) {
      book.disabled = true;
      box.classList.remove('show');
      $('#adultsCount').textContent = guests.adults;
      $('#childrenCount').textContent = guests.children;
    }
    if (link) {
      const args = new URLSearchParams({ ...guests, checkIn: start.value, checkOut: end.value });
      link.href = '/bookings/' + id + '/book?' + args;
    }
    if (!start.value || !end.value)
      return message(
        hi ? 'आगमन और प्रस्थान की तारीख चुनें।' : 'Choose your arrival and departure dates.',
      );
    message(hi ? 'उपलब्धता जाँची जा रही है…' : 'Checking availability…');
    try {
      const result = await request('/bookings/' + id + '/check-availability', body);
      if (current !== version) return;
      if (!result.available) throw Error(result.error);
      quote = result;
      if (!book) {
        message(
          result.nights + ' nights · ' + money(result.totalPrice) + ' total including fees and taxes',
        );
        return;
      }
      message(hi ? 'उपलब्ध है' : 'Available for your dates');
      const rows = [
        [result.nights + (hi ? ' रातें' : ' nights'), result.subtotal],
        [hi ? 'सफ़ाई' : 'Cleaning', result.cleaning],
        [hi ? 'छूट' : 'Discount', -result.discount],
        [hi ? 'कर' : 'Tax', result.tax],
        [hi ? 'कुल' : 'Total', result.totalPrice],
      ];
      box.replaceChildren();
      rows.forEach(([key, value]) => {
        const row = Travel.el(
          'div',
          null,
          'price-row' + (key === (hi ? 'कुल' : 'Total') ? ' total' : ''),
        );
        row.append(Travel.el('span', key), Travel.el('span', '₹' + value.toLocaleString('en-IN')));
        box.append(row);
      });
      box.classList.add('show');
      book.disabled = busy;
      book.textContent =
        (data.mock === 'true'
          ? hi
            ? 'टेस्ट बुकिंग · '
            : 'Test booking · '
          : hi
            ? 'भुगतान · '
            : 'Pay · ') +
        '₹' +
        result.totalPrice.toLocaleString('en-IN');
    } catch (err) {
      if (current === version) message(err.message, true);
    }
  }
  if (!data) document.addEventListener('rates-ready', update);
  update();
  if (!data) return;
  for (const kind of ['adults', 'children'])
    for (const action of ['Plus', 'Minus']) {
      $('#' + kind + action).onclick = () => {
        if (busy) return;
        guests[kind] = Math.max(kind === 'adults' ? 1 : 0, guests[kind] + (action === 'Plus' ? 1 : -1));
        update();
      };
    }
  $('#coupon').oninput = update;
  const modal = $('#paymentModal');
  function reset() {
    modal.classList.remove('show');
    busy = false;
    book.disabled = !quote;
  }
  async function verify(bookingId, response) {
    $('#modalConfirm').disabled = true;
    try {
      const result = await request('/bookings/verify-payment', {
        bookingId,
        mockPayment: !response,
        razorpayPaymentId: response?.razorpay_payment_id,
        razorpaySignature: response?.razorpay_signature,
      });
      location.assign(result.redirectUrl);
    } catch (err) {
      reset();
      message(err.message, true);
    } finally {
      $('#modalConfirm').disabled = false;
    }
  }
  $('#bookingForm').onsubmit = async (e) => {
    e.preventDefault();
    if (!quote || busy) return;
    if (data.mock !== 'true' && !window.Razorpay) return toast('Payment service is unavailable.');
    busy = true;
    book.disabled = true;
    try {
      const order = await request('/bookings/' + id + '/create-order', {
        ...payload(),
        totalPrice: quote.totalPrice,
        specialRequests: $('#specialRequests').value,
      });
      const cancel = guard(async () => {
        await request('/bookings/' + order.bookingId + '/cancel', {});
        reset();
        update();
      });
      if (order.mockMode) {
        $('#modalAmount').textContent = '₹' + (order.amount / 100).toLocaleString('en-IN');
        modal.classList.add('show');
        $('#modalCancel').onclick = cancel;
        $('#modalConfirm').onclick = () => verify(order.bookingId);
      } else {
        new Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: 'INR',
          name: 'TravelOn',
          order_id: order.orderId,
          handler: (r) => verify(order.bookingId, r),
          modal: { ondismiss: cancel },
          theme: { color: '#794329' },
        }).open();
      }
    } catch (err) {
      reset();
      message(err.message, true);
    }
  };
})().catch((err) => Travel.toast(err.message));
