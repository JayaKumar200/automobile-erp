const mongoose = require('mongoose');
const Vehicle = require('../model/vehicle.model');
const vehicleView = require('../view/vehicle.view');
const { readQueryFilters, addSearchFilter } = require('./queryFilters');

function hasInvalidOwnerEmail(value) {
  return (
    value !== undefined &&
    value !== '' &&
    (typeof value !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()))
  );
}

async function listVehicles(req, res) {
  try {
    const parsed = readQueryFilters(req, {
      search: {},
      fuelType: { values: ['Diesel', 'Petrol', 'EV / Hybrid', 'CNG'] },
      insuranceStatus: { values: ['Valid', 'Expiring in 30d', 'Expired'] },
    });
    if (parsed.error) return vehicleView.sendError(res, 400, parsed.error);
    const { search, fuelType, insuranceStatus } = parsed.values;
    const filter = {};
    if (fuelType) filter.fuelType = fuelType;
    if (insuranceStatus) filter.insuranceStatus = insuranceStatus;
    addSearchFilter(filter, search, [
      'regNo',
      'model',
      'ownerName',
      'ownerPhone',
      'vin',
      'engineNumber',
    ]);

    const vehicles = await Vehicle.find(filter).sort({ createdAt: -1 }).lean();
    return vehicleView.sendVehiclesList(res, vehicles);
  } catch (error) {
    console.error('List vehicles error:', error);
    return vehicleView.sendError(res, 500, 'Failed to fetch vehicles.');
  }
}

async function createVehicle(req, res) {
  try {
    const b = req.body || {};
    if (!b.regNo || !b.model || !b.ownerName || !b.ownerPhone) {
      return vehicleView.sendError(
        res,
        400,
        'Registration number, model, owner name, and owner phone are required.',
      );
    }
    if (hasInvalidOwnerEmail(b.ownerEmail)) {
      return vehicleView.sendError(res, 400, 'Enter a valid owner email address.');
    }

    const created = await Vehicle.create({
      regNo: String(b.regNo).trim().toUpperCase(),
      model: String(b.model).trim(),
      year: Number(b.year || new Date().getFullYear()),
      fuelType: b.fuelType || 'Petrol',
      transmission: b.transmission || 'Manual',
      engineSpec: String(b.engineSpec || '').trim(),
      ownerName: String(b.ownerName).trim(),
      ownerPhone: String(b.ownerPhone).trim(),
      ownerEmail:
        typeof b.ownerEmail === 'string' ? b.ownerEmail.trim().toLowerCase() : '',
      billingAddress: String(b.billingAddress || '').trim(),
      billingCity: String(b.billingCity || '').trim(),
      billingCountry: String(b.billingCountry || '').trim(),
      billingPincode: String(b.billingPincode || '').trim(),
      customerGstin: String(b.customerGstin || '').trim().toUpperCase(),
      vin: String(b.vin || '').trim(),
      engineNumber: String(b.engineNumber || '').trim(),
      odometerKm: Number(b.odometerKm ?? 0),
      insuranceProvider: String(b.insuranceProvider || '').trim(),
      insuranceStatus: b.insuranceStatus || 'Valid',
      insuranceBadgeText: String(b.insuranceBadgeText || '').trim(),
      insuranceExpiryLabel: String(b.insuranceExpiryLabel || '').trim(),
      rcVerified: Boolean(b.rcVerified),
      nextServiceKm: Number(b.nextServiceKm ?? 10000),
      imageUrl: b.imageUrl || '',
      serviceStatus: b.serviceStatus || 'Active',
      serviceStages: Array.isArray(b.serviceStages) ? b.serviceStages : [],
      inspectionChecklist: Array.isArray(b.inspectionChecklist)
        ? b.inspectionChecklist
        : [],
      timeline: Array.isArray(b.timeline) ? b.timeline : [],
    });

    return vehicleView.sendVehicleSuccess(
      res,
      201,
      'Vehicle added to registry.',
      created,
    );
  } catch (error) {
    console.error('Create vehicle error:', error);
    return vehicleView.sendError(res, 500, 'Failed to register vehicle.');
  }
}

async function updateVehicle(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return vehicleView.sendError(res, 400, 'Invalid vehicle id.');
    }

    const vehicle = await Vehicle.findById(id);
    if (!vehicle) {
      return vehicleView.sendError(res, 404, 'Vehicle not found.');
    }

    const b = req.body || {};
    if (hasInvalidOwnerEmail(b.ownerEmail)) {
      return vehicleView.sendError(res, 400, 'Enter a valid owner email address.');
    }
    const updatable = [
      'regNo',
      'model',
      'year',
      'fuelType',
      'transmission',
      'engineSpec',
      'ownerName',
      'ownerPhone',
      'ownerEmail',
      'billingAddress',
      'billingCity',
      'billingCountry',
      'billingPincode',
      'customerGstin',
      'vin',
      'engineNumber',
      'odometerKm',
      'insuranceProvider',
      'insuranceStatus',
      'insuranceBadgeText',
      'insuranceExpiryLabel',
      'rcVerified',
      'nextServiceKm',
      'imageUrl',
      'serviceStatus',
      'serviceStages',
      'inspectionChecklist',
      'timeline',
    ];
    for (const field of updatable) {
      if (b[field] !== undefined) {
        vehicle[field] = b[field];
      }
    }

    await vehicle.save();
    return vehicleView.sendVehicleSuccess(
      res,
      200,
      'Vehicle updated successfully.',
      vehicle,
    );
  } catch (error) {
    console.error('Update vehicle error:', error);
    return vehicleView.sendError(res, 500, 'Failed to update vehicle.');
  }
}

async function deleteVehicle(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return vehicleView.sendError(res, 400, 'Invalid vehicle id.');
    }

    const deleted = await Vehicle.findByIdAndDelete(id).lean();
    if (!deleted) {
      return vehicleView.sendError(res, 404, 'Vehicle not found.');
    }
    return vehicleView.sendVehicleDeleted(res, id);
  } catch (error) {
    console.error('Delete vehicle error:', error);
    return vehicleView.sendError(res, 500, 'Failed to delete vehicle.');
  }
}

module.exports = {
  listVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
};
