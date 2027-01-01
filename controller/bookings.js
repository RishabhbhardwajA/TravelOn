const Booking = require('../model/booking.js');
const { quote, day, iso, requireValue } = require('./rates');
const { notify } = require('./receipt');
const crypto = require('node:crypto');
const Listing = require('../model/listing.js');

// Check if Razorpay is configured
let razorpay = null;
if (Boolean(process.env.RAZORPAY_KEY_ID) !== Boolean(process.env.RAZORPAY_KEY_SECRET)) {
  throw Error('Both Razorpay credentials are required when payments are configured.');
}
if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  try {
    const Razorpay = require('razorpay');
    razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
    console.log('✅ Razorpay initialized successfully');
  } catch (err) {
    throw new Error('Razorpay initialization failed', { cause: err });
  }
} else {
  console.log('⚠️ Running in MOCK PAYMENT mode (Razorpay keys not found)');
}

// ============== RENDER BOOKING PAGE ==============
module.exports.renderBookingPage = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate listing ID
    if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
      req.flash('error', 'Invalid listing ID');
      return res.redirect('/listings');
    }

    const listing = await Listing.findById(id).populate('owner');
    if (!listing) {
      req.flash('error', 'Listing not found!');
      return res.redirect('/listings');
    }

    // Get already booked dates
    const existingBookings = await Booking.find({
      listing: id,
      status: { $in: ['confirmed', 'pending'] },
      checkOut: { $gte: new Date() },
    });

    const bookedDates = existingBookings.map((b) => ({
      from: b.checkIn.toISOString().split('T')[0],
      to: iso(+b.checkOut - day),
    }));

    res.render('listing/booking.ejs', {
      listing,
      bookedDates: bookedDates.concat(listing.blocked.map((d) => ({ from: d, to: d }))),
      mockMode: !razorpay,
    });
  } catch (err) {
    console.error('❌ renderBookingPage error:', err);
    req.flash('error', 'Something went wrong. Please try again.');
    res.redirect('/listings');
  }
};

module.exports.checkAvailability = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    const { reservedDates, ...summary } = await quote(listing, req.body);
    res.json({ available: true, ...summary });
  } catch (e) {
    res.json({
      available: false,
      error: e.status === 400 ? e.message : 'Could not check availability.',
    });
  }
};

module.exports.createOrder = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    requireValue(listing?.owner && !listing.owner.equals(req.user._id), 'Choose a different stay.');
    const summary = await quote(listing, req.body);
    requireValue(
      summary.totalPrice === req.body.totalPrice && summary.totalPrice > 0,
      'Price changed. Please refresh your quote.',
    );
    const amount = Math.round(summary.totalPrice * 100);
    await Booking.init();
    const booking = await Booking.create({
      ...summary,
      listing: listing._id,
      host: listing.owner,
      guest: req.user._id,
      holdUntil: razorpay ? undefined : new Date(Date.now() + 15 * 60000),
      stayTitle: listing.title,
      checkIn: req.body.checkIn,
      checkOut: req.body.checkOut,
      specialRequests: req.body.specialRequests,
      status: 'pending',
      payment: { mock: !razorpay },
    });
    let order;
    if (razorpay) {
      try {
        order = await razorpay.orders.create({
          amount,
          currency: 'INR',
          receipt: 'booking_' + booking._id,
        });
        booking.payment.razorpayOrderId = order.id;
        await booking.save();
      } catch (e) {
        await Booking.deleteOne({ _id: booking._id, status: 'pending' });
        throw e;
      }
    }
    res.json({
      success: true,
      bookingId: booking._id,
      amount,
      mockMode: !razorpay,
      orderId: order?.id,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (e) {
    res.json({
      success: false,
      message:
        e.code === 11000
          ? 'Those nights were just reserved.'
          : e.status === 400
            ? e.message
            : 'Could not create your booking.',
    });
  }
};

module.exports.verifyPayment = async (req, res) => {
  try {
    const { bookingId, razorpayPaymentId, razorpaySignature, mockPayment } = req.body;
    const match = { _id: bookingId, guest: req.user._id, status: 'pending' };
    const booking = await Booking.findOne(match);
    requireValue(booking, 'No pending booking found.');
    if (razorpay) {
      const order = booking.payment.razorpayOrderId;
      requireValue(
        order && !booking.payment.mock && typeof razorpayPaymentId === 'string',
        'Missing order.',
      );
      const expected = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(order + '|' + razorpayPaymentId)
        .digest();
      const signature = Buffer.from(String(razorpaySignature), 'hex');
      requireValue(
        signature.length === expected.length && crypto.timingSafeEqual(signature, expected),
        'Invalid payment signature.',
      );
      const paid = await razorpay.payments.fetch(razorpayPaymentId);
      requireValue(
        paid.order_id === order &&
          paid.status === 'captured' &&
          paid.currency === 'INR' &&
          paid.amount === Math.round(booking.totalPrice * 100),
        'Payment is not captured yet.',
      );
    } else requireValue(booking.payment.mock && mockPayment === true, 'Invalid test order.');
    const confirmed = await Booking.findOneAndUpdate(
      match,
      {
        $unset: { holdUntil: 1 },
        $set: {
          status: 'confirmed',
          'payment.status': 'success',
          'payment.razorpayPaymentId': razorpay ? razorpayPaymentId : 'mock_' + Date.now(),
        },
      },
      { new: true },
    );
    requireValue(confirmed, 'Order no longer pending.');
    notify(req.user, confirmed).catch(() =>
      console.error('Booking email delivery failed', confirmed.id),
    );
    req.flash('success', 'Booking confirmed. Your receipt is in My bookings.');
    res.json({ success: true, redirectUrl: '/bookings/my-bookings' });
  } catch (e) {
    res.json({ success: false, message: e.status === 400 ? e.message : 'Payment verification failed.' });
  }
};

// ============== MY BOOKINGS ==============
module.exports.renderMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ guest: req.user._id })
      .populate('listing')
      .populate('host')
      .sort({ createdAt: -1 });

    res.render('listing/my-bookings.ejs', { bookings });
  } catch (err) {
    console.error('❌ renderMyBookings error:', err);
    req.flash('error', 'Could not load your bookings');
    res.redirect('/listings');
  }
};

// ============== HOST DASHBOARD ==============
module.exports.renderHostDashboard = async (req, res) => {
  try {
    const bookings = await Booking.find({ host: req.user._id })
      .populate('listing')
      .populate('guest')
      .sort({ createdAt: -1 });

    res.render('listing/host-bookings.ejs', { bookings });
  } catch (err) {
    console.error('❌ renderHostDashboard error:', err);
    req.flash('error', 'Could not load host dashboard');
    res.redirect('/listings');
  }
};

// ============== CANCEL BOOKING ==============
module.exports.cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🚫 Cancel request for booking:', id);

    const booking = await Booking.findById(id);

    if (!booking) {
      return res.json({ success: false, message: 'Booking not found' });
    }

    // Check if user owns this booking
    if (booking.guest.toString() !== req.user._id.toString()) {
      return res.json({ success: false, message: 'Unauthorized' });
    }

    // Check if booking can be cancelled
    if (booking.status === 'cancelled') {
      return res.json({ success: false, message: 'Already cancelled' });
    }

    if (booking.status === 'completed' || booking.checkOut <= new Date())
      return res.json({ success: false, message: 'Stay already ended.' });
    const result = await Booking.updateOne(
      { _id: id, status: booking.status },
      { $set: { status: 'cancelled' }, $unset: { reservedDates: 1 } },
    );
    if (!result.modifiedCount)
      return res.json({ success: false, message: 'Booking changed. Refresh to continue.' });

    console.log('✅ Booking cancelled:', id);
    return res.json({ success: true, message: 'Booking cancelled successfully' });
  } catch (err) {
    console.error('❌ cancelBooking error:', err);
    return res.json({ success: false, message: 'Failed to cancel booking' });
  }
};
