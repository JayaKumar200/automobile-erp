const mongoose = require('mongoose');
const {
  JobCard,
  JOB_CARD_STATUSES,
  JOB_CARD_PRIORITIES,
  FUEL_LEVELS,
} = require('../model/jobCard.model');
const jobCardView = require('../view/jobCard.view');
const { createAndEmitNotification } = require('./notification.controller');
const { readQueryFilters, addSearchFilter } = require('./queryFilters');

const VALID_TASK_CATEGORIES = ['Labour', 'Spare Part', 'Inspection'];
const VALID_FUEL_TYPES = ['Diesel', 'Petrol', 'EV / Hybrid', 'CNG'];

function sanitizeTasks(rawTasks) {
  if (!Array.isArray(rawTasks)) return [];

  return rawTasks
    .filter((item) => item && typeof item.title === 'string' && item.title.trim())
    .map((item) => ({
      title: item.title.trim(),
      category: VALID_TASK_CATEGORIES.includes(item.category)
        ? item.category
        : 'Labour',
      partId: typeof item.partId === 'string' ? item.partId.trim() : '',
      quantity: Math.max(1, Number(item.quantity) || 1),
      unitCost: Math.max(0, Number(item.unitCost) || 0),
      completed: Boolean(item.completed),
    }));
}

function computeEstimatedCost(tasks, fallbackCost) {
  if (tasks.length > 0) {
    return tasks.reduce(
      (sum, task) => sum + task.quantity * task.unitCost,
      0,
    );
  }
  const parsed = Number(fallbackCost);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

async function generateNextJobCardNumber() {
  const yearShort = String(new Date().getFullYear()).slice(-2);
  const existing = await JobCard.find({}, { jobCardNumber: 1 }).lean();

  const maxSeq = existing.reduce((max, item) => {
    const parts = String(item.jobCardNumber || '').split('-');
    const tail = Number(parts[parts.length - 1]);
    return Number.isFinite(tail) ? Math.max(max, tail) : max;
  }, 1000);

  return `JC-${yearShort}-${maxSeq + 1}`;
}

async function computeSummary() {
  const all = await JobCard.find({}, { status: 1, estimatedCost: 1 }).lean();

  const summary = {
    total: all.length,
    pendingApproval: 0,
    inService: 0,
    partsWaiting: 0,
    qualityCheck: 0,
    readyForDelivery: 0,
    completed: 0,
    cancelled: 0,
    estimatedRevenue: 0,
  };

  for (const item of all) {
    summary.estimatedRevenue += Number(item.estimatedCost) || 0;
    switch (item.status) {
      case 'Pending Approval':
        summary.pendingApproval += 1;
        break;
      case 'In Service':
        summary.inService += 1;
        break;
      case 'Parts Waiting':
        summary.partsWaiting += 1;
        break;
      case 'Quality Check':
        summary.qualityCheck += 1;
        break;
      case 'Ready for Delivery':
        summary.readyForDelivery += 1;
        break;
      case 'Completed':
        summary.completed += 1;
        break;
      case 'Cancelled':
        summary.cancelled += 1;
        break;
      default:
        break;
    }
  }

  return summary;
}

function validateJobCardPayload(body, isUpdate = false) {
  const clean = (val) => (typeof val === 'string' ? val.trim() : '');

  const customerName = clean(body?.customerName);
  const customerPhone = clean(body?.customerPhone);
  const vehicleRegNo = clean(body?.vehicleRegNo).toUpperCase();
  const vehicleModel = clean(body?.vehicleModel);
  const branchName = clean(body?.branchName);
  const checkInDate = clean(body?.checkInDate);
  const complaints = clean(body?.complaints);

  if (!isUpdate || body?.customerName !== undefined) {
    if (!customerName) return 'Customer name is required.';
  }
  if (!isUpdate || body?.customerPhone !== undefined) {
    if (!customerPhone) return 'Customer phone number is required.';
  }
  if (!isUpdate || body?.vehicleRegNo !== undefined) {
    if (!vehicleRegNo) return 'Vehicle registration number is required.';
  }
  if (!isUpdate || body?.vehicleModel !== undefined) {
    if (!vehicleModel) return 'Vehicle model is required.';
  }
  if (!isUpdate || body?.branchName !== undefined) {
    if (!branchName) return 'Branch name is required.';
  }
  if (!isUpdate || body?.checkInDate !== undefined) {
    if (!checkInDate) return 'Check-in date is required.';
  }
  if (!isUpdate || body?.complaints !== undefined) {
    if (!complaints) return 'Customer complaints / work summary is required.';
  }

  if (body?.status !== undefined && !JOB_CARD_STATUSES.includes(body.status)) {
    return 'Invalid job card status.';
  }
  if (
    body?.priority !== undefined &&
    !JOB_CARD_PRIORITIES.includes(body.priority)
  ) {
    return 'Invalid job card priority.';
  }
  if (body?.fuelLevel !== undefined && !FUEL_LEVELS.includes(body.fuelLevel)) {
    return 'Invalid fuel level.';
  }
  if (
    body?.fuelType !== undefined &&
    !VALID_FUEL_TYPES.includes(body.fuelType)
  ) {
    return 'Invalid fuel type.';
  }
  if (
    body?.customerEmail !== undefined &&
    body.customerEmail !== '' &&
    (typeof body.customerEmail !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.customerEmail.trim()))
  ) {
    return 'Enter a valid owner email address.';
  }

  return null;
}

async function listJobCards(req, res) {
  try {
    const parsed = readQueryFilters(req, {
      search: {},
      status: { values: JOB_CARD_STATUSES },
      priority: { values: JOB_CARD_PRIORITIES },
      branchName: {},
    });
    if (parsed.error) return jobCardView.sendError(res, 400, parsed.error);
    const { search, status, priority, branchName } = parsed.values;

    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(String(req.query.limit || '50'), 10) || 50),
    );

    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (branchName) filter.branchName = branchName;
    addSearchFilter(filter, search, [
      'jobCardNumber',
      'customerName',
      'customerPhone',
      'vehicleRegNo',
      'vehicleModel',
      'assignedTechnician',
      'serviceBay',
    ]);

    const [total, jobCards, summary] = await Promise.all([
      JobCard.countDocuments(filter),
      JobCard.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      computeSummary(),
    ]);

    return jobCardView.sendJobCardList(res, {
      jobCards,
      total,
      page,
      limit,
      summary,
    });
  } catch (error) {
    console.error('List job cards error:', error);
    return jobCardView.sendError(res, 500, 'Failed to fetch job cards.');
  }
}

async function getNextJobCardNumber(req, res) {
  try {
    const nextNumber = await generateNextJobCardNumber();
    return jobCardView.sendNextNumber(res, nextNumber);
  } catch (error) {
    console.error('Next job card number error:', error);
    return jobCardView.sendError(
      res,
      500,
      'Failed to generate next job card number.',
    );
  }
}

async function getJobCardById(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jobCardView.sendError(res, 400, 'Invalid job card ID.');
    }

    const jobCard = await JobCard.findById(id).lean();
    if (!jobCard) {
      return jobCardView.sendError(res, 404, 'Job card not found.');
    }

    return jobCardView.sendJobCard(
      res,
      200,
      'Job card retrieved successfully.',
      jobCard,
    );
  } catch (error) {
    console.error('Get job card error:', error);
    return jobCardView.sendError(res, 500, 'Failed to fetch job card.');
  }
}

async function createJobCard(req, res) {
  try {
    const validationError = validateJobCardPayload(req.body, false);
    if (validationError) {
      return jobCardView.sendError(res, 400, validationError);
    }

    const requestedNumber =
      typeof req.body?.jobCardNumber === 'string'
        ? req.body.jobCardNumber.trim().toUpperCase()
        : '';
    const jobCardNumber = requestedNumber || (await generateNextJobCardNumber());

    const duplicate = await JobCard.findOne({ jobCardNumber }).lean();
    if (duplicate) {
      return jobCardView.sendError(
        res,
        409,
        `Job card number ${jobCardNumber} already exists.`,
      );
    }

    const tasks = sanitizeTasks(req.body?.tasks);
    const estimatedCost = computeEstimatedCost(tasks, req.body?.estimatedCost);

    const created = await JobCard.create({
      jobCardNumber,
      customerId:
        typeof req.body?.customerId === 'string' ? req.body.customerId.trim() : '',
      customerName: req.body.customerName.trim(),
      customerPhone: req.body.customerPhone.trim(),
      customerEmail:
        typeof req.body?.customerEmail === 'string'
          ? req.body.customerEmail.trim().toLowerCase()
          : '',
      billingAddress:
        typeof req.body?.billingAddress === 'string'
          ? req.body.billingAddress.trim()
          : '',
      billingCity:
        typeof req.body?.billingCity === 'string'
          ? req.body.billingCity.trim()
          : '',
      billingCountry:
        typeof req.body?.billingCountry === 'string'
          ? req.body.billingCountry.trim()
          : '',
      billingPincode:
        typeof req.body?.billingPincode === 'string'
          ? req.body.billingPincode.trim()
          : '',
      customerGstin:
        typeof req.body?.customerGstin === 'string'
          ? req.body.customerGstin.trim().toUpperCase()
          : '',
      vehicleId:
        typeof req.body?.vehicleId === 'string' ? req.body.vehicleId.trim() : '',
      vehicleRegNo: req.body.vehicleRegNo.trim().toUpperCase(),
      vehicleModel: req.body.vehicleModel.trim(),
      fuelType: req.body?.fuelType || 'Petrol',
      odometerKm: Math.max(0, Number(req.body?.odometerKm) || 0),
      fuelLevel: req.body?.fuelLevel || '50%',
      branchName: req.body.branchName.trim(),
      serviceBay:
        typeof req.body?.serviceBay === 'string'
          ? req.body.serviceBay.trim()
          : '',
      assignedTechnician:
        typeof req.body?.assignedTechnician === 'string'
          ? req.body.assignedTechnician.trim()
          : '',
      serviceAdvisor:
        typeof req.body?.serviceAdvisor === 'string'
          ? req.body.serviceAdvisor.trim()
          : '',
      priority: req.body?.priority || 'Normal',
      status: req.body?.status || 'Pending Approval',
      checkInDate: req.body.checkInDate.trim(),
      promisedDeliveryDate:
        typeof req.body?.promisedDeliveryDate === 'string'
          ? req.body.promisedDeliveryDate.trim()
          : '',
      complaints: req.body.complaints.trim(),
      advisorNotes:
        typeof req.body?.advisorNotes === 'string'
          ? req.body.advisorNotes.trim()
          : '',
      tasks,
      estimatedCost,
      createdBy: req.user?.userId || undefined,
    });

    await createAndEmitNotification({
      title: `New Job Card (${created.jobCardNumber})`,
      message: `${created.vehicleRegNo} · ${created.vehicleModel} checked in for ${created.customerName} (${created.branchName}).`,
      category: 'Job Card',
      severity: created.priority === 'Urgent' ? 'warning' : 'info',
      targetRoles: ['Super Admin', 'Service Manager'],
      targetNavId: 'job-cards',
      referenceId: created.jobCardNumber,
      actorName: created.serviceAdvisor || req.user?.email || 'Service Desk',
    });

    return jobCardView.sendJobCard(
      res,
      201,
      `Job card ${created.jobCardNumber} created successfully.`,
      created,
    );
  } catch (error) {
    console.error('Create job card error:', error);
    return jobCardView.sendError(res, 500, 'Failed to create job card.');
  }
}

async function updateJobCard(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jobCardView.sendError(res, 400, 'Invalid job card ID.');
    }

    const validationError = validateJobCardPayload(req.body, true);
    if (validationError) {
      return jobCardView.sendError(res, 400, validationError);
    }

    const existing = await JobCard.findById(id);
    if (!existing) {
      return jobCardView.sendError(res, 404, 'Job card not found.');
    }

    if (
      typeof req.body?.jobCardNumber === 'string' &&
      req.body.jobCardNumber.trim()
    ) {
      const nextNum = req.body.jobCardNumber.trim().toUpperCase();
      if (nextNum !== existing.jobCardNumber) {
        const dup = await JobCard.findOne({
          jobCardNumber: nextNum,
          _id: { $ne: id },
        }).lean();
        if (dup) {
          return jobCardView.sendError(
            res,
            409,
            `Job card number ${nextNum} already exists.`,
          );
        }
        existing.jobCardNumber = nextNum;
      }
    }

    const stringFields = [
      'customerId',
      'customerName',
      'customerPhone',
      'customerEmail',
      'billingAddress',
      'billingCity',
      'billingCountry',
      'billingPincode',
      'customerGstin',
      'vehicleId',
      'vehicleModel',
      'branchName',
      'serviceBay',
      'assignedTechnician',
      'serviceAdvisor',
      'checkInDate',
      'promisedDeliveryDate',
      'complaints',
      'advisorNotes',
    ];

    for (const field of stringFields) {
      if (typeof req.body?.[field] === 'string') {
        existing[field] = req.body[field].trim();
      }
    }

    if (typeof req.body?.vehicleRegNo === 'string') {
      existing.vehicleRegNo = req.body.vehicleRegNo.trim().toUpperCase();
    }
    if (req.body?.fuelType !== undefined) existing.fuelType = req.body.fuelType;
    if (req.body?.odometerKm !== undefined) {
      existing.odometerKm = Math.max(0, Number(req.body.odometerKm) || 0);
    }
    if (req.body?.fuelLevel !== undefined) existing.fuelLevel = req.body.fuelLevel;
    if (req.body?.priority !== undefined) existing.priority = req.body.priority;
    if (req.body?.status !== undefined) existing.status = req.body.status;

    if (Array.isArray(req.body?.tasks)) {
      existing.tasks = sanitizeTasks(req.body.tasks);
    }

    if (
      Array.isArray(req.body?.tasks) ||
      req.body?.estimatedCost !== undefined
    ) {
      existing.estimatedCost = computeEstimatedCost(
        existing.tasks,
        req.body?.estimatedCost ?? existing.estimatedCost,
      );
    }

    const updated = await existing.save();

    return jobCardView.sendJobCard(
      res,
      200,
      `Job card ${updated.jobCardNumber} updated successfully.`,
      updated,
    );
  } catch (error) {
    console.error('Update job card error:', error);
    return jobCardView.sendError(res, 500, 'Failed to update job card.');
  }
}

async function updateJobCardStatus(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jobCardView.sendError(res, 400, 'Invalid job card ID.');
    }

    const status = req.body?.status;
    if (!status || !JOB_CARD_STATUSES.includes(status)) {
      return jobCardView.sendError(res, 400, 'A valid job card status is required.');
    }

    const updated = await JobCard.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true },
    ).lean();

    if (!updated) {
      return jobCardView.sendError(res, 404, 'Job card not found.');
    }

    await createAndEmitNotification({
      title: `Job Card Status Updated (${updated.jobCardNumber})`,
      message: `${updated.vehicleRegNo} moved to "${status}" (${updated.customerName}).`,
      category: 'Job Card',
      severity:
        status === 'Completed' || status === 'Ready for Delivery'
          ? 'success'
          : status === 'Cancelled'
            ? 'danger'
            : 'info',
      targetRoles: ['Super Admin', 'Service Manager'],
      targetNavId: 'job-cards',
      referenceId: updated.jobCardNumber,
      actorName: req.user?.email || 'Workshop',
    });

    return jobCardView.sendJobCard(
      res,
      200,
      `Job card ${updated.jobCardNumber} moved to ${status}.`,
      updated,
    );
  } catch (error) {
    console.error('Update job card status error:', error);
    return jobCardView.sendError(res, 500, 'Failed to update job card status.');
  }
}

async function deleteJobCard(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jobCardView.sendError(res, 400, 'Invalid job card ID.');
    }

    const deleted = await JobCard.findByIdAndDelete(id).lean();
    if (!deleted) {
      return jobCardView.sendError(res, 404, 'Job card not found.');
    }

    return jobCardView.sendJobCardDeleted(res, id);
  } catch (error) {
    console.error('Delete job card error:', error);
    return jobCardView.sendError(res, 500, 'Failed to delete job card.');
  }
}

module.exports = {
  listJobCards,
  getNextJobCardNumber,
  getJobCardById,
  createJobCard,
  updateJobCard,
  updateJobCardStatus,
  deleteJobCard,
};
