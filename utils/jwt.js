import jwt from 'jsonwebtoken';

// Configure the JWT when the user signs in
const JWT_SECRET = process.env.JWT_SECRET;

// Function to sign the JWT
export function signAuthToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '1d' });
}

// Function to verify the JWT
export function verifyAuthToken(token) {
  return jwt.verify(token, JWT_SECRET);
}