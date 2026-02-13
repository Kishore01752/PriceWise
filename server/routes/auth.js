import { signToken } from '../middleware/auth.js';
import { isDbConnected } from '../db.js';
import User from '../models/User.js';
import * as memoryStore from '../store/memoryStore.js';

export const signupHandler = async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const em = email.trim().toLowerCase();

  try {
    if (isDbConnected()) {
      const existing = await User.findOne({ email: em });
      if (existing) return res.status(400).json({ error: 'Email already registered' });
      const hash = await memoryStore.hashPassword(password);
      const user = await User.create({ email: em, password: hash, name: name?.trim() || '' });
      const token = signToken(user._id.toString());
      return res.json({ token, user: { id: user._id, email: user.email, name: user.name } });
    }

    const existing = await memoryStore.findUserByEmail(em);
    if (existing) return res.status(400).json({ error: 'Email already registered' });
    const hash = await memoryStore.hashPassword(password);
    const user = await memoryStore.createUser(em, hash, name?.trim());
    const token = signToken(user.id);
    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Signup failed' });
  }
};

export const loginHandler = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const em = email.trim().toLowerCase();

  try {
    if (isDbConnected()) {
      const user = await User.findOne({ email: em });
      if (!user) return res.status(401).json({ error: 'Invalid email or password' });
      const match = await memoryStore.comparePassword(password, user.password);
      if (!match) return res.status(401).json({ error: 'Invalid email or password' });
      const token = signToken(user._id.toString());
      return res.json({ token, user: { id: user._id, email: user.email, name: user.name } });
    }

    const user = await memoryStore.findUserByEmail(em);
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });
    const match = await memoryStore.comparePassword(password, user.password);
    if (!match) return res.status(401).json({ error: 'Invalid email or password' });
    const token = signToken(user.id);
    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
};
