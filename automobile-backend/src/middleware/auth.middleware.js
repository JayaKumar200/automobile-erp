const jwt = require('jsonwebtoken');
const TokenBlacklist = require('../model/tokenBlacklist.model');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'autopulse_erp_dev_jwt_secret_2026';
}

function extractBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

async function authenticateToken(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Missing Bearer token.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired authentication token.',
      });
    }

    const revoked = await TokenBlacklist.findOne({ token }).lean();
    if (revoked) {
      return res.status(401).json({
        success: false,
        message: 'Session has been logged out. Please sign in again.',
      });
    }

    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };
    return next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to verify authentication session.',
    });
  }
}

module.exports = {
  authenticateToken,
};
