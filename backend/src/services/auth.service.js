import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "../config/env.js";
import { HttpError } from "../middleware/error.js";
import * as User from "../models/user.model.js";

const BCRYPT_ROUNDS = 12;

const signToken = (userId) =>
  jwt.sign({ sub: userId }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });

export const register = async ({
  businessName,
  ownerName,
  email,
  phone,
  password,
}) => {
  if (await User.findByEmail(email)) {
    throw new HttpError(409, "An account with that email already exists");
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({
    businessName,
    ownerName,
    email,
    phone,
    passwordHash,
  });

  return { user: User.toPublic(user), token: signToken(user.id) };
};

export const login = async ({ email, password }) => {
  const user = await User.findByEmail(email);

  // Same message for "no such user" and "wrong password" so attackers can't tell which
  const valid = user && (await bcrypt.compare(password, user.password_hash));
  if (!valid) {
    throw new HttpError(401, "Invalid email or password");
  }

  return { user: User.toPublic(user), token: signToken(user.id) };
};

export const getMe = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new HttpError(401, "Account no longer exists");
  }
  return User.toPublic(user);
};

export const updateProfile = async (
  userId,
  { businessName, ownerName, phone },
) => {
  const user = await User.updateProfile(userId, {
    businessName,
    ownerName,
    phone: phone || null,
  });
  if (!user) throw new HttpError(401, "Account no longer exists");
  return User.toPublic(user);
};

export const changePassword = async (
  userId,
  { currentPassword, newPassword },
) => {
  const user = await User.findById(userId);
  if (!user) throw new HttpError(401, "Account no longer exists");

  // 400, not 401: the frontend treats a 401 as "your session expired" and signs you out
  if (!(await bcrypt.compare(currentPassword, user.password_hash))) {
    throw new HttpError(400, "Current password is incorrect");
  }

  await User.updatePasswordHash(
    userId,
    await bcrypt.hash(newPassword, BCRYPT_ROUNDS),
  );
};