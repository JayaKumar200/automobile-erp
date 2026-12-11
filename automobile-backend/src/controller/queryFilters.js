function readQueryFilters(req, definitions) {
  const values = {};
  for (const [key, definition] of Object.entries(definitions)) {
    const raw = req.query?.[key];
    if (raw === undefined) {
      values[key] = '';
      continue;
    }
    if (typeof raw !== 'string') {
      return { error: `Invalid ${key} filter.` };
    }

    const value = raw.trim();
    const allValue =
      definition.allValue !== undefined
        ? definition.allValue
        : key === 'search'
          ? null
          : 'All';
    if (!value || (allValue !== null && value === allValue)) {
      values[key] = '';
      continue;
    }
    if (definition.values && !definition.values.includes(value)) {
      return { error: `Invalid ${key} filter.` };
    }
    values[key] = value;
  }
  return { values };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function addSearchFilter(filter, search, fields, includeId = false) {
  if (!search) return;
  const regex = new RegExp(escapeRegex(search), 'i');
  filter.$or = fields.map((field) => ({ [field]: regex }));
  if (includeId) {
    filter.$or.push({
      $expr: {
        $regexMatch: {
          input: { $toString: '$_id' },
          regex: escapeRegex(search),
          options: 'i',
        },
      },
    });
  }
}

module.exports = { readQueryFilters, escapeRegex, addSearchFilter };
