const mongoose = require('mongoose');
const Invoice = require('../model/invoice.model');
const invoiceView = require('../view/invoice.view');
const { readQueryFilters, addSearchFilter } = require('./queryFilters');

async function listInvoices(req, res) {
  try {
    const parsed = readQueryFilters(req, {
      search: {},
      type: {
        values: [
          'Service Invoice',
          'Spare Parts Sale',
          'Vehicle Sale',
          'AMC / Insurance',
        ],
      },
      status: { values: ['Paid', 'Partial', 'Pending', 'Draft'] },
    });
    if (parsed.error) return invoiceView.sendError(res, 400, parsed.error);
    const { search, type, status } = parsed.values;
    const filter = {};
    if (type) filter.invoiceType = type;
    if (status) filter.paymentStatus = status;
    addSearchFilter(filter, search, [
      'invoiceNumber',
      'customerName',
      'customerEmail',
      'vehicleNumber',
      'vehicleBrand',
      'vehicleModel',
      'branchName',
      'sourceRef',
    ]);

    const invoices = await Invoice.find(filter).sort({ createdAt: -1 }).lean();
    return invoiceView.sendInvoicesList(res, invoices);
  } catch (error) {
    console.error('List invoices error:', error);
    return invoiceView.sendError(res, 500, 'Failed to fetch invoices.');
  }
}

async function saveInvoice(req, res) {
  try {
    const b = req.body || {};
    if (!b.invoiceNumber || !b.customerName || !b.invoiceDate) {
      return invoiceView.sendError(
        res,
        400,
        'Invoice number, customer name, and invoice date are required.',
      );
    }

    const existingId =
      typeof b.id === 'string' && mongoose.isValidObjectId(b.id) ? b.id : null;

    if (existingId) {
      const updated = await Invoice.findByIdAndUpdate(
        existingId,
        {
          $set: {
            invoiceNumber: String(b.invoiceNumber).trim(),
            sourceRef: b.sourceRef ? String(b.sourceRef).trim() : '',
            invoiceType: b.invoiceType || 'Service Invoice',
            invoiceDate: String(b.invoiceDate).trim(),
            branchName: String(b.branchName || '').trim(),
            customerId: String(b.customerId || '').trim(),
            customerName: String(b.customerName).trim(),
            customerEmail: String(b.customerEmail || '').trim(),
            customerGstin: String(b.customerGstin || '').trim(),
            billingAddress: String(b.billingAddress || '').trim(),
            vehicleNumber: String(b.vehicleNumber || '').trim(),
            vehicleBrand: String(b.vehicleBrand || '').trim(),
            vehicleModel: String(b.vehicleModel || '').trim(),
            items: Array.isArray(b.items) ? b.items : [],
            subtotal: Number(b.subtotal ?? 0),
            discountAmount: Number(b.discountAmount ?? 0),
            gstAmount: Number(b.gstAmount ?? 0),
            totalAmount: Number(b.totalAmount ?? 0),
            paymentStatus: b.paymentStatus || 'Pending',
            paymentMethod: b.paymentMethod || 'UPI',
            paidAmount: Number(b.paidAmount ?? 0),
          },
        },
        { new: true },
      ).lean();

      if (updated) {
        return invoiceView.sendInvoiceSuccess(
          res,
          200,
          'Invoice updated successfully.',
          updated,
        );
      }
    }

    const duplicateNumber = await Invoice.findOne({
      invoiceNumber: {
        $regex: new RegExp(
          `^${String(b.invoiceNumber).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
          'i',
        ),
      },
    }).lean();
    if (duplicateNumber) {
      return invoiceView.sendError(
        res,
        409,
        `Invoice ${b.invoiceNumber} already exists.`,
      );
    }

    if (b.sourceRef && b.paymentStatus !== 'Draft') {
      const duplicateSource = await Invoice.findOne({
        sourceRef: String(b.sourceRef).trim(),
        paymentStatus: { $ne: 'Draft' },
      }).lean();
      if (duplicateSource) {
        return invoiceView.sendError(
          res,
          409,
          `An invoice has already been generated for ${b.sourceRef}.`,
        );
      }
    }

    const created = await Invoice.create({
      invoiceNumber: String(b.invoiceNumber).trim(),
      sourceRef: b.sourceRef ? String(b.sourceRef).trim() : '',
      invoiceType: b.invoiceType || 'Service Invoice',
      invoiceDate: String(b.invoiceDate).trim(),
      branchName: String(b.branchName || '').trim(),
      customerId: String(b.customerId || '').trim(),
      customerName: String(b.customerName).trim(),
      customerEmail: String(b.customerEmail || '').trim(),
      customerGstin: String(b.customerGstin || '').trim(),
      billingAddress: String(b.billingAddress || '').trim(),
      vehicleNumber: String(b.vehicleNumber || '').trim(),
      vehicleBrand: String(b.vehicleBrand || '').trim(),
      vehicleModel: String(b.vehicleModel || '').trim(),
      items: Array.isArray(b.items) ? b.items : [],
      subtotal: Number(b.subtotal ?? 0),
      discountAmount: Number(b.discountAmount ?? 0),
      gstAmount: Number(b.gstAmount ?? 0),
      totalAmount: Number(b.totalAmount ?? 0),
      paymentStatus: b.paymentStatus || 'Pending',
      paymentMethod: b.paymentMethod || 'UPI',
      paidAmount: Number(b.paidAmount ?? 0),
    });

    return invoiceView.sendInvoiceSuccess(
      res,
      201,
      'Invoice saved to database.',
      created,
    );
  } catch (error) {
    console.error('Save invoice error:', error);
    return invoiceView.sendError(res, 500, 'Failed to save invoice.');
  }
}

async function deleteInvoice(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return invoiceView.sendError(res, 400, 'Invalid invoice id.');
    }
    const deleted = await Invoice.findByIdAndDelete(id).lean();
    if (!deleted) {
      return invoiceView.sendError(res, 404, 'Invoice not found.');
    }
    return invoiceView.sendInvoiceDeleted(res, id);
  } catch (error) {
    console.error('Delete invoice error:', error);
    return invoiceView.sendError(res, 500, 'Failed to delete invoice.');
  }
}

module.exports = {
  listInvoices,
  saveInvoice,
  deleteInvoice,
};
