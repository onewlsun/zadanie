import bcrypt from "bcryptjs";

export async function hashPassword(password) {
  if (typeof password !== "string" || password.length < 12) {
    const error = new Error("Password must contain at least 12 characters");
    error.statusCode = 400;
    throw error;
  }

  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}
