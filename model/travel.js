const { Schema, model } = require('mongoose');
const user = { type: Schema.Types.ObjectId, ref: 'User' };
const stay = { type: Schema.Types.ObjectId, ref: 'Listing' };
exports.Board = model(
  'Board',
  new Schema(
    {
      name: String,
      owner: user,
      members: [user],
      invite: String,
      stays: [stay],
      votes: [{ stay, user }],
      notes: [{ stay, user, text: String, at: { type: Date, default: Date.now } }],
    },
    { timestamps: true },
  ),
);
exports.Message = model(
  'Message',
  new Schema(
    {
      from: user,
      to: user,
      stay,
      body: String,
      read: { type: Boolean, default: false },
    },
    { timestamps: true },
  )
    .index({ to: 1, read: 1 })
    .index({ stay: 1, createdAt: -1 }),
);
exports.Alert = model(
  'Alert',
  new Schema({
    user,
    stay,
    price: Number,
    previous: Number,
    unread: Boolean,
  }).index({ user: 1, stay: 1 }, { unique: true }),
);
