const mongoose = require('mongoose');

const roleSchema = new mongoose.Schema(
  {
    code: { type: String, trim: true, default: '' },
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: '', trim: true },
    isDefault: { type: Boolean, default: false },
    modules: { type: [String], default: [] },
    createdAtLabel: { type: String, default: '' },
  },
  { timestamps: true },
);

const Role = mongoose.model('Role', roleSchema);

module.exports = Role;
