const mongoose = require('mongoose');
const Customer = require('../model/customer.model');
const Appointment = require('../model/appointment.model');
const customerView = require('../view/customer.view');
const { readQueryFilters, addSearchFilter } = require('./queryFilters');

const VALID_LEAD_STATUSES = ['Follow Up', 'Converted', 'Cancelled'];
const VALID_CUSTOMER_STATUSES = ['Active', 'VIP', 'Inactive'];
const VALID_GENDERS = ['Male', 'Female', 'Other'];

async function listCustomers(req, res) {
  try {
    const parsed = readQueryFilters(req, {
      search: {},
      status: { values: VALID_CUSTOMER_STATUSES },
      leadStatus: { values: VALID_LEAD_STATUSES },
      gender: { values: VALID_GENDERS },
      city: {},
    });
    if (parsed.error) return customerView.sendError(res, 400, parsed.error);
    const { search, status, leadStatus, gender, city } = parsed.values;
    const filter = {};
    if (status) filter.status = status;
    if (leadStatus) filter.leadStatus = leadStatus;
    if (gender) filter.gender = gender;
    if (city) filter.city = city;
    addSearchFilter(filter, search, [
      'name',
      'mobile',
      'alternateMobile',
      'email',
      'gstin',
      'city',
      'pincode',
    ], true);

    const customers = await Customer.find(filter).sort({ createdAt: -1 }).lean();
    return customerView.sendCustomersList(res, customers);
  } catch (error) {
    console.error('List customers error:', error);
    return customerView.sendError(res, 500, 'Failed to fetch customers.');
  }
}

async function createCustomer(req, res) {
  try {
    const b = req.body || {};
    if (!b.name || !b.mobile || !b.email || !b.address || !b.billingAddress) {
      return customerView.sendError(
        res,
        400,
        'Name, mobile, email, address, and billing address are required.',
      );
    }

    const created = await Customer.create({
      name: String(b.name).trim(),
      status: b.status || 'Active',
      leadStatus: VALID_LEAD_STATUSES.includes(b.leadStatus)
        ? b.leadStatus
        : 'Follow Up',
      mobile: String(b.mobile).trim(),
      alternateMobile: String(b.alternateMobile || '').trim(),
      email: String(b.email).trim().toLowerCase(),
      gstin: String(b.gstin || '').trim(),
      gender: b.gender || 'Male',
      address: String(b.address).trim(),
      city: String(b.city || '').trim(),
      country: String(b.country || 'India').trim(),
      pincode: String(b.pincode || '').trim(),
      billingAddress: String(b.billingAddress).trim(),
      billingCity: String(b.billingCity || '').trim(),
      billingCountry: String(b.billingCountry || 'India').trim(),
      billingPincode: String(b.billingPincode || '').trim(),
      vehiclesCount: Number(b.vehiclesCount ?? 1),
      lastVisit: b.lastVisit || 'Today',
    });

    return customerView.sendCustomerSuccess(
      res,
      201,
      'Customer saved to database.',
      created,
    );
  } catch (error) {
    console.error('Create customer error:', error);
    return customerView.sendError(res, 500, 'Failed to create customer.');
  }
}

async function updateCustomer(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return customerView.sendError(res, 400, 'Invalid customer id.');
    }

    const customer = await Customer.findById(id);
    if (!customer) {
      return customerView.sendError(res, 404, 'Customer not found.');
    }

    const b = req.body || {};
    const fields = [
      'name',
      'status',
      'leadStatus',
      'mobile',
      'alternateMobile',
      'email',
      'gstin',
      'gender',
      'address',
      'city',
      'country',
      'pincode',
      'billingAddress',
      'billingCity',
      'billingCountry',
      'billingPincode',
      'lastVisit',
    ];
    for (const f of fields) {
      if (b[f] !== undefined) {
        customer[f] = typeof b[f] === 'string' ? b[f].trim() : b[f];
      }
    }
    if (b.vehiclesCount !== undefined) {
      customer.vehiclesCount = Number(b.vehiclesCount);
    }

    await customer.save();
    return customerView.sendCustomerSuccess(
      res,
      200,
      'Customer updated successfully.',
      customer,
    );
  } catch (error) {
    console.error('Update customer error:', error);
    return customerView.sendError(res, 500, 'Failed to update customer.');
  }
}

async function updateLeadStatus(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return customerView.sendError(res, 400, 'Invalid customer id.');
    }
    const leadStatus = req.body?.leadStatus;
    if (!VALID_LEAD_STATUSES.includes(leadStatus)) {
      return customerView.sendError(res, 400, 'Invalid lead status.');
    }

    if (leadStatus === 'Converted' || leadStatus === 'Cancelled') {
      const completedApt = await Appointment.findOne({
        customerId: id,
        status: { $in: ['Completed', 'Converted', 'Cancelled'] },
      }).lean();
      if (!completedApt) {
        return customerView.sendError(
          res,
          400,
          'Book and complete an appointment first before converting or cancelling this lead.',
        );
      }
    }

    const updated = await Customer.findByIdAndUpdate(
      id,
      { $set: { leadStatus } },
      { new: true },
    ).lean();
    if (!updated) {
      return customerView.sendError(res, 404, 'Customer not found.');
    }

    return customerView.sendCustomerSuccess(
      res,
      200,
      'Lead status updated.',
      updated,
    );
  } catch (error) {
    console.error('Update lead status error:', error);
    return customerView.sendError(res, 500, 'Failed to update lead status.');
  }
}

async function deleteCustomer(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return customerView.sendError(res, 400, 'Invalid customer id.');
    }
    const deleted = await Customer.findByIdAndDelete(id).lean();
    if (!deleted) {
      return customerView.sendError(res, 404, 'Customer not found.');
    }
    return customerView.sendCustomerDeleted(res, id);
  } catch (error) {
    console.error('Delete customer error:', error);
    return customerView.sendError(res, 500, 'Failed to delete customer.');
  }
}

module.exports = {
  listCustomers,
  createCustomer,
  updateCustomer,
  updateLeadStatus,
  deleteCustomer,
};
