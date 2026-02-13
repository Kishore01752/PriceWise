import mongoose from 'mongoose';

const priceEntrySchema = new mongoose.Schema({
  store: String,
  price: String,
  numericPrice: Number,
  url: String,
}, { _id: false });

const priceHistorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  productName: { type: String, required: true },
  productImage: { type: String, default: '' },
  productKey: { type: String, required: true }, // normalized key for grouping (name slug)
  offers: [priceEntrySchema],
  bestPrice: String,
  timestamp: { type: Number, required: true },
}, { timestamps: true });

priceHistorySchema.index({ userId: 1, productKey: 1, timestamp: -1 });

export default mongoose.models.PriceHistory || mongoose.model('PriceHistory', priceHistorySchema);
