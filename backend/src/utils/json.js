export function parseJson(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function toJson(value, fallback = '[]') {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

export function serializeFoodCategory(fc) {
  return {
    ...fc,
    subCategories: parseJson(fc.subCategories, []),
  };
}

export function serializeFoodItem(item) {
  return {
    ...item,
    variants: parseJson(item.variants, []),
    addonGroups: parseJson(item.addonGroups, []),
  };
}

export function serializeOrder(order) {
  return {
    ...order,
    items: parseJson(order.items, []),
    chatThreads: parseJson(order.chatThreads, { customer: [], shop: [], boy: [] }),
    adminMessages: parseJson(order.adminMessages, []),
  };
}

export function serializeEmployee(emp) {
  const { passwordHash, ...safe } = emp;
  return {
    ...safe,
    incentives: parseJson(emp.incentives, []),
    payoutLedger: parseJson(emp.payoutLedger, []),
    incrementHistory: parseJson(emp.incrementHistory, []),
    bankDetails: parseJson(emp.bankDetails, {}),
    permissions: parseJson(emp.permissions, []),
    subPermissions: parseJson(emp.subPermissions, {}),
    assignedShopIds: parseJson(emp.assignedShopIds, []),
  };
}

export function serializeCustomer(cust) {
  return {
    ...cust,
    savedAddresses: parseJson(cust.savedAddresses, []),
  };
}
