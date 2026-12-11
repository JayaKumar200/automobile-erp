const mongoose = require('mongoose');
const {
  VehicleSale,
  SALE_STAGES,
  FINANCE_TYPES,
  SALE_PAYMENT_STATUSES,
} = require('../model/vehicleSale.model');
const vehicleSaleView = require('../view/vehicleSale.view');
const { createAndEmitNotification } = require('./notification.controller');
const { readQueryFilters, addSearchFilter } = require('./queryFilters');

const VALID_FUEL_TYPES = ['Petrol', 'Diesel', 'EV / Hybrid', 'CNG'];
const VALID_TRANSMISSIONS = ['Automatic', 'Manual'];

function computePricing(body) {
  const exShowroomPrice = Math.max(0, Number(body?.exShowroomPrice) || 0);
  const rtoAndRoadTax = Math.max(0, Number(body?.rtoAndRoadTax) || 0);
  const insuranceAmount = Math.max(0, Number(body?.insuranceAmount) || 0);
  const accessoriesAmount = Math.max(0, Number(body?.accessoriesAmount) || 0);
  const discountAmount = Math.max(0, Number(body?.discountAmount) || 0);
  const bookingAmountPaid = Math.max(0, Number(body?.bookingAmountPaid) || 0);

  const gross =
    exShowroomPrice + rtoAndRoadTax + insuranceAmount + accessoriesAmount;
  const onRoadPrice = Math.max(0, gross - discountAmount);

  return {
    exShowroomPrice,
    rtoAndRoadTax,
    insuranceAmount,
    accessoriesAmount,
    discountAmount,
    onRoadPrice,
    bookingAmountPaid,
  };
}

function derivePaymentStatus(onRoadPrice, paid, requestedStatus) {
  if (
    requestedStatus &&
    SALE_PAYMENT_STATUSES.includes(requestedStatus)
  ) {
    return requestedStatus;
  }
  if (paid <= 0) return 'Unpaid';
  if (onRoadPrice > 0 && paid >= onRoadPrice) return 'Paid in Full';
  return 'Booking Paid';
}

async function generateNextDealNumber() {
  const yearShort = String(new Date().getFullYear()).slice(-2);
  const existing = await VehicleSale.find({}, { dealNumber: 1 }).lean();

  const maxSeq = existing.reduce((max, item) => {
    const parts = String(item.dealNumber || '').split('-');
    const tail = Number(parts[parts.length - 1]);
    return Number.isFinite(tail) ? Math.max(max, tail) : max;
  }, 1000);

  return `VS-${yearShort}-${maxSeq + 1}`;
}

function validateSalePayload(body, isUpdate = false) {
  const clean = (v) => (typeof v === 'string' ? v.trim() : '');

  if (!isUpdate || body?.saleDate !== undefined) {
    if (!clean(body?.saleDate)) return 'Sale / booking date is required.';
  }
  if (!isUpdate || body?.branchName !== undefined) {
    if (!clean(body?.branchName)) return 'Branch / showroom name is required.';
  }
  if (!isUpdate || body?.customerName !== undefined) {
    if (!clean(body?.customerName)) return 'Customer name is required.';
  }
  if (!isUpdate || body?.customerPhone !== undefined) {
    if (!clean(body?.customerPhone)) return 'Customer phone number is required.';
  }
  if (!isUpdate || body?.vehicleMake !== undefined) {
    if (!clean(body?.vehicleMake)) return 'Vehicle make / brand is required.';
  }
  if (!isUpdate || body?.vehicleModel !== undefined) {
    if (!clean(body?.vehicleModel)) return 'Vehicle model is required.';
  }
  if (!isUpdate || body?.exShowroomPrice !== undefined) {
    const price = Number(body?.exShowroomPrice);
    if (!Number.isFinite(price) || price <= 0) {
      return 'Ex-showroom price must be greater than zero.';
    }
  }
  if (
    body?.expectedDeliveryDate &&
    body?.saleDate &&
    clean(body.expectedDeliveryDate) < clean(body.saleDate)
  ) {
    return 'Expected delivery date cannot be earlier than sale date.';
  }
  if (body?.saleStage !== undefined && !SALE_STAGES.includes(body.saleStage)) {
    return 'Invalid sale stage.';
  }
  if (
    body?.financeType !== undefined &&
    !FINANCE_TYPES.includes(body.financeType)
  ) {
    return 'Invalid finance type.';
  }
  if (
    body?.paymentStatus !== undefined &&
    !SALE_PAYMENT_STATUSES.includes(body.paymentStatus)
  ) {
    return 'Invalid payment status.';
  }
  if (
    body?.fuelType !== undefined &&
    !VALID_FUEL_TYPES.includes(body.fuelType)
  ) {
    return 'Invalid fuel type.';
  }
  if (
    body?.transmission !== undefined &&
    !VALID_TRANSMISSIONS.includes(body.transmission)
  ) {
    return 'Invalid transmission type.';
  }
  return null;
}

async function listVehicleSales(req, res) {
  try {
    const parsed = readQueryFilters(req, {
      search: {},
      saleStage: { values: SALE_STAGES },
      financeType: { values: FINANCE_TYPES },
    });
    if (parsed.error) return vehicleSaleView.sendError(res, 400, parsed.error);
    const { search, saleStage, financeType } = parsed.values;
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(String(req.query.limit || '100'), 10) || 100),
    );

    const filter = {};
    if (saleStage) filter.saleStage = saleStage;
    if (financeType) filter.financeType = financeType;
    addSearchFilter(filter, search, [
      'dealNumber',
      'customerName',
      'customerPhone',
      'vehicleMake',
      'vehicleModel',
      'vin',
      'branchName',
      'salesExecutive',
    ]);

    const [total, vehicleSales] = await Promise.all([
      VehicleSale.countDocuments(filter),
      VehicleSale.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    return vehicleSaleView.sendVehicleSaleList(res, {
      vehicleSales,
      total,
      page,
      limit,
    });
  } catch (error) {
    console.error('List vehicle sales error:', error);
    return vehicleSaleView.sendError(res, 500, 'Failed to fetch vehicle sales.');
  }
}

async function getNextDealNumber(req, res) {
  try {
    const nextNumber = await generateNextDealNumber();
    return vehicleSaleView.sendNextDealNumber(res, nextNumber);
  } catch (error) {
    console.error('Next deal number error:', error);
    return vehicleSaleView.sendError(
      res,
      500,
      'Failed to generate next deal number.',
    );
  }
}

async function getVehicleSaleById(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return vehicleSaleView.sendError(res, 400, 'Invalid vehicle sale ID.');
    }

    const doc = await VehicleSale.findById(id).lean();
    if (!doc) {
      return vehicleSaleView.sendError(res, 404, 'Vehicle sale not found.');
    }

    return vehicleSaleView.sendVehicleSale(
      res,
      200,
      'Vehicle sale retrieved.',
      doc,
    );
  } catch (error) {
    console.error('Get vehicle sale error:', error);
    return vehicleSaleView.sendError(res, 500, 'Failed to fetch vehicle sale.');
  }
}

async function createVehicleSale(req, res) {
  try {
    const validationError = validateSalePayload(req.body, false);
    if (validationError) {
      return vehicleSaleView.sendError(res, 400, validationError);
    }

    const requestedDeal =
      typeof req.body?.dealNumber === 'string'
        ? req.body.dealNumber.trim().toUpperCase()
        : '';
    const dealNumber = requestedDeal || (await generateNextDealNumber());

    const duplicate = await VehicleSale.findOne({ dealNumber }).lean();
    if (duplicate) {
      return vehicleSaleView.sendError(
        res,
        409,
        `Deal number ${dealNumber} already exists.`,
      );
    }

    const pricing = computePricing(req.body);
    const paymentStatus = derivePaymentStatus(
      pricing.onRoadPrice,
      pricing.bookingAmountPaid,
      req.body?.paymentStatus,
    );

    const created = await VehicleSale.create({
      dealNumber,
      saleDate: req.body.saleDate.trim(),
      expectedDeliveryDate:
        typeof req.body?.expectedDeliveryDate === 'string'
          ? req.body.expectedDeliveryDate.trim()
          : '',
      branchName: req.body.branchName.trim(),
      salesExecutive:
        typeof req.body?.salesExecutive === 'string'
          ? req.body.salesExecutive.trim()
          : '',
      customerId:
        typeof req.body?.customerId === 'string' ? req.body.customerId.trim() : '',
      customerName: req.body.customerName.trim(),
      customerPhone: req.body.customerPhone.trim(),
      customerEmail:
        typeof req.body?.customerEmail === 'string'
          ? req.body.customerEmail.trim()
          : '',
      vehicleMake: req.body.vehicleMake.trim(),
      vehicleModel: req.body.vehicleModel.trim(),
      variant:
        typeof req.body?.variant === 'string' ? req.body.variant.trim() : '',
      color: typeof req.body?.color === 'string' ? req.body.color.trim() : '',
      fuelType: req.body?.fuelType || 'Petrol',
      transmission: req.body?.transmission || 'Manual',
      vin:
        typeof req.body?.vin === 'string'
          ? req.body.vin.trim().toUpperCase()
          : '',
      engineNumber:
        typeof req.body?.engineNumber === 'string'
          ? req.body.engineNumber.trim().toUpperCase()
          : '',
      ...pricing,
      financeType: req.body?.financeType || 'Cash / Self',
      financierName:
        typeof req.body?.financierName === 'string'
          ? req.body.financierName.trim()
          : '',
      saleStage: req.body?.saleStage || 'Enquiry',
      paymentStatus,
      pdiCompleted: Boolean(req.body?.pdiCompleted),
      rtoRegistered: Boolean(req.body?.rtoRegistered),
      notes: typeof req.body?.notes === 'string' ? req.body.notes.trim() : '',
      createdBy: req.user?.userId || undefined,
    });

    await createAndEmitNotification({
      title: `New Vehicle Sale (${created.dealNumber})`,
      message: `${created.customerName} booked ${created.vehicleMake} ${created.vehicleModel} (On-Road ₹${created.onRoadPrice.toLocaleString('en-IN')}).`,
      category: 'Vehicle Sale',
      severity: 'info',
      targetRoles: ['Super Admin', 'Accountant'],
      targetNavId: 'vehicle-sales',
      referenceId: created.dealNumber,
      actorName: created.salesExecutive || req.user?.email || 'Showroom',
    });

    return vehicleSaleView.sendVehicleSale(
      res,
      201,
      `Vehicle sale ${created.dealNumber} created successfully.`,
      created,
    );
  } catch (error) {
    console.error('Create vehicle sale error:', error);
    return vehicleSaleView.sendError(res, 500, 'Failed to create vehicle sale.');
  }
}

async function updateVehicleSale(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return vehicleSaleView.sendError(res, 400, 'Invalid vehicle sale ID.');
    }

    const validationError = validateSalePayload(req.body, true);
    if (validationError) {
      return vehicleSaleView.sendError(res, 400, validationError);
    }

    const existing = await VehicleSale.findById(id);
    if (!existing) {
      return vehicleSaleView.sendError(res, 404, 'Vehicle sale not found.');
    }

    if (
      typeof req.body?.dealNumber === 'string' &&
      req.body.dealNumber.trim()
    ) {
      const nextDeal = req.body.dealNumber.trim().toUpperCase();
      if (nextDeal !== existing.dealNumber) {
        const dup = await VehicleSale.findOne({
          dealNumber: nextDeal,
          _id: { $ne: id },
        }).lean();
        if (dup) {
          return vehicleSaleView.sendError(
            res,
            409,
            `Deal number ${nextDeal} already exists.`,
          );
        }
        existing.dealNumber = nextDeal;
      }
    }

    const stringFields = [
      'saleDate',
      'expectedDeliveryDate',
      'branchName',
      'salesExecutive',
      'customerId',
      'customerName',
      'customerPhone',
      'customerEmail',
      'vehicleMake',
      'vehicleModel',
      'variant',
      'color',
      'financierName',
      'notes',
    ];
    for (const field of stringFields) {
      if (typeof req.body?.[field] === 'string') {
        existing[field] = req.body[field].trim();
      }
    }

    if (typeof req.body?.vin === 'string') {
      existing.vin = req.body.vin.trim().toUpperCase();
    }
    if (typeof req.body?.engineNumber === 'string') {
      existing.engineNumber = req.body.engineNumber.trim().toUpperCase();
    }
    if (req.body?.fuelType !== undefined) existing.fuelType = req.body.fuelType;
    if (req.body?.transmission !== undefined) {
      existing.transmission = req.body.transmission;
    }
    if (req.body?.financeType !== undefined) {
      existing.financeType = req.body.financeType;
    }
    if (req.body?.saleStage !== undefined) {
      existing.saleStage = req.body.saleStage;
    }
    if (req.body?.pdiCompleted !== undefined) {
      existing.pdiCompleted = Boolean(req.body.pdiCompleted);
    }
    if (req.body?.rtoRegistered !== undefined) {
      existing.rtoRegistered = Boolean(req.body.rtoRegistered);
    }

    const pricing = computePricing({
      exShowroomPrice: req.body?.exShowroomPrice ?? existing.exShowroomPrice,
      rtoAndRoadTax: req.body?.rtoAndRoadTax ?? existing.rtoAndRoadTax,
      insuranceAmount: req.body?.insuranceAmount ?? existing.insuranceAmount,
      accessoriesAmount:
        req.body?.accessoriesAmount ?? existing.accessoriesAmount,
      discountAmount: req.body?.discountAmount ?? existing.discountAmount,
      bookingAmountPaid:
        req.body?.bookingAmountPaid ?? existing.bookingAmountPaid,
    });

    Object.assign(existing, pricing);
    existing.paymentStatus = derivePaymentStatus(
      pricing.onRoadPrice,
      pricing.bookingAmountPaid,
      req.body?.paymentStatus ?? existing.paymentStatus,
    );

    const updated = await existing.save();
    return vehicleSaleView.sendVehicleSale(
      res,
      200,
      `Vehicle sale ${updated.dealNumber} updated successfully.`,
      updated,
    );
  } catch (error) {
    console.error('Update vehicle sale error:', error);
    return vehicleSaleView.sendError(res, 500, 'Failed to update vehicle sale.');
  }
}

async function updateVehicleSaleStage(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return vehicleSaleView.sendError(res, 400, 'Invalid vehicle sale ID.');
    }

    const saleStage = req.body?.saleStage;
    if (!saleStage || !SALE_STAGES.includes(saleStage)) {
      return vehicleSaleView.sendError(res, 400, 'A valid sale stage is required.');
    }

    const updated = await VehicleSale.findByIdAndUpdate(
      id,
      { $set: { saleStage } },
      { new: true },
    ).lean();

    if (!updated) {
      return vehicleSaleView.sendError(res, 404, 'Vehicle sale not found.');
    }

    await createAndEmitNotification({
      title: `Vehicle Sale Stage Updated (${updated.dealNumber})`,
      message: `${updated.vehicleMake} ${updated.vehicleModel} for ${updated.customerName} moved to "${saleStage}".`,
      category: 'Vehicle Sale',
      severity:
        saleStage === 'Delivered'
          ? 'success'
          : saleStage === 'Cancelled'
            ? 'danger'
            : 'info',
      targetRoles: ['Super Admin', 'Accountant'],
      targetNavId: 'vehicle-sales',
      referenceId: updated.dealNumber,
      actorName: req.user?.email || 'Showroom',
    });

    return vehicleSaleView.sendVehicleSale(
      res,
      200,
      `Deal ${updated.dealNumber} moved to ${saleStage}.`,
      updated,
    );
  } catch (error) {
    console.error('Update vehicle sale stage error:', error);
    return vehicleSaleView.sendError(
      res,
      500,
      'Failed to update vehicle sale stage.',
    );
  }
}

async function deleteVehicleSale(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return vehicleSaleView.sendError(res, 400, 'Invalid vehicle sale ID.');
    }

    const deleted = await VehicleSale.findByIdAndDelete(id).lean();
    if (!deleted) {
      return vehicleSaleView.sendError(res, 404, 'Vehicle sale not found.');
    }

    return vehicleSaleView.sendVehicleSaleDeleted(res, id);
  } catch (error) {
    console.error('Delete vehicle sale error:', error);
    return vehicleSaleView.sendError(res, 500, 'Failed to delete vehicle sale.');
  }
}

module.exports = {
  listVehicleSales,
  getNextDealNumber,
  getVehicleSaleById,
  createVehicleSale,
  updateVehicleSale,
  updateVehicleSaleStage,
  deleteVehicleSale,
};
