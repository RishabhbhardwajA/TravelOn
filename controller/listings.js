const Listing = require('../model/listing.js');
const User = require('../model/user.js');
const CATEGORIES = [
  'Trending',
  'Rooms',
  'Iconic',
  'Mountains',
  'Castles',
  'Pools',
  'Camping',
  'Farms',
  'Arctic',
  'Domes',
  'Boats',
];
const { search } = require('./discovery');
const { Alert } = require('../model/travel');
const uploads = (req) =>
  req.files.map((file, i) => ({
    url: file.path,
    filename: file.filename,
    room:
      String(req.body.rooms || '')
        .split(',')
        [i]?.trim()
        .slice(0, 45) || 'Property',
  }));

module.exports.listingsRoute = async (req, res) => {
  try {
    const results = await search({ ...req.query, page: 1 });
    res.render('listing/index.ejs', {
      ...results,
      isExplore: true,
      categories: CATEGORIES,
      userWishlist: (req.user?.wishlist || []).map(String),
    });
  } catch (error) {
    if (error.status !== 400) throw error;
    req.flash('error', error.message);
    res.redirect('/listings');
  }
};

module.exports.listingsAPI = async (req, res) => {
  const { list, hasMore, totalListings } = await search(req.query);
  res.json({
    success: true,
    listings: list,
    hasMore,
    totalListings,
    userWishlist: (req.user?.wishlist || []).map(String),
  });
};

module.exports.newListing = (req, res) => {
  res.render('listing/new.ejs', { category: CATEGORIES });
};

module.exports.createListing = async (req, res, next) => {
  try {
    // Check if file was uploaded
    if (!req.files?.length) {
      req.flash('error', 'Please upload an image');
      return res.redirect('/listings/new');
    }

    const photos = uploads(req);

    const newListing = new Listing(req.body.listing);
    newListing.owner = req.user._id;
    newListing.image = photos[0];
    newListing.photos = photos;

    await newListing.save();

    req.flash('success', 'New Listing Created!');
    res.redirect('/listings');
  } catch (err) {
    console.error('Create listing error:', err);
    next(err);
  }
};

module.exports.editRoute = async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  if (!listing) {
    req.flash('error', 'Listing does not exist!');
    return res.redirect('/listings');
  }
  let originalImage = listing.image.url;
  originalImage = originalImage.replace('/upload', '/upload/w_250');
  res.render('listing/edit.ejs', { listing, originalImage, category: CATEGORIES });
};

module.exports.updateRoute = async (req, res) => {
  const { id } = req.params;
  const fields = { ...req.body.listing };
  if (req.files?.length) {
    fields.photos = uploads(req);
    fields.image = fields.photos[0];
  }
  const before = await Listing.findOneAndUpdate(
    { _id: id, owner: req.user._id },
    { $set: fields },
    { runValidators: true },
  );
  if (!before) return res.sendStatus(404);
  if (fields.price < before.price) {
    await Alert.updateMany(
      { stay: id, price: { $gt: fields.price } },
      [{ $set: { previous: '$price', price: fields.price, unread: true } }],
      { updatePipeline: true },
    );
  }
  req.flash('success', 'Stay updated');
  res.redirect('/listings/' + id);
};

module.exports.showListings = async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id)
    .populate({
      path: 'review',
      populate: { path: 'author' },
    })
    .populate('owner');
  if (!listing) {
    req.flash('error', 'Listing doesnt exist');
    return res.redirect('/listings');
  }

  // Calculate average rating
  let avgRating = 0;
  if (listing.review && listing.review.length > 0) {
    const totalRating = listing.review.reduce((sum, r) => sum + (r.rating || 0), 0);
    avgRating = (totalRating / listing.review.length).toFixed(1);
  }

  // Check if in wishlist
  let isWishlisted = false;
  if (req.user) {
    const user = await User.findById(req.user._id);
    isWishlisted = user.wishlist.some((item) => item.toString() === id);
  }

  res.render('listing/show.ejs', {
    listing,
    avgRating,
    isWishlisted,
    watching: !!(req.user && (await Alert.exists({ user: req.user._id, stay: id }))),
  });
};

module.exports.deleteRoute = async (req, res) => {
  const { id } = req.params;
  await Listing.findByIdAndDelete(id);
  req.flash('success', 'Deleted successfully');
  res.redirect('/listings');
};

// Wishlist toggle
module.exports.toggleWishlist = async (req, res) => {
  try {
    // 1) User login check
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Login required' });
    }

    const { id } = req.params;

    // 2) User find
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // 3) Agar wishlist undefined hai to array bana do
    if (!Array.isArray(user.wishlist)) {
      user.wishlist = [];
    }

    const listId = id.toString();
    const index = user.wishlist.findIndex((item) => item.toString() === listId);

    let action;
    if (index === -1) {
      // add
      user.wishlist.push(id);
      action = 'added';
    } else {
      // remove
      user.wishlist.pull(id);
      action = 'removed';
    }

    await user.save();

    return res.json({
      success: true,
      action,
      wishlistCount: user.wishlist.length,
    });
  } catch (err) {
    console.error('toggleWishlist error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get wishlist page
module.exports.getWishlist = async (req, res) => {
  const user = await User.findById(req.user._id).populate('wishlist');
  res.render('listing/wishlist.ejs', { wishlist: user.wishlist, category: CATEGORIES });
};
