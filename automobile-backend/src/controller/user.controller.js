const mongoose = require('mongoose');
const User = require('../model/user.model');
const userView = require('../view/user.view');
const { readQueryFilters, addSearchFilter } = require('./queryFilters');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isStrongPassword(password) {
  return (
    typeof password === 'string' &&
    password.length >= 8 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9\s]/.test(password)
  );
}

function isSuperAdmin(req) {
  return String(req.user?.role || '').trim().toLowerCase() === 'super admin';
}

function normalizeModules(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      seen.add(item.trim());
    }
  }
  return Array.from(seen);
}

async function listUsers(req, res) {
  try {
    const parsed = readQueryFilters(req, {
      search: {},
      role: {},
      status: { values: ['Active', 'Inactive'] },
    });
    if (parsed.error) return userView.sendError(res, 400, parsed.error);
    const { search, role, status } = parsed.values;
    const filter = {};
    if (role) filter.role = role;
    if (status) filter.status = status;
    addSearchFilter(
      filter,
      search,
      ['name', 'email', 'mobile', 'role', 'branch'],
      true,
    );
    const users = await User.find(filter).sort({ createdAt: -1 }).lean();
    return userView.sendUsersList(res, users);
  } catch (error) {
    console.error('List users error:', error);
    return userView.sendError(res, 500, 'Failed to fetch users from database.');
  }
}

async function createUser(req, res) {
  try {
    if (!isSuperAdmin(req)) {
      return userView.sendError(
        res,
        403,
        'Only Super Admin can create user accounts.',
      );
    }

    const name =
      typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';
    const mobile =
      typeof req.body?.mobile === 'string'
        ? req.body.mobile.replace(/\D/g, '')
        : '';
    const role =
      typeof req.body?.role === 'string' && req.body.role.trim()
        ? req.body.role.trim()
        : 'Service Manager';
    const branch =
      typeof req.body?.branch === 'string' && req.body.branch.trim()
        ? req.body.branch.trim()
        : 'Pune — Baner Hub';
    const status = req.body?.status === 'Inactive' ? 'Inactive' : 'Active';
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';
    const allowedModules = normalizeModules(req.body?.allowedModules);

    if (!name || name.length < 2) {
      return userView.sendError(
        res,
        400,
        'Full name must be at least 2 characters.',
      );
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      return userView.sendError(res, 400, 'Enter a valid work email address.');
    }
    if (mobile && !/^\d{10}$/.test(mobile)) {
      return userView.sendError(
        res,
        400,
        'Enter a valid 10-digit mobile number.',
      );
    }
    if (!isStrongPassword(password)) {
      return userView.sendError(
        res,
        400,
        'Password needs 8+ chars with upper, lower, number, and special character.',
      );
    }
    if (allowedModules.length === 0) {
      return userView.sendError(
        res,
        400,
        'Select at least one ERP module for this user.',
      );
    }

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return userView.sendError(
        res,
        409,
        `A user with email "${email}" already exists.`,
      );
    }

    const created = await User.create({
      name,
      email,
      mobile,
      password,
      role,
      branch,
      status,
      allowedModules,
    });

    return userView.sendUserSuccess(
      res,
      201,
      'User created successfully.',
      created,
    );
  } catch (error) {
    console.error('Create user error:', error);
    return userView.sendError(res, 500, 'Failed to create user.');
  }
}

async function updateUser(req, res) {
  try {
    if (!isSuperAdmin(req)) {
      return userView.sendError(
        res,
        403,
        'Only Super Admin can update user accounts.',
      );
    }

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return userView.sendError(res, 400, 'Invalid user id.');
    }

    const user = await User.findById(id).select('+password');
    if (!user) {
      return userView.sendError(res, 404, 'User not found.');
    }

    const name =
      typeof req.body?.name === 'string' ? req.body.name.trim() : user.name;
    const email =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : user.email;
    const mobile =
      typeof req.body?.mobile === 'string'
        ? req.body.mobile.replace(/\D/g, '')
        : user.mobile || '';
    const role =
      typeof req.body?.role === 'string' && req.body.role.trim()
        ? req.body.role.trim()
        : user.role;
    const branch =
      typeof req.body?.branch === 'string' && req.body.branch.trim()
        ? req.body.branch.trim()
        : user.branch;
    const status =
      req.body?.status === 'Inactive' || req.body?.status === 'Active'
        ? req.body.status
        : user.status;
    const allowedModules =
      req.body?.allowedModules !== undefined
        ? normalizeModules(req.body.allowedModules)
        : user.allowedModules;
    const nextPassword =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || name.length < 2) {
      return userView.sendError(
        res,
        400,
        'Full name must be at least 2 characters.',
      );
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      return userView.sendError(res, 400, 'Enter a valid work email address.');
    }
    if (mobile && !/^\d{10}$/.test(mobile)) {
      return userView.sendError(
        res,
        400,
        'Enter a valid 10-digit mobile number.',
      );
    }
    if (allowedModules.length === 0) {
      return userView.sendError(
        res,
        400,
        'Select at least one ERP module for this user.',
      );
    }
    if (nextPassword && !isStrongPassword(nextPassword)) {
      return userView.sendError(
        res,
        400,
        'Password needs 8+ chars with upper, lower, number, and special character.',
      );
    }

    const conflict = await User.findOne({
      email,
      _id: { $ne: id },
    }).lean();
    if (conflict) {
      return userView.sendError(
        res,
        409,
        `Another user with email "${email}" already exists.`,
      );
    }

    user.name = name;
    user.email = email;
    user.mobile = mobile;
    user.role = role;
    user.branch = branch;
    user.status = status;
    user.allowedModules = allowedModules;
    if (nextPassword) {
      user.password = nextPassword;
    }

    await user.save();

    return userView.sendUserSuccess(
      res,
      200,
      'User updated successfully.',
      user,
    );
  } catch (error) {
    console.error('Update user error:', error);
    return userView.sendError(res, 500, 'Failed to update user.');
  }
}

async function deleteUser(req, res) {
  try {
    if (!isSuperAdmin(req)) {
      return userView.sendError(
        res,
        403,
        'Only Super Admin can delete user accounts.',
      );
    }

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return userView.sendError(res, 400, 'Invalid user id.');
    }

    if (String(req.user?.userId || '') === String(id)) {
      return userView.sendError(
        res,
        400,
        'You cannot delete your own active account.',
      );
    }

    const deleted = await User.findByIdAndDelete(id).lean();
    if (!deleted) {
      return userView.sendError(res, 404, 'User not found.');
    }

    return userView.sendUserDeleted(res, id);
  } catch (error) {
    console.error('Delete user error:', error);
    return userView.sendError(res, 500, 'Failed to delete user.');
  }
}

module.exports = {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
};

