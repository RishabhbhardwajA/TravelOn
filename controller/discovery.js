const Listing = require('../model/listing');
const Booking = require('../model/booking');
const { dates, party, price, overlap, taxRate, requireValue } = require('./rates');
const options = {
  types: ['Villa', 'Apartment', 'Cottage', 'Hotel', 'House', 'Cabin', 'Other'],
  amenities: {
    'Wi-Fi': 'wifi',
    AC: 'snowflake',
    Pool: 'water',
    Parking: 'car',
    Kitchen: 'utensils',
    'Pet-friendly': 'paw',
    'Family-friendly': 'baby',
    Accessible: 'wheelchair',
    Breakfast: 'mug-hot',
  },
  sorts: {
    newest: 'Newest',
    low: 'Lowest price',
    high: 'Highest price',
    rating: 'Top rated',
    reviews: 'Most reviewed',
  },
  taxRate,
};
const fields = [
  'q',
  'category',
  'minPrice',
  'maxPrice',
  'checkIn',
  'checkOut',
  'adults',
  'children',
  'propertyType',
  'bedrooms',
  'bathrooms',
  'rating',
  'amenities',
  'sort',
  'bounds',
];
function filtersOf(query) {
  const filters = {};
  for (const key of fields) {
    let value = query[key];
    if (key === 'amenities' && Array.isArray(value)) value = value.join(',');
    if (typeof value === 'string' && value.trim()) filters[key] = value.trim().slice(0, 200);
  }
  return filters;
}
function publicStay(s, nights) {
  const trip = nights.length ? price(s, nights) : null;
  return {
    _id: s._id,
    title: s.title,
    location: s.location,
    country: s.country,
    category: s.category,
    image: { url: s.image.url },
    photos: (s.photos || []).map((p) => ({ url: p.url, room: p.room })),
    price: s.price,
    avgRating: s.score ? Number(s.score).toFixed(1) : 0,
    reviewCount: s.reviewCount,
    latitude: s.latitude,
    longitude: s.longitude,
    capacity: s.capacity,
    amenities: s.amenities || [],
    bedrooms: s.bedrooms,
    bathrooms: s.bathrooms,
    propertyType: s.propertyType,
    trip,
  };
}
const ratings = [
  {
    $lookup: {
      from: 'reviews',
      localField: 'review',
      foreignField: '_id',
      as: 'ratings',
      pipeline: [{ $project: { rating: 1 } }],
    },
  },
  { $set: { score: { $ifNull: [{ $avg: '$ratings.rating' }, 0] }, reviewCount: { $size: '$ratings' } } },
  { $unset: ['review', 'ratings'] },
];
// Apply the same Saturday/Sunday and date-override precedence before pagination.
function searchPrice(nights) {
  if (!nights.length) return '$price';
  const weekends = nights.filter((n) => [0, 6].includes(new Date(n).getUTCDay()));
  const weekendRate = { $ifNull: ['$weekendPrice', '$price'] };
  const adjustment = {
    $sum: {
      $map: {
        input: {
          $filter: {
            input: { $ifNull: ['$specialRates', []] },
            as: 'r',
            cond: { $in: ['$$r.date', nights] },
          },
        },
        as: 'r',
        in: {
          $subtract: ['$$r.price', { $cond: [{ $in: ['$$r.date', weekends] }, weekendRate, '$price'] }],
        },
      },
    },
  };
  return {
    $add: [
      { $multiply: [nights.length - weekends.length, '$price'] },
      { $multiply: [weekends.length, weekendRate] },
      adjustment,
      { $ifNull: ['$cleaningFee', 0] },
    ],
  };
}
async function search(input) {
  const filters = filtersOf(input),
    q = {};
  const { checkIn, checkOut, category, propertyType, amenities, bounds } = filters;
  const nights = checkIn || checkOut ? dates(checkIn, checkOut) : [];
  if (filters.q) {
    const term = filters.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    q.$or = ['title', 'location', 'country', 'category'].map((k) => ({
      [k]: { $regex: term, $options: 'i' },
    }));
  }
  if (category) q.category = category;
  if (propertyType) q.propertyType = propertyType;
  if (amenities) q.amenities = { $all: amenities.split(',') };
  for (const key of ['bedrooms', 'bathrooms', 'rating', 'minPrice', 'maxPrice'])
    if (filters[key])
      requireValue(Number.isFinite(+filters[key]) && +filters[key] >= 0, 'Invalid number in filters.');
  for (const key of ['bedrooms', 'bathrooms']) if (filters[key]) q[key] = { $gte: +filters[key] };
  if (filters.minPrice || filters.maxPrice) {
    q.price = {};
    if (filters.minPrice) q.price.$gte = +filters.minPrice;
    if (filters.maxPrice) q.price.$lte = +filters.maxPrice;
  }
  if (filters.adults || filters.children) {
    const { adults, children } = party(filters);
    q.capacity = { $gte: adults + children };
  }
  if (nights.length) {
    q._id = { $nin: await Booking.distinct('listing', overlap(checkIn, checkOut)) };
    q.blocked = { $nin: nights };
  }
  if (bounds) {
    const [south, west, north, east] = bounds.split(',').map(Number);
    requireValue([south, west, north, east].every(Number.isFinite), 'Invalid map bounds.');
    q.latitude = { $gte: south, $lte: north };
    q.longitude = { $gte: west, $lte: east };
  }
  const order = {
    low: { searchPrice: 1 },
    high: { searchPrice: -1 },
    rating: { score: -1, reviewCount: -1 },
    reviews: { reviewCount: -1 },
  };
  const sort = { ...(Object.hasOwn(order, filters.sort) ? order[filters.sort] : {}), _id: -1 };
  const page = Math.min(100000, Math.max(parseInt(input.page) || 1, 1));
  const [result] = await Listing.aggregate([
    { $match: q },
    { $set: { searchPrice: searchPrice(nights) } },
    ...ratings,
    { $match: { score: { $gte: +filters.rating || 0 } } },
    { $sort: sort },
    {
      $facet: {
        list: [{ $skip: (page - 1) * 12 }, { $limit: 12 }],
        count: [{ $count: 'n' }],
        pins: [
          { $match: { latitude: { $type: 'number' }, longitude: { $type: 'number' } } },
          { $limit: 500 },
          {
            $project: { title: 1, price: 1, searchPrice: 1, latitude: 1, longitude: 1, 'image.url': 1 },
          },
        ],
      },
    },
  ]);
  const totalListings = result.count[0]?.n || 0;
  return {
    list: result.list.map((s) => publicStay(s, nights)),
    filters,
    pins: result.pins.map((pin) => ({
      ...pin,
      price: nights.length ? pin.searchPrice * (1 + taxRate / 100) : pin.price,
    })),
    totalListings,
    hasMore: totalListings > page * 12,
  };
}
module.exports = { options, search, publicStay, ratings };
