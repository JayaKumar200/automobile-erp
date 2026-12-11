const mongoose = require('mongoose');
const Role = require('../model/role.model');
const roleView = require('../view/role.view');
const { readQueryFilters, addSearchFilter } = require('./queryFilters');

const DEFAULT_SYSTEM_ROLES = [
  {
    code: 'ROL-01',
    name: 'Super Admin',
    description:
      'Full administrative access across Automobile ERP modules (excluding Inventory Manager Incoming Stock).',
    isDefault: true,
    modules: [
      'dashboard',
      'crm',
      'customers',
      'appointments',
      'vehicles',
      'job-cards',
      'inventory',
      'stock-transfer',
      'vehicle-sales',
      'invoices',
      'users',
      'roles',
      'attendance',
      'notifications',
      'settings',
    ],
    createdAtLabel: 'System Default',
  },
  {
    code: 'ROL-02',
    name: 'Inventory Manager',
    description:
      'Manages spare parts inventory stock levels, incoming stock, and stock notifications.',
    isDefault: true,
    modules: ['inventory', 'incoming-stock', 'attendance', 'notifications'],
    createdAtLabel: 'System Default',
  },
  {
    code: 'ROL-03',
    name: 'Accountant',
    description:
      'Handles invoices & billing, CRM leads, customer records, vehicles, attendance, and alerts.',
    isDefault: true,
    modules: [
      'invoices',
      'crm',
      'customers',
      'appointments',
      'vehicles',
      'attendance',
      'notifications',
    ],
    createdAtLabel: 'System Default',
  },
  {
    code: 'ROL-04',
    name: 'Service Manager',
    description:
      'Oversees vehicle management, workshop job cards, and service notifications.',
    isDefault: true,
    modules: ['vehicles', 'appointments', 'job-cards', 'attendance', 'notifications'],
    createdAtLabel: 'System Default',
  },
];

async function ensureDefaultRoles() {
  for (const def of DEFAULT_SYSTEM_ROLES) {
    const existing = await Role.findOne({ name: def.name }).lean();
    if (!existing) {
      await Role.create(def);
    }
  }
}

async function listRoles(req, res) {
  try {
    const parsed = readQueryFilters(req, { search: {} });
    if (parsed.error) return roleView.sendError(res, 400, parsed.error);
    await ensureDefaultRoles();
    const filter = {};
    addSearchFilter(filter, parsed.values.search, [
      'name',
      'description',
      'code',
    ], true);
    const roles = await Role.find(filter)
      .sort({ isDefault: -1, createdAt: 1 })
      .lean();
    return roleView.sendRolesList(res, roles);
  } catch (error) {
    console.error('List roles error:', error);
    return roleView.sendError(res, 500, 'Failed to load roles.');
  }
}

async function createRole(req, res) {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const description =
      typeof req.body?.description === 'string'
        ? req.body.description.trim()
        : '';
    const modules = Array.isArray(req.body?.modules)
      ? Array.from(
          new Set(
            req.body.modules.filter(
              (m) => typeof m === 'string' && m.trim().length > 0,
            ),
          ),
        )
      : [];

    if (!name || name.length < 2) {
      return roleView.sendError(res, 400, 'Role name must be at least 2 characters.');
    }
    if (modules.length === 0) {
      return roleView.sendError(
        res,
        400,
        'Select at least one module for this role.',
      );
    }

    const conflict = await Role.findOne({
      name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    }).lean();
    if (conflict) {
      return roleView.sendError(res, 409, `Role "${name}" already exists.`);
    }

    const created = await Role.create({
      name,
      description,
      isDefault: false,
      modules,
      createdAtLabel: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    });

    return roleView.sendRoleSuccess(
      res,
      201,
      'Custom role created successfully.',
      created,
    );
  } catch (error) {
    console.error('Create role error:', error);
    return roleView.sendError(res, 500, 'Failed to create role.');
  }
}

async function updateRole(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return roleView.sendError(res, 400, 'Invalid role id.');
    }

    const role = await Role.findById(id);
    if (!role) {
      return roleView.sendError(res, 404, 'Role not found.');
    }
    if (role.isDefault) {
      return roleView.sendError(
        res,
        403,
        'Default system roles cannot be modified.',
      );
    }

    const name =
      typeof req.body?.name === 'string' ? req.body.name.trim() : role.name;
    const description =
      typeof req.body?.description === 'string'
        ? req.body.description.trim()
        : role.description;
    const modules = Array.isArray(req.body?.modules)
      ? Array.from(
          new Set(
            req.body.modules.filter(
              (m) => typeof m === 'string' && m.trim().length > 0,
            ),
          ),
        )
      : role.modules;

    if (!name || name.length < 2) {
      return roleView.sendError(res, 400, 'Role name must be at least 2 characters.');
    }
    if (modules.length === 0) {
      return roleView.sendError(
        res,
        400,
        'Select at least one module for this role.',
      );
    }

    role.name = name;
    role.description = description;
    role.modules = modules;
    await role.save();

    return roleView.sendRoleSuccess(
      res,
      200,
      'Custom role updated successfully.',
      role,
    );
  } catch (error) {
    console.error('Update role error:', error);
    return roleView.sendError(res, 500, 'Failed to update role.');
  }
}

async function deleteRole(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return roleView.sendError(res, 400, 'Invalid role id.');
    }

    const role = await Role.findById(id).lean();
    if (!role) {
      return roleView.sendError(res, 404, 'Role not found.');
    }
    if (role.isDefault) {
      return roleView.sendError(
        res,
        403,
        'Default system roles cannot be deleted.',
      );
    }

    await Role.findByIdAndDelete(id);
    return roleView.sendRoleDeleted(res, id);
  } catch (error) {
    console.error('Delete role error:', error);
    return roleView.sendError(res, 500, 'Failed to delete role.');
  }
}

module.exports = {
  listRoles,
  createRole,
  updateRole,
  deleteRole,
};
