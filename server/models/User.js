import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  password: { type: String, required: true, minlength: 6 },
  name: { type: String, trim: true },
}, { timestamps: true });

export default mongoose.models.User || mongoose.model('User', userSchema);
