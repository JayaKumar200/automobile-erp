const mongoose = require('mongoose');
const {
  ServiceBay,
  Technician,
  BAY_TYPES,
  BAY_STATUSES,
  TECHNICIAN_SPECIALIZATIONS,
  TECHNICIAN_STATUSES,
} = require('../model/workshop.model');
const workshopView = require('../view/workshop.view');

async function getWorkshopOverview(req, res) {
  try {
    const [bays, technicians] = await Promise.all([
      ServiceBay.find({}).sort({ name: 1 }).lean(),
      Technician.find({}).sort({ name: 1 }).lean(),
    ]);

    return workshopView.sendWorkshopOverview(res, { bays, technicians });
  } catch (error) {
    console.error('Workshop overview error:', error);
    return workshopView.sendError(
      res,
      500,
      'Failed to load workshop bays and technicians.',
    );
  }
}

async function createBay(req, res) {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const bayType = req.body?.bayType || 'General Service';
    const branchName =
      typeof req.body?.branchName === 'string' ? req.body.branchName.trim() : '';
    const status = req.body?.status || 'Active';
    const notes =
      typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';

    if (!name || name.length < 2) {
      return workshopView.sendError(
        res,
        400,
        'Service bay name is required (min 2 characters).',
      );
    }
    if (!BAY_TYPES.includes(bayType)) {
      return workshopView.sendError(res, 400, 'Invalid service bay type.');
    }
    if (!BAY_STATUSES.includes(status)) {
      return workshopView.sendError(res, 400, 'Invalid service bay status.');
    }

    const existing = await ServiceBay.findOne({
      name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      branchName,
    }).lean();

    if (existing) {
      return workshopView.sendError(
        res,
        409,
        `Service bay "${name}" already exists for this branch.`,
      );
    }

    const created = await ServiceBay.create({
      name,
      bayType,
      branchName,
      status,
      notes,
    });

    return workshopView.sendBay(
      res,
      201,
      `Service bay "${created.name}" added.`,
      created,
    );
  } catch (error) {
    console.error('Create service bay error:', error);
    return workshopView.sendError(res, 500, 'Failed to create service bay.');
  }
}

async function updateBay(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return workshopView.sendError(res, 400, 'Invalid service bay ID.');
    }

    const existing = await ServiceBay.findById(id);
    if (!existing) {
      return workshopView.sendError(res, 404, 'Service bay not found.');
    }

    const name =
      typeof req.body?.name === 'string' ? req.body.name.trim() : existing.name;
    const bayType = req.body?.bayType ?? existing.bayType;
    const branchName =
      typeof req.body?.branchName === 'string'
        ? req.body.branchName.trim()
        : existing.branchName;
    const status = req.body?.status ?? existing.status;
    const notes =
      typeof req.body?.notes === 'string'
        ? req.body.notes.trim()
        : existing.notes;

    if (!name || name.length < 2) {
      return workshopView.sendError(
        res,
        400,
        'Service bay name is required (min 2 characters).',
      );
    }
    if (!BAY_TYPES.includes(bayType)) {
      return workshopView.sendError(res, 400, 'Invalid service bay type.');
    }
    if (!BAY_STATUSES.includes(status)) {
      return workshopView.sendError(res, 400, 'Invalid service bay status.');
    }

    const duplicate = await ServiceBay.findOne({
      _id: { $ne: id },
      name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      branchName,
    }).lean();

    if (duplicate) {
      return workshopView.sendError(
        res,
        409,
        `Service bay "${name}" already exists for this branch.`,
      );
    }

    existing.name = name;
    existing.bayType = bayType;
    existing.branchName = branchName;
    existing.status = status;
    existing.notes = notes;

    const updated = await existing.save();
    return workshopView.sendBay(
      res,
      200,
      `Service bay "${updated.name}" updated.`,
      updated,
    );
  } catch (error) {
    console.error('Update service bay error:', error);
    return workshopView.sendError(res, 500, 'Failed to update service bay.');
  }
}

async function deleteBay(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return workshopView.sendError(res, 400, 'Invalid service bay ID.');
    }

    const deleted = await ServiceBay.findByIdAndDelete(id).lean();
    if (!deleted) {
      return workshopView.sendError(res, 404, 'Service bay not found.');
    }

    return workshopView.sendBayDeleted(res, id);
  } catch (error) {
    console.error('Delete service bay error:', error);
    return workshopView.sendError(res, 500, 'Failed to delete service bay.');
  }
}

async function createTechnician(req, res) {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const employeeCode =
      typeof req.body?.employeeCode === 'string'
        ? req.body.employeeCode.trim().toUpperCase()
        : '';
    const phone =
      typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const specialization = req.body?.specialization || 'General Service';
    const branchName =
      typeof req.body?.branchName === 'string' ? req.body.branchName.trim() : '';
    const status = req.body?.status || 'Available';

    if (!name || name.length < 2) {
      return workshopView.sendError(
        res,
        400,
        'Technician name is required (min 2 characters).',
      );
    }
    if (phone) {
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 15) {
        return workshopView.sendError(
          res,
          400,
          'Enter a valid 10 to 15 digit phone number.',
        );
      }
    }
    if (!TECHNICIAN_SPECIALIZATIONS.includes(specialization)) {
      return workshopView.sendError(res, 400, 'Invalid technician specialization.');
    }
    if (!TECHNICIAN_STATUSES.includes(status)) {
      return workshopView.sendError(res, 400, 'Invalid technician status.');
    }

    const created = await Technician.create({
      name,
      employeeCode,
      phone,
      specialization,
      branchName,
      status,
    });

    return workshopView.sendTechnician(
      res,
      201,
      `Technician "${created.name}" added.`,
      created,
    );
  } catch (error) {
    console.error('Create technician error:', error);
    return workshopView.sendError(res, 500, 'Failed to add technician.');
  }
}

async function updateTechnician(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return workshopView.sendError(res, 400, 'Invalid technician ID.');
    }

    const existing = await Technician.findById(id);
    if (!existing) {
      return workshopView.sendError(res, 404, 'Technician not found.');
    }

    const name =
      typeof req.body?.name === 'string' ? req.body.name.trim() : existing.name;
    const employeeCode =
      typeof req.body?.employeeCode === 'string'
        ? req.body.employeeCode.trim().toUpperCase()
        : existing.employeeCode;
    const phone =
      typeof req.body?.phone === 'string'
        ? req.body.phone.trim()
        : existing.phone;
    const specialization = req.body?.specialization ?? existing.specialization;
    const branchName =
      typeof req.body?.branchName === 'string'
        ? req.body.branchName.trim()
        : existing.branchName;
    const status = req.body?.status ?? existing.status;

    if (!name || name.length < 2) {
      return workshopView.sendError(
        res,
        400,
        'Technician name is required (min 2 characters).',
      );
    }
    if (phone) {
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 15) {
        return workshopView.sendError(
          res,
          400,
          'Enter a valid 10 to 15 digit phone number.',
        );
      }
    }
    if (!TECHNICIAN_SPECIALIZATIONS.includes(specialization)) {
      return workshopView.sendError(res, 400, 'Invalid technician specialization.');
    }
    if (!TECHNICIAN_STATUSES.includes(status)) {
      return workshopView.sendError(res, 400, 'Invalid technician status.');
    }

    existing.name = name;
    existing.employeeCode = employeeCode;
    existing.phone = phone;
    existing.specialization = specialization;
    existing.branchName = branchName;
    existing.status = status;

    const updated = await existing.save();
    return workshopView.sendTechnician(
      res,
      200,
      `Technician "${updated.name}" updated.`,
      updated,
    );
  } catch (error) {
    console.error('Update technician error:', error);
    return workshopView.sendError(res, 500, 'Failed to update technician.');
  }
}

async function deleteTechnician(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return workshopView.sendError(res, 400, 'Invalid technician ID.');
    }

    const deleted = await Technician.findByIdAndDelete(id).lean();
    if (!deleted) {
      return workshopView.sendError(res, 404, 'Technician not found.');
    }

    return workshopView.sendTechnicianDeleted(res, id);
  } catch (error) {
    console.error('Delete technician error:', error);
    return workshopView.sendError(res, 500, 'Failed to delete technician.');
  }
}

module.exports = {
  getWorkshopOverview,
  createBay,
  updateBay,
  deleteBay,
  createTechnician,
  updateTechnician,
  deleteTechnician,
};
