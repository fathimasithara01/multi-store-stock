const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return next(new ApiError(401, 'Missing or malformed Authorization header'));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // A token is only valid if its embedded tokenVersion still matches
    // the user's current one - logging out bumps the stored version,
    // which immediately invalidates every token issued before that.
    const user = await User.findById(payload.sub).select('tokenVersion role email');
    if (!user || user.tokenVersion !== payload.tokenVersion) {
      return next(new ApiError(401, 'Token has been invalidated, please log in again'));
    }

    req.user = { id: payload.sub, role: user.role, email: user.email };
    next();
  } catch (err) {
    next(new ApiError(401, 'Invalid or expired token'));
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new ApiError(403, 'Admin role required'));
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
