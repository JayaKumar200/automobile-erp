const mongoose = require('mongoose');
const SparePart = require('../model/sparePart.model');
const StockTransfer = require('../model/stockTransfer.model');
const StockRequest = require('../model/stockRequest.model');
const inventoryView = require('../view/inventory.view');
const { createAndEmitNotification } = require('./notification.controller');
const { emitToTargets } = require('../socket/socketServer');
const { readQueryFilters, addSearchFilter } = require('./queryFilters');

const PART_CATEGORIES = [
  'Braking System',
  'Engine Service',
  'Filters & Fluids',
  'EV Thermal',
  'Suspension',
  'Electrical',
];
const TRANSFER_STATUSES = ['Dispatched', 'In Transit', 'Received', 'Rejected'];

function formatShortToday() {
  return new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatNowLabel() {
  return new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function listParts(req, res) {
  try {
    const parsed = readQueryFilters(req, {
      search: {},
      category: { values: PART_CATEGORIES },
      health: { values: ['Low Stock', 'Optimal', 'Overstock'] },
    });
    if (parsed.error) return inventoryView.sendError(res, 400, parsed.error);
    const { search, category, health } = parsed.values;
    const filter = {};
    if (category) filter.category = category;
    if (health === 'Low Stock') {
      filter.$expr = { $lte: ['$availableCount', '$minCount'] };
    } else if (health === 'Optimal') {
      filter.$expr = {
        $and: [
          { $gt: ['$availableCount', '$minCount'] },
          { $lt: ['$availableCount', '$maxCount'] },
        ],
      };
    } else if (health === 'Overstock') {
      filter.$expr = {
        $and: [
          { $gt: ['$availableCount', '$minCount'] },
          { $gte: ['$availableCount', '$maxCount'] },
        ],
      };
    }
    addSearchFilter(filter, search, ['name', 'sku', 'barcode', 'brand']);
    const parts = await SparePart.find(filter).sort({ createdAt: -1 }).lean();
    return inventoryView.sendPartsList(res, parts);
  } catch (error) {
    console.error('List parts error:', error);
    return inventoryView.sendError(res, 500, 'Failed to fetch spare parts.');
  }
}

async function createPart(req, res) {
  try {
    const b = req.body || {};
    if (!b.name || !b.sku || !b.barcode) {
      return inventoryView.sendError(
        res,
        400,
        'Part name, SKU, and barcode are required.',
      );
    }

    const created = await SparePart.create({
      name: String(b.name).trim(),
      sku: String(b.sku).trim(),
      barcode: String(b.barcode).trim(),
      category: b.category || 'Engine Service',
      brand: String(b.brand || '').trim(),
      binLocation: String(b.binLocation || '').trim(),
      availableCount: Number(b.availableCount ?? 0),
      minCount: Number(b.minCount ?? 5),
      maxCount: Number(b.maxCount ?? 50),
      purchasingPrice: Number(b.purchasingPrice ?? 0),
      sellingPrice: Number(b.sellingPrice ?? 0),
      lastUpdated: formatShortToday(),
    });

    return inventoryView.sendPartSuccess(
      res,
      201,
      'Spare part added to database.',
      created,
    );
  } catch (error) {
    console.error('Create part error:', error);
    return inventoryView.sendError(res, 500, 'Failed to create spare part.');
  }
}

async function adjustPart(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return inventoryView.sendError(res, 400, 'Invalid part id.');
    }

    const part = await SparePart.findById(id);
    if (!part) {
      return inventoryView.sendError(res, 404, 'Spare part not found.');
    }

    const b = req.body || {};
    const qty = Number(b.quantity ?? 0);
    const nextCount =
      b.mode === 'add'
        ? part.availableCount + qty
        : Math.max(0, part.availableCount - qty);

    part.availableCount = nextCount;
    if (b.minCount !== undefined) part.minCount = Number(b.minCount);
    if (b.maxCount !== undefined) part.maxCount = Number(b.maxCount);
    if (b.purchasingPrice !== undefined)
      part.purchasingPrice = Number(b.purchasingPrice);
    if (b.sellingPrice !== undefined)
      part.sellingPrice = Number(b.sellingPrice);
    part.lastUpdated = formatShortToday();

    await part.save();
    return inventoryView.sendPartSuccess(
      res,
      200,
      'Stock level adjusted.',
      part,
    );
  } catch (error) {
    console.error('Adjust part error:', error);
    return inventoryView.sendError(res, 500, 'Failed to adjust spare part.');
  }
}

async function listTransfers(req, res) {
  try {
    const parsed = readQueryFilters(req, {
      search: {},
      branch: {},
      status: { values: TRANSFER_STATUSES },
    });
    if (parsed.error) return inventoryView.sendError(res, 400, parsed.error);
    const { search, branch, status } = parsed.values;
    const filter = {};
    if (branch) filter.targetBranch = branch;
    if (status) filter.status = status;
    addSearchFilter(filter, search, [
      'transferCode',
      'partName',
      'barcode',
      'targetManager',
      'targetBranch',
      'dispatchedBy',
      'note',
    ], true);
    const transfers = await StockTransfer.find(filter)
      .sort({ createdAt: -1 })
      .lean();
    return inventoryView.sendTransfersList(res, transfers);
  } catch (error) {
    console.error('List transfers error:', error);
    return inventoryView.sendError(res, 500, 'Failed to fetch stock transfers.');
  }
}

async function createTransfer(req, res) {
  try {
    const b = req.body || {};
    const qty = Number(b.quantity ?? 0);
    if (!b.partId || qty <= 0 || !b.targetManager || !b.targetBranch) {
      return inventoryView.sendError(
        res,
        400,
        'Part, positive quantity, target manager, and branch are required.',
      );
    }

    let part = null;
    if (mongoose.isValidObjectId(b.partId)) {
      part = await SparePart.findById(b.partId);
    }

    if (part) {
      part.availableCount = Math.max(0, part.availableCount - qty);
      part.lastUpdated = formatShortToday();
      await part.save();
    }

    if (b.requestId && mongoose.isValidObjectId(b.requestId)) {
      await StockRequest.findByIdAndUpdate(b.requestId, {
        $set: {
          status: 'Transferred',
          incomingStatus: 'Pending Confirmation',
          actionAt: new Date(),
        },
      });
    }

    const createdTransfer = await StockTransfer.create({
      transferredAt: formatNowLabel(),
      partId: b.partId,
      partName: part?.name || String(b.partName || 'Spare Part'),
      barcode: part?.barcode || String(b.barcode || ''),
      quantity: qty,
      targetManager: String(b.targetManager).trim(),
      targetManagerEmail: String(b.targetManagerEmail || '').trim().toLowerCase(),
      dispatchedBy: String(b.dispatchedBy || req.user?.email || 'Super Admin').trim(),
      targetBranch: String(b.targetBranch).trim(),
      requestId: b.requestId ? String(b.requestId) : '',
      note: String(b.note || 'Stock transfer dispatch').trim(),
      status: 'Dispatched',
      managerDecision: 'Pending',
    });

    const formattedTransfer = inventoryView.formatTransfer(createdTransfer);
    const formattedPart = part ? inventoryView.formatPart(part) : null;
    emitToTargets([], 'stock-transfer:updated', {
      type: 'created',
      transfer: formattedTransfer,
      ...(formattedPart ? { part: formattedPart } : {}),
    });

    await createAndEmitNotification({
      title: `Stock Transferred to ${createdTransfer.targetManager}`,
      message: `${createdTransfer.dispatchedBy} transferred ${createdTransfer.quantity} × ${createdTransfer.partName} to ${createdTransfer.targetManager} (${createdTransfer.targetBranch}). Review to Accept or Reject.`,
      category: 'Stock Transfer',
      severity: 'info',
      targetRoles: ['Inventory Manager'],
      targetNavId: 'incoming-stock',
      referenceId: createdTransfer._id.toString(),
      actorName: createdTransfer.dispatchedBy,
    });

    return inventoryView.sendTransferSuccess(
      res,
      201,
      'Stock transfer dispatched.',
      { transfer: createdTransfer, part },
    );
  } catch (error) {
    console.error('Create transfer error:', error);
    return inventoryView.sendError(res, 500, 'Failed to create stock transfer.');
  }
}

async function updateTransferStatus(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return inventoryView.sendError(res, 400, 'Invalid transfer id.');
    }
    const status = req.body?.status;
    if (!['Dispatched', 'In Transit', 'Received'].includes(status)) {
      return inventoryView.sendError(res, 400, 'Invalid transfer status.');
    }

    const updated = await StockTransfer.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true },
    ).lean();
    if (!updated) {
      return inventoryView.sendError(res, 404, 'Stock transfer not found.');
    }

    return inventoryView.sendTransferSuccess(
      res,
      200,
      'Transfer status updated.',
      { transfer: updated, part: null },
    );
  } catch (error) {
    console.error('Update transfer status error:', error);
    return inventoryView.sendError(
      res,
      500,
      'Failed to update transfer status.',
    );
  }
}

async function respondTransfer(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return inventoryView.sendError(res, 400, 'Invalid transfer id.');
    }

    const decision = req.body?.decision;
    if (!['Accepted', 'Rejected'].includes(decision)) {
      return inventoryView.sendError(
        res,
        400,
        'Decision must be Accepted or Rejected.',
      );
    }

    const transfer = await StockTransfer.findById(id);
    if (!transfer) {
      return inventoryView.sendError(res, 404, 'Stock transfer not found.');
    }
    if (
      transfer.managerDecision &&
      transfer.managerDecision !== 'Pending'
    ) {
      return inventoryView.sendError(
        res,
        409,
        `This stock transfer has already been ${transfer.managerDecision.toLowerCase()}.`,
      );
    }

    const actorName =
      (typeof req.body?.actorName === 'string' && req.body.actorName.trim()) ||
      transfer.targetManager ||
      req.user?.email ||
      'Inventory Manager';
    const note =
      typeof req.body?.note === 'string' ? req.body.note.trim() : '';

    transfer.managerDecision = decision;
    transfer.status = decision === 'Accepted' ? 'Received' : 'Rejected';
    transfer.decidedBy = actorName;
    transfer.decidedAt = formatNowLabel();
    transfer.decisionNote = note;
    await transfer.save();

    let updatedPart = null;
    if (
      decision === 'Rejected' &&
      transfer.partId &&
      mongoose.isValidObjectId(transfer.partId)
    ) {
      const part = await SparePart.findById(transfer.partId);
      if (part) {
        part.availableCount = Number(part.availableCount ?? 0) + transfer.quantity;
        part.lastUpdated = formatShortToday();
        await part.save();
        updatedPart = part;
      }
    }

    const formattedTransfer = inventoryView.formatTransfer(transfer);
    const formattedPart = updatedPart
      ? inventoryView.formatPart(updatedPart)
      : null;

    emitToTargets([], 'stock-transfer:updated', {
      type: decision === 'Accepted' ? 'accepted' : 'rejected',
      transfer: formattedTransfer,
      ...(formattedPart ? { part: formattedPart } : {}),
    });

    await createAndEmitNotification({
      title:
        decision === 'Accepted'
          ? `Stock Transfer Accepted (${transfer.partName})`
          : `Stock Transfer Rejected (${transfer.partName})`,
      message:
        decision === 'Accepted'
          ? `${actorName} accepted ${transfer.quantity} × ${transfer.partName} for ${transfer.targetBranch}.${note ? ` Note: ${note}` : ''}`
          : `${actorName} rejected ${transfer.quantity} × ${transfer.partName} for ${transfer.targetBranch} (stock restored).${note ? ` Reason: ${note}` : ''}`,
      category: 'Stock Transfer',
      severity: decision === 'Accepted' ? 'success' : 'danger',
      targetRoles: ['Super Admin'],
      targetNavId: 'stock-transfer',
      referenceId: transfer._id.toString(),
      actorName,
    });

    return inventoryView.sendTransferSuccess(
      res,
      200,
      decision === 'Accepted'
        ? 'Transferred stock accepted.'
        : 'Transferred stock rejected.',
      { transfer, part: updatedPart },
    );
  } catch (error) {
    console.error('Respond transfer error:', error);
    return inventoryView.sendError(
      res,
      500,
      'Failed to record stock transfer response.',
    );
  }
}

module.exports = {
  listParts,
  createPart,
  adjustPart,
  listTransfers,
  createTransfer,
  updateTransferStatus,
  respondTransfer,
};
