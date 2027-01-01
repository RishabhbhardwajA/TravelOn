const Booking = require('../model/booking');
const day = 86400000;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
const today = () => iso(Date.now());
const taxRate = Number(process.env.TRAVEL_TAX_PERCENT || 0);
if (!(taxRate >= 0 && taxRate <= 100)) throw Error('Invalid TRAVEL_TAX_PERCENT');
const requireValue = (condition, message) => {
  if (!condition) throw Object.assign(Error(message), { status: 400 });
};
function dates(start, end) {
  for (const d of [start, end])
    requireValue(
      typeof d === 'string' &&
        /^\d{4}-\d\d-\d\d$/.test(d) &&
        Number.isFinite(Date.parse(d)) &&
        iso(d) === d,
      'Choose valid dates.',
    );
  requireValue(
    start >= today() && end > start && (Date.parse(end) - Date.parse(start)) / day <= 365,
    'Choose 1–365 nights, starting today or later.',
  );
  return Array.from({ length: (Date.parse(end) - Date.parse(start)) / day }, (_, i) =>
    iso(Date.parse(start) + day * i),
  );
}
function party(data = {}) {
  const adults = Number(data.adults ?? 1),
    children = Number(data.children ?? 0);
  requireValue(
    Number.isInteger(adults) &&
      Number.isInteger(children) &&
      adults >= 1 &&
      children >= 0 &&
      adults + children <= 50,
    'Choose between 1 and 50 guests.',
  );
  return { adults, children };
}
function price(stay, nights, code = '') {
  const coupon = String(code).trim().toUpperCase();
  const percent = Number(process.env.TRAVEL_DISCOUNT_PERCENT);
  if (coupon)
    requireValue(
      process.env.TRAVEL_COUPON &&
        coupon === process.env.TRAVEL_COUPON.toUpperCase() &&
        percent > 0 &&
        percent < 100,
      'This coupon is not valid.',
    );
  const round = (x) => Math.round(x * 100) / 100;
  const rates = nights.map(
    (date) =>
      stay.specialRates?.find((r) => r.date === date)?.price ??
      ([0, 6].includes(new Date(date).getUTCDay()) && stay.weekendPrice != null
        ? stay.weekendPrice
        : stay.price),
  );
  const subtotal = round(rates.reduce((a, b) => a + b, 0)),
    cleaning = stay.cleaningFee || 0;
  const discount = coupon ? round((subtotal * percent) / 100) : 0;
  const tax = round(((subtotal + cleaning - discount) * taxRate) / 100);
  return {
    subtotal,
    cleaning,
    discount,
    tax,
    totalPrice: round(subtotal + cleaning - discount + tax),
    coupon,
  };
}
function overlap(start, end) {
  return {
    status: { $in: ['pending', 'confirmed'] },
    checkIn: { $lt: new Date(end) },
    checkOut: { $gt: new Date(start) },
  };
}
async function quote(stay, data) {
  requireValue(stay, 'Stay not found.');
  const nights = dates(data.checkIn, data.checkOut),
    guests = party(data.guests);
  requireValue(
    !stay.capacity || guests.adults + guests.children <= stay.capacity,
    'This property cannot accommodate that many guests.',
  );
  const unavailable =
    nights.some((d) => stay.blocked?.includes(d)) ||
    (await Booking.exists({ listing: stay._id, ...overlap(data.checkIn, data.checkOut) }));
  requireValue(!unavailable, 'These nights are unavailable. Try another date.');
  return { ...price(stay, nights, data.coupon), guests, nights: nights.length, reservedDates: nights };
}
module.exports = { dates, party, price, overlap, quote, iso, today, taxRate, day, requireValue };
