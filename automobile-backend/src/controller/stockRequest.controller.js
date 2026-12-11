const mongoose = require('mongoose');
const {
  StockRequest,
  STOCK_REQUEST_STATUSES,
  INCOMING_CONFIRMATION_STATUSES,
} = require('../model/stockRequest.model');
const stockRequestView = require('../view/stockRequest.view');
const { createAndEmitNotification } = require('./notification.controller');
const { emitToTargets } = require('../socket/socketServer');
const {
  readQueryFilters,
  addSearchFilter,
} = require('./queryFilters');

function formatDateNow() {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

async function generateNextRequestCode() {
  const all = await StockRequest.find({}, { requestCode: 1 }).lean();
  const maxSeq = all.reduce((max, item) => {
    const parts = String(item.requestCode || '').split('-');
    const tail = Number(parts[parts.length - 1]);
    return Number.isFinite(tail) ? Math.max(max, tail) : max;
  }, 1000);
  return `REQ-${maxSeq + 1}`;
}

async function listStockRequests(req, res) {
  try {
    const parsed = readQueryFilters(req, {
      search: {},
      status: { values: STOCK_REQUEST_STATUSES },
      incomingStatus: { values: INCOMING_CONFIRMATION_STATUSES },
    });
    if (parsed.error) return stockRequestView.sendError(res, 400, parsed.error);
    const filter = {};
    if (parsed.values.status) filter.status = parsed.values.status;
    if (parsed.values.incomingStatus) {
      filter.incomingStatus = parsed.values.incomingStatus;
    }
    addSearchFilter(filter, parsed.values.search, [
      'requestCode',
      'requestedBy',
      'targetBranch',
      'partName',
      'barcode',
      'reason',
    ], true);
    const requests = await StockRequest.find(filter)
      .sort({ createdAt: -1 })
      .lean();
    return stockRequestView.sendStockRequestList(res, requests);
  } catch (error) {
    console.error('List stock requests error:', error);
    return stockRequestView.sendError(
      res,
      500,
      'Failed to load stock requests.',
    );
  }
}

async function createStockRequest(req, res) {
  try {
    const partName =
      typeof req.body?.partName === 'string' ? req.body.partName.trim() : '';
    const targetBranch =
      typeof req.body?.targetBranch === 'string'
        ? req.body.targetBranch.trim()
        : '';
    const requestedQty = Number(req.body?.requestedQty) || 0;

    if (!partName) {
      return stockRequestView.sendError(res, 400, 'Spare part name is required.');
    }
    if (!targetBranch) {
      return stockRequestView.sendError(res, 400, 'Target branch is required.');
    }
    if (requestedQty < 1) {
      return stockRequestView.sendError(
        res,
        400,
        'Requested quantity must be at least 1.',
      );
    }

    const requestCode = await generateNextRequestCode();
    const requestedBy =
      (typeof req.body?.requestedBy === 'string' &&
        req.body.requestedBy.trim()) ||
      req.user?.email ||
      'Inventory Manager';

    const created = await StockRequest.create({
      requestCode,
      requestedBy,
      requestedByEmail: req.user?.email || '',
      targetBranch,
      partId: typeof req.body?.partId === 'string' ? req.body.partId.trim() : '',
      partName,
      barcode:
        typeof req.body?.barcode === 'string' ? req.body.barcode.trim() : '',
      requestedQty,
      priority: req.body?.priority === 'Urgent' ? 'Urgent' : 'Standard',
      reason: typeof req.body?.reason === 'string' ? req.body.reason.trim() : '',
      requestedAt: formatDateNow(),
      status: 'Pending',
      incomingStatus: 'Pending Confirmation',
    });

    const formatted = stockRequestView.formatStockRequest(created);
    emitToTargets([], 'stock-request:updated', {
      type: 'created',
      stockRequest: formatted,
    });

    await createAndEmitNotification({
      title: `New Stock Request (${created.requestCode})`,
      message: `${created.requestedBy} requested ${created.requestedQty} × ${created.partName} for ${created.targetBranch}.`,
      category: 'Stock Request',
      severity: created.priority === 'Urgent' ? 'warning' : 'info',
      targetRoles: ['Super Admin'],
      targetNavId: 'inventory',
      referenceId: created.requestCode,
      actorName: created.requestedBy,
    });

    return stockRequestView.sendStockRequest(
      res,
      201,
      `Stock request ${created.requestCode} submitted to Super Admin.`,
      created,
    );
  } catch (error) {
    console.error('Create stock request error:', error);
    return stockRequestView.sendError(
      res,
      500,
      'Failed to create stock request.',
    );
  }
}

async function approveStockRequest(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return stockRequestView.sendError(res, 400, 'Invalid stock request ID.');
    }

    const actor =
      (typeof req.body?.actorName === 'string' && req.body.actorName.trim()) ||
      req.user?.email ||
      'Super Admin';

    const updated = await StockRequest.findByIdAndUpdate(
      id,
      {
        $set: {
          status: 'Approved',
          incomingStatus: 'Pending Confirmation',
          approvedBy: actor,
          actionAt: formatDateNow(),
        },
      },
      { new: true },
    ).lean();

    if (!updated) {
      return stockRequestView.sendError(res, 404, 'Stock request not found.');
    }

    const formatted = stockRequestView.formatStockRequest(updated);
    emitToTargets([], 'stock-request:updated', {
      type: 'approved',
      stockRequest: formatted,
    });

    await createAndEmitNotification({
      title: `Stock Request Approved (${updated.requestCode})`,
      message: `${updated.requestedQty} × ${updated.partName} for ${updated.targetBranch} has been approved by ${actor}. Confirm or cancel in Incoming Stock.`,
      category: 'Incoming Stock',
      severity: 'success',
      targetRoles: ['Inventory Manager', 'Super Admin'],
      targetNavId: 'incoming-stock',
      referenceId: updated.requestCode,
      actorName: actor,
    });

    return stockRequestView.sendStockRequest(
      res,
      200,
      `Stock request ${updated.requestCode} approved and sent to Incoming Stock.`,
      updated,
    );
  } catch (error) {
    console.error('Approve stock request error:', error);
    return stockRequestView.sendError(
      res,
      500,
      'Failed to approve stock request.',
    );
  }
}

async function rejectStockRequest(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return stockRequestView.sendError(res, 400, 'Invalid stock request ID.');
    }

    const actor =
      (typeof req.body?.actorName === 'string' && req.body.actorName.trim()) ||
      req.user?.email ||
      'Super Admin';

    const updated = await StockRequest.findByIdAndUpdate(
      id,
      {
        $set: {
          status: 'Rejected',
          approvedBy: actor,
          actionNote:
            typeof req.body?.note === 'string' ? req.body.note.trim() : '',
          actionAt: formatDateNow(),
        },
      },
      { new: true },
    ).lean();

    if (!updated) {
      return stockRequestView.sendError(res, 404, 'Stock request not found.');
    }

    const formatted = stockRequestView.formatStockRequest(updated);
    emitToTargets([], 'stock-request:updated', {
      type: 'rejected',
      stockRequest: formatted,
    });

    await createAndEmitNotification({
      title: `Stock Request Rejected (${updated.requestCode})`,
      message: `Request for ${updated.requestedQty} × ${updated.partName} (${updated.targetBranch}) was rejected by ${actor}.`,
      category: 'Stock Request',
      severity: 'danger',
      targetRoles: ['Inventory Manager', 'Super Admin'],
      targetNavId: 'incoming-stock',
      referenceId: updated.requestCode,
      actorName: actor,
    });

    return stockRequestView.sendStockRequest(
      res,
      200,
      `Stock request ${updated.requestCode} rejected.`,
      updated,
    );
  } catch (error) {
    console.error('Reject stock request error:', error);
    return stockRequestView.sendError(
      res,
      500,
      'Failed to reject stock request.',
    );
  }
}

async function markTransferredStockRequest(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return stockRequestView.sendError(res, 400, 'Invalid stock request ID.');
    }

    const actor =
      (typeof req.body?.actorName === 'string' && req.body.actorName.trim()) ||
      req.user?.email ||
      'Super Admin';

    const updated = await StockRequest.findByIdAndUpdate(
      id,
      {
        $set: {
          status: 'Transferred',
          incomingStatus: 'Pending Confirmation',
          actionAt: formatDateNow(),
        },
      },
      { new: true },
    ).lean();

    if (!updated) {
      return stockRequestView.sendError(res, 404, 'Stock request not found.');
    }

    const formatted = stockRequestView.formatStockRequest(updated);
    emitToTargets([], 'stock-request:updated', {
      type: 'transferred',
      stockRequest: formatted,
    });

    await createAndEmitNotification({
      title: `Stock Dispatched (${updated.requestCode})`,
      message: `${updated.requestedQty} × ${updated.partName} has been dispatched to ${updated.targetBranch}. Open Incoming Stock to confirm receipt.`,
      category: 'Incoming Stock',
      severity: 'info',
      targetRoles: ['Inventory Manager', 'Super Admin'],
      targetNavId: 'incoming-stock',
      referenceId: updated.requestCode,
      actorName: actor,
    });

    return stockRequestView.sendStockRequest(
      res,
      200,
      `Stock request ${updated.requestCode} marked as transferred.`,
      updated,
    );
  } catch (error) {
    console.error('Mark transferred error:', error);
    return stockRequestView.sendError(
      res,
      500,
      'Failed to update stock request status.',
    );
  }
}

async function confirmIncomingStock(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return stockRequestView.sendError(res, 400, 'Invalid stock request ID.');
    }

    const actor =
      (typeof req.body?.actorName === 'string' && req.body.actorName.trim()) ||
      req.user?.email ||
      'Inventory Manager';

    const existing = await StockRequest.findById(id);
    if (!existing) {
      return stockRequestView.sendError(res, 404, 'Incoming stock item not found.');
    }
    if (existing.status !== 'Approved' && existing.status !== 'Transferred') {
      return stockRequestView.sendError(
        res,
        400,
        'Only approved or dispatched stock can be confirmed.',
      );
    }

    existing.incomingStatus = 'Confirmed';
    existing.confirmedBy = actor;
    existing.actionNote =
      typeof req.body?.note === 'string' ? req.body.note.trim() : '';
    existing.actionAt = formatDateNow();
    const updated = await existing.save();

    const formatted = stockRequestView.formatStockRequest(updated);
    emitToTargets([], 'stock-request:updated', {
      type: 'confirmed',
      stockRequest: formatted,
    });

    await createAndEmitNotification({
      title: `Incoming Stock Confirmed (${updated.requestCode})`,
      message: `${actor} confirmed receipt of ${updated.requestedQty} × ${updated.partName} at ${updated.targetBranch}.`,
      category: 'Incoming Stock',
      severity: 'success',
      targetRoles: ['Super Admin', 'Inventory Manager'],
      targetNavId: 'inventory',
      referenceId: updated.requestCode,
      actorName: actor,
    });

    return stockRequestView.sendStockRequest(
      res,
      200,
      `Confirmed receipt of ${updated.partName} (${updated.requestCode}).`,
      updated,
    );
  } catch (error) {
    console.error('Confirm incoming stock error:', error);
    return stockRequestView.sendError(
      res,
      500,
      'Failed to confirm incoming stock.',
    );
  }
}

async function cancelIncomingStock(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return stockRequestView.sendError(res, 400, 'Invalid stock request ID.');
    }

    const actor =
      (typeof req.body?.actorName === 'string' && req.body.actorName.trim()) ||
      req.user?.email ||
      'Inventory Manager';

    const existing = await StockRequest.findById(id);
    if (!existing) {
      return stockRequestView.sendError(res, 404, 'Incoming stock item not found.');
    }
    if (existing.status !== 'Approved' && existing.status !== 'Transferred') {
      return stockRequestView.sendError(
        res,
        400,
        'Only approved or dispatched stock can be cancelled.',
      );
    }

    existing.incomingStatus = 'Cancelled';
    existing.confirmedBy = actor;
    existing.actionNote =
      typeof req.body?.note === 'string' ? req.body.note.trim() : '';
    existing.actionAt = formatDateNow();
    const updated = await existing.save();

    const formatted = stockRequestView.formatStockRequest(updated);
    emitToTargets([], 'stock-request:updated', {
      type: 'cancelled',
      stockRequest: formatted,
    });

    await createAndEmitNotification({
      title: `Incoming Stock Cancelled (${updated.requestCode})`,
      message: `${actor} cancelled incoming stock ${updated.requestedQty} × ${updated.partName} (${updated.targetBranch})${updated.actionNote ? ` — Reason: ${updated.actionNote}` : ''}.`,
      category: 'Incoming Stock',
      severity: 'warning',
      targetRoles: ['Super Admin', 'Inventory Manager'],
      targetNavId: 'inventory',
      referenceId: updated.requestCode,
      actorName: actor,
    });

    return stockRequestView.sendStockRequest(
      res,
      200,
      `Cancelled incoming stock ${updated.requestCode}.`,
      updated,
    );
  } catch (error) {
    console.error('Cancel incoming stock error:', error);
    return stockRequestView.sendError(
      res,
      500,
      'Failed to cancel incoming stock.',
    );
  }
}

module.exports = {
  listStockRequests,
  createStockRequest,
  approveStockRequest,
  rejectStockRequest,
  markTransferredStockRequest,
  confirmIncomingStock,
  cancelIncomingStock,
};
