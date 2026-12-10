const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const TokenBlacklist = require('../model/tokenBlacklist.model');

let ioInstance = null;

function getJwtSecret() {
  return process.env.JWT_SECRET || 'autopulse_erp_dev_jwt_secret_2026';
}

function normalizeRoleRoom(role) {
  return `role:${String(role || '').trim().toLowerCase()}`;
}

function initSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const authToken =
        socket.handshake.auth?.token ||
        (typeof socket.handshake.headers?.authorization === 'string' &&
        socket.handshake.headers.authorization.startsWith('Bearer ')
          ? socket.handshake.headers.authorization.slice(7).trim()
          : '');

      if (!authToken) {
        return next(new Error('Authentication token required.'));
      }

      let decoded;
      try {
        decoded = jwt.verify(authToken, getJwtSecret());
      } catch {
        return next(new Error('Invalid or expired authentication token.'));
      }

      const revoked = await TokenBlacklist.findOne({ token: authToken }).lean();
      if (revoked) {
        return next(new Error('Session has been logged out.'));
      }

      socket.user = {
        userId: decoded.userId,
        email: decoded.email,
        role: decoded.role,
      };
      return next();
    } catch (error) {
      return next(error);
    }
  });

  ioInstance.on('connection', (socket) => {
    const userId = socket.user?.userId;
    const roleRoom = normalizeRoleRoom(socket.user?.role);

    socket.join('all');
    if (userId) socket.join(`user:${userId}`);
    if (socket.user?.role) socket.join(roleRoom);
  });

  return ioInstance;
}

function getIO() {
  return ioInstance;
}

function emitToTargets(targetRoles, eventName, payload) {
  if (!ioInstance) return;
  if (Array.isArray(targetRoles) && targetRoles.length > 0) {
    let emitter = ioInstance;
    for (const role of targetRoles) {
      emitter = emitter.to(normalizeRoleRoom(role));
    }
    emitter.emit(eventName, payload);
    return;
  }
  ioInstance.to('all').emit(eventName, payload);
}

module.exports = {
  initSocketServer,
  getIO,
  emitToTargets,
};
