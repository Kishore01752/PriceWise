import mongoose from 'mongoose';
import PriceHistory from '../models/PriceHistory.js';
import { authMiddleware } from '../middleware/auth.js';
import { isDbConnected } from '../db.js';

function productKey(name) {
  return (name || '').toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').slice(0, 80) || 'product';
}

export const savePriceHandler = async (req, res) => {
  if (!isDbConnected() || !req.userId) {
    return res.json({ saved: false });
  }

  const { name, image, offers, bestPrice } = req.body;
  if (!name || !offers?.length) {
    return res.status(400).json({ error: 'Product name and offers required' });
  }

  try {
    await PriceHistory.create({
      userId: req.userId,
      productName: name,
      productImage: image || '',
      productKey: productKey(name),
      offers: offers.map((o) => ({
        store: o.website,
        price: o.price,
        numericPrice: o.numericPrice,
        url: o.url,
      })),
      bestPrice: bestPrice || offers[0]?.price,
      timestamp: Date.now(),
    });
    res.json({ saved: true });
  } catch (err) {
    console.error('Save price error:', err);
    res.status(500).json({ error: 'Failed to save price history' });
  }
};

export const getHistoryHandler = async (req, res) => {
  if (!isDbConnected() || !req.userId) {
    return res.json({ history: [] });
  }

  const { productName } = req.query;
  const key = productKey(productName || '');

  try {
    const docs = await PriceHistory.find({
      userId: req.userId,
      productKey: key,
    })
      .sort({ timestamp: -1 })
      .limit(30)
      .lean();

    const history = docs.map((d) => ({
      date: new Date(d.timestamp).toLocaleDateString(),
      timestamp: d.timestamp,
      bestPrice: d.bestPrice,
      offers: d.offers,
    }));

    res.json({ history });
  } catch (err) {
    console.error('Get history error:', err);
    res.status(500).json({ error: 'Failed to get price history' });
  }
};

export const getProductsHandler = async (req, res) => {
  if (!isDbConnected() || !req.userId) {
    return res.json({ products: [] });
  }

  try {
    const docs = await PriceHistory.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(req.userId) } },
      { $group: { _id: '$productKey', productName: { $first: '$productName' } } },
      { $sort: { productName: 1 } },
    ]);
    const products = docs.map((d) => ({ productKey: d._id, productName: d.productName }));
    res.json({ products });
  } catch (err) {
    console.error('Get products error:', err);
    res.status(500).json({ error: 'Failed to get tracked products' });
  }
};

export const priceHistoryRoutes = (router) => {
  router.post('/price-history', authMiddleware, async (req, res, next) => {
    try {
      await savePriceHandler(req, res);
    } catch (e) {
      next(e);
    }
  });
  router.get('/price-history/products', authMiddleware, async (req, res, next) => {
    try {
      await getProductsHandler(req, res);
    } catch (e) {
      next(e);
    }
  });
  router.get('/price-history', authMiddleware, async (req, res, next) => {
    try {
      await getHistoryHandler(req, res);
    } catch (e) {
      next(e);
    }
  });
};
