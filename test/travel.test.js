const { test } = require('node:test');
const assert = require('node:assert/strict');
process.env.TRAVEL_TAX_PERCENT = '10';
process.env.TRAVEL_COUPON = 'TEST';
process.env.TRAVEL_DISCOUNT_PERCENT = '20';
delete process.env.RECEIPT_FONT;
const { dates, party, price, overlap, quote } = require('../controller/rates');
const { receipt } = require('../controller/receipt');
const { publicStay } = require('../controller/discovery');
const listing = {
  price: 1000,
  weekendPrice: 1500,
  cleaningFee: 50,
  capacity: 3,
  specialRates: [{ date: '2099-01-03', price: 2000 }],
  image: { url: '/photo', filename: 'internal' },
};
const request = { checkIn: '2099-01-02', checkOut: '2099-01-04', guests: { adults: 1, children: 1 } };
test('Dates are calendar nights and exclude departure', () => {
  assert.deepEqual(dates('2099-01-02', '2099-01-04'), ['2099-01-02', '2099-01-03']);
  const match = overlap(request.checkIn, request.checkOut);
  assert.equal(+match.checkIn.$lt, Date.parse(request.checkOut));
  assert.equal(+match.checkOut.$gt, Date.parse(request.checkIn));
});
test('Invalid dates, reversed ranges and excessive lengths fail', () => {
  for (const [a, b] of [
    ['2099-02-29', '2099-03-01'],
    ['2099-01-02', '2099-01-01'],
    ['2000-01-01', '2000-01-02'],
    ['2099-01-01', '2101-01-01'],
  ])
    assert.throws(() => dates(a, b));
});
test('Party sizes require at least one adult and whole numbers', () => {
  assert.deepEqual(party({ children: '1' }), { adults: 1, children: 1 });
  for (const adults of [-1, 0, 1.2, 51]) assert.throws(() => party({ adults }));
});
test('Rate overrides take priority, cleaning is per stay, discounts apply before tax', () => {
  const nights = dates(request.checkIn, request.checkOut);
  assert.equal(new Date(nights[0]).getUTCDay(), 5);
  assert.deepEqual(price(listing, nights, 'test'), {
    subtotal: 3000,
    cleaning: 50,
    discount: 600,
    tax: 245,
    totalPrice: 2695,
    coupon: 'TEST',
  });
  assert.equal(price(listing, ['2099-01-04']).subtotal, 1500);
  assert.throws(() => price(listing, nights, 'wrong'));
});
test('Blocked nights and excess guests fail before order creation', async () => {
  await assert.rejects(quote({ ...listing, blocked: [request.checkIn] }, request), /unavailable/);
  await assert.rejects(quote({ ...listing, capacity: 1 }, request), /accommodate/);
});
test('Legacy homes without photos or additional fields work without exposing storage metadata', () => {
  const card = publicStay({ price: 500, image: listing.image, owner: 'private' }, ['2099-01-02']);
  assert.equal(card.trip.totalPrice, 550);
  assert.deepEqual(card.photos, []);
  assert.equal(card.image.filename, undefined);
  assert.equal(card.owner, undefined);
});
test('PDF receipt can be produced without a mail service', async () => {
  const doc = await receipt({
    ...request,
    _id: 'sample',
    payment: { mock: true },
    totalPrice: 2000,
    nights: 2,
  });
  assert.equal(doc.subarray(0, 5).toString(), '%PDF-');
});
