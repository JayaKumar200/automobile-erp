const OfficeSettings = require('../model/settings.model');
const settingsView = require('../view/settings.view');

const ALLOWED_FIELDS = [
  'organizationName',
  'tagline',
  'logoUrl',
  'profileImageUrl',
  'officeName',
  'gstin',
  'phone',
  'email',
  'address',
  'city',
  'state',
  'country',
  'pincode',
  'bankName',
  'accountHolderName',
  'accountNumber',
  'ifscCode',
  'bankBranch',
  'accountType',
  'upiId',
];

async function getSettings(req, res) {
  try {
    let doc = await OfficeSettings.findOne({ singletonKey: 'default' }).lean();
    if (!doc) {
      doc = await OfficeSettings.create({ singletonKey: 'default' });
    }
    return settingsView.sendSettings(res, doc);
  } catch (error) {
    console.error('Get settings error:', error);
    return settingsView.sendError(res, 500, 'Failed to load office settings.');
  }
}

async function updateSettings(req, res) {
  try {
    const updatePayload = {};
    for (const field of ALLOWED_FIELDS) {
      if (req.body && req.body[field] !== undefined) {
        updatePayload[field] = req.body[field];
      }
    }

    const updated = await OfficeSettings.findOneAndUpdate(
      { singletonKey: 'default' },
      { $set: updatePayload, $setOnInsert: { singletonKey: 'default' } },
      { new: true, upsert: true, runValidators: true },
    ).lean();

    return settingsView.sendSettings(
      res,
      updated,
      'Office settings saved to database.',
    );
  } catch (error) {
    console.error('Update settings error:', error);
    return settingsView.sendError(res, 500, 'Failed to save office settings.');
  }
}

module.exports = {
  getSettings,
  updateSettings,
};
