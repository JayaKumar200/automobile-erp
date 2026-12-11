const mongoose = require('mongoose');
const Appointment = require('../model/appointment.model');
const Customer = require('../model/customer.model');
const appointmentView = require('../view/appointment.view');
const customerView = require('../view/customer.view');
const { createAndEmitNotification } = require('./notification.controller');
const { emitToTargets } = require('../socket/socketServer');
const {
  readQueryFilters,
  addSearchFilter,
} = require('./queryFilters');

const VALID_STATUSES = ['Scheduled', 'Completed', 'Converted', 'Cancelled'];

function getLocalTodayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

async function generateNextAppointmentCode() {
  const all = await Appointment.find({}, { appointmentCode: 1 }).lean();
  const maxSeq = all.reduce((max, item) => {
    const parts = String(item.appointmentCode || '').split('-');
    const tail = Number(parts[parts.length - 1]);
    return Number.isFinite(tail) ? Math.max(max, tail) : max;
  }, 1000);
  return `APT-${maxSeq + 1}`;
}

async function listAppointments(req, res) {
  try {
    const parsed = readQueryFilters(req, {
      search: {},
      status: { values: VALID_STATUSES },
    });
    if (parsed.error) return appointmentView.sendError(res, 400, parsed.error);
    const { search, status } = parsed.values;
    const filter = {};
    if (status) filter.status = status;
    addSearchFilter(filter, search, [
      'appointmentCode',
      'customerName',
      'customerPhone',
      'customerEmail',
      'city',
      'vehicleRegNo',
      'vehicleModel',
      'serviceType',
      'appointmentDate',
      'timeSlot',
    ]);

    const appointments = await Appointment.find(filter)
      .sort({ appointmentDate: 1, createdAt: -1 })
      .lean();
    return appointmentView.sendAppointmentsList(res, appointments);
  } catch (error) {
    console.error('List appointments error:', error);
    return appointmentView.sendError(res, 500, 'Failed to load appointments.');
  }
}

async function createAppointment(req, res) {
  try {
    const b = req.body || {};
    const customerName =
      typeof b.customerName === 'string' ? b.customerName.trim() : '';
    const customerPhone =
      typeof b.customerPhone === 'string' ? b.customerPhone.trim() : '';
    const appointmentDate =
      typeof b.appointmentDate === 'string' ? b.appointmentDate.trim() : '';
    const timeSlot = typeof b.timeSlot === 'string' ? b.timeSlot.trim() : '';
    const serviceType =
      typeof b.serviceType === 'string' ? b.serviceType.trim() : '';

    if (!customerName || !customerPhone) {
      return appointmentView.sendError(
        res,
        400,
        'Customer name and phone are required.',
      );
    }
    if (!appointmentDate || !/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) {
      return appointmentView.sendError(
        res,
        400,
        'Valid appointment date is required.',
      );
    }
    if (appointmentDate < getLocalTodayIso()) {
      return appointmentView.sendError(
        res,
        400,
        'Past dates are not allowed for appointments.',
      );
    }
    if (!timeSlot || !serviceType) {
      return appointmentView.sendError(
        res,
        400,
        'Time slot and service purpose are required.',
      );
    }

    const appointmentCode = await generateNextAppointmentCode();
    const bookedBy =
      (typeof b.bookedBy === 'string' && b.bookedBy.trim()) ||
      req.user?.email ||
      'System';

    const created = await Appointment.create({
      appointmentCode,
      customerId: typeof b.customerId === 'string' ? b.customerId.trim() : '',
      customerName,
      customerPhone,
      customerEmail:
        typeof b.customerEmail === 'string' ? b.customerEmail.trim() : '',
      city: typeof b.city === 'string' ? b.city.trim() : '',
      vehicleRegNo:
        typeof b.vehicleRegNo === 'string'
          ? b.vehicleRegNo.trim().toUpperCase()
          : '',
      vehicleModel:
        typeof b.vehicleModel === 'string' ? b.vehicleModel.trim() : '',
      branchName: typeof b.branchName === 'string' ? b.branchName.trim() : '',
      appointmentDate,
      timeSlot,
      serviceType,
      notes: typeof b.notes === 'string' ? b.notes.trim() : '',
      bookedBy,
      status: 'Scheduled',
    });

    const formatted = appointmentView.formatAppointment(created);
    emitToTargets([], 'appointment:updated', {
      type: 'created',
      appointment: formatted,
    });

    await createAndEmitNotification({
      title: `New Appointment (${created.appointmentCode})`,
      message: `${created.customerName} scheduled ${created.serviceType} on ${created.appointmentDate} at ${created.timeSlot}.`,
      category: 'System',
      severity: 'info',
      targetRoles: ['Super Admin', 'Service Manager'],
      targetNavId: 'appointments',
      referenceId: created.appointmentCode,
      actorName: bookedBy,
    });

    return appointmentView.sendAppointmentSuccess(
      res,
      201,
      `Appointment ${created.appointmentCode} booked successfully.`,
      created,
    );
  } catch (error) {
    console.error('Create appointment error:', error);
    return appointmentView.sendError(res, 500, 'Failed to book appointment.');
  }
}

async function updateAppointmentStatus(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return appointmentView.sendError(res, 400, 'Invalid appointment id.');
    }

    const status = req.body?.status;
    if (!VALID_STATUSES.includes(status)) {
      return appointmentView.sendError(res, 400, 'Invalid appointment status.');
    }

    const existing = await Appointment.findById(id).lean();
    if (!existing) {
      return appointmentView.sendError(res, 404, 'Appointment not found.');
    }
    if (
      existing.status === 'Scheduled' &&
      (status === 'Converted' || status === 'Cancelled')
    ) {
      return appointmentView.sendError(
        res,
        400,
        'Complete the appointment first before marking it Converted or Cancelled.',
      );
    }

    const appointment = await Appointment.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true },
    ).lean();

    let updatedCustomer = null;
    if (
      (status === 'Converted' || status === 'Cancelled') &&
      appointment.customerId &&
      mongoose.isValidObjectId(appointment.customerId)
    ) {
      const customerDoc = await Customer.findByIdAndUpdate(
        appointment.customerId,
        { $set: { leadStatus: status } },
        { new: true },
      ).lean();
      if (customerDoc) {
        updatedCustomer = customerView.formatCustomer(customerDoc);
      }
    }

    const formatted = appointmentView.formatAppointment(appointment);
    emitToTargets([], 'appointment:updated', {
      type: 'status',
      appointment: formatted,
      ...(updatedCustomer ? { updatedCustomer } : {}),
    });

    return appointmentView.sendAppointmentSuccess(
      res,
      200,
      `Appointment ${appointment.appointmentCode} marked as ${status}.`,
      appointment,
      updatedCustomer,
    );
  } catch (error) {
    console.error('Update appointment status error:', error);
    return appointmentView.sendError(
      res,
      500,
      'Failed to update appointment status.',
    );
  }
}

async function deleteAppointment(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return appointmentView.sendError(res, 400, 'Invalid appointment id.');
    }

    const deleted = await Appointment.findByIdAndDelete(id).lean();
    if (!deleted) {
      return appointmentView.sendError(res, 404, 'Appointment not found.');
    }

    emitToTargets([], 'appointment:updated', { type: 'deleted', id });
    return appointmentView.sendAppointmentDeleted(res, id);
  } catch (error) {
    console.error('Delete appointment error:', error);
    return appointmentView.sendError(res, 500, 'Failed to delete appointment.');
  }
}

module.exports = {
  listAppointments,
  createAppointment,
  updateAppointmentStatus,
  deleteAppointment,
};
