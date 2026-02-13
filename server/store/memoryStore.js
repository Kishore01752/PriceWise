import bcrypt from 'bcryptjs';

const users = new Map();
let idCounter = 1;

export async function findUserByEmail(email) {
  return users.get(email.toLowerCase()) || null;
}

export async function createUser(email, passwordHash, name) {
  const id = String(idCounter++);
  const user = {
    _id: id,
    id,
    email: email.toLowerCase(),
    password: passwordHash,
    name: name || '',
  };
  users.set(user.email, user);
  return user;
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}
