import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/pricewise';

export async function connectDb() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✓ MongoDB connected');
  } catch (err) {
    console.warn('MongoDB not connected:', err.message);
    console.warn('Auth & price history will be disabled. Set MONGODB_URI to enable.');
  }
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}
