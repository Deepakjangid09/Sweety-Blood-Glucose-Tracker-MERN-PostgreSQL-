import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { validateLoginInput, validateRegisterInput } from '../utils/validation.js';

const SALT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

function toPublicUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.created_at,
  };
}

export async function registerUser(db, input) {
  const { valid, errors, sanitized } = validateRegisterInput(input);
  if (!valid) {
    const firstError = Object.values(errors)[0];
    throw new AppError(firstError, 400, { errors });
  }

  const existing = await db.query(
    'SELECT id FROM users WHERE email = $1',
    [sanitized.email]
  );
  if (existing.rows.length > 0) {
    throw new AppError('An account with this email already exists.', 409, {
      field: 'email',
    });
  }

  const passwordHash = await bcrypt.hash(sanitized.password, SALT_ROUNDS);

  const result = await db.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, created_at`,
    [sanitized.name, sanitized.email, passwordHash]
  );

  const user = toPublicUser(result.rows[0]);
  const token = signToken(user);

  return { user, token };
}

export async function loginUser(db, input) {
  const { valid, errors, sanitized } = validateLoginInput(input);
  if (!valid) {
    const firstError = Object.values(errors)[0];
    throw new AppError(firstError, 400, { errors });
  }

  const result = await db.query(
    `SELECT id, name, email, password_hash, created_at
     FROM users
     WHERE email = $1`,
    [sanitized.email]
  );

  if (result.rows.length === 0) {
    throw new AppError('Invalid email or password.', 401);
  }

  const userRow = result.rows[0];
  const passwordMatches = await bcrypt.compare(
    sanitized.password,
    userRow.password_hash
  );

  if (!passwordMatches) {
    throw new AppError('Invalid email or password.', 401);
  }

  const user = toPublicUser(userRow);
  const token = signToken(user);

  return { user, token };
}

export async function getCurrentUser(db, userId) {
  const result = await db.query(
    'SELECT id, name, email, created_at FROM users WHERE id = $1',
    [userId]
  );
  if (result.rows.length === 0) {
    throw new AppError('User not found.', 404);
  }
  return toPublicUser(result.rows[0]);
}
