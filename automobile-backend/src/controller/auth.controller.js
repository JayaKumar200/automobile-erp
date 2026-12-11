const jwt = require('jsonwebtoken');
const User = require('../model/user.model');
const TokenBlacklist = require('../model/tokenBlacklist.model');
const authView = require('../view/auth.view');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getJwtSecret() {
  return process.env.JWT_SECRET || 'autopulse_erp_dev_jwt_secret_2026';
}

function extractBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.body && typeof req.body.token === 'string') {
    return req.body.token.trim();
  }
  return '';
}

async function login(req, res) {
  try {
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !EMAIL_REGEX.test(email)) {
      return authView.sendError(res, 400, 'A valid email address is required.');
    }
    if (!password) {
      return authView.sendError(res, 400, 'Password is required.');
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return authView.sendError(res, 401, 'Invalid email or password.');
    }

    if (user.status !== 'Active') {
      return authView.sendError(
        res,
        403,
        'Account is inactive. Please contact your Super Admin.',
      );
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return authView.sendError(res, 401, 'Invalid email or password.');
    }

    const token = jwt.sign(
      {
        userId: user._id.toString(),
        email: user.email,
        role: user.role,
      },
      getJwtSecret(),
      {
        expiresIn: process.env.JWT_EXPIRES_IN || '1d',
      },
    );

    return authView.sendLoginSuccess(res, { token, user });
  } catch (error) {
    console.error('Login error:', error);
    return authView.sendError(res, 500, 'Internal server error during login.');
  }
}

async function logout(req, res) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return authView.sendError(
        res,
        401,
        'Authorization token is required to logout.',
      );
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch {
      return authView.sendError(res, 401, 'Invalid or expired token.');
    }

    const alreadyRevoked = await TokenBlacklist.findOne({ token }).lean();
    if (!alreadyRevoked) {
      const expiresAt = decoded.exp
        ? new Date(decoded.exp * 1000)
        : new Date(Date.now() + 24 * 60 * 60 * 1000);

      await TokenBlacklist.create({
        token,
        userId: decoded.userId,
        expiresAt,
      });
    }

    return authView.sendLogoutSuccess(res);
  } catch (error) {
    console.error('Logout error:', error);
    return authView.sendError(res, 500, 'Internal server error during logout.');
  }
}

async function me(req, res) {
  try {
    const user = await User.findById(req.user?.userId).lean();
    if (!user) {
      return authView.sendError(res, 404, 'Authenticated user not found.');
    }
    return authView.sendMeSuccess(res, user);
  } catch (error) {
    console.error('Get current user error:', error);
    return authView.sendError(res, 500, 'Failed to fetch current user.');
  }
}

module.exports = {
  login,
  logout,
  me,
};
