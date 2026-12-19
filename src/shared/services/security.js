/**
 * Client-side Sensitive Document & Payout Vault Helpers
 * Strips raw KYC binary uploads (Aadhaar photo, PCC document, ID scans) and credentials before
 * persisting to browser localStorage. Only masked ID tails and verification flags are stored locally.
 */

export function maskSecret(value, visibleTail = 4) {
  const clean = String(value || '').trim();
  if (!clean) return '—';
  if (clean.length <= visibleTail) return '•'.repeat(clean.length);
  return `${'•'.repeat(Math.max(4, clean.length - visibleTail))}${clean.slice(-visibleTail)}`;
}

function maskIfUnmasked(value, visibleTail = 4) {
  const clean = String(value || '').trim();
  if (!clean) return '';
  if (clean.includes('•')) return clean;
  return maskSecret(clean, visibleTail);
}

export function sealSecret(plain) {
  return maskIfUnmasked(plain);
}

export function unsealSecret(stored) {
  if (!stored || typeof stored !== 'string') return stored || '';
  if (stored.startsWith('ZU_VAULT_v1:')) {
    // Legacy XOR format from earlier dev builds: return masked notice instead of decoding raw PII
    return '••••(legacy)';
  }
  return stored;
}

export function sealShopSecrets(shop) {
  if (!shop) return shop;
  const { partnerPassword: _omitPartnerPass, ...rest } = shop;
  return {
    ...rest,
    hasPartnerPassword: Boolean(_omitPartnerPass || shop.hasPartnerPassword),
    fssaiNumber: maskIfUnmasked(shop.fssaiNumber),
    gstNumber: maskIfUnmasked(shop.gstNumber),
    bankDetails: shop.bankDetails
      ? {
          ...shop.bankDetails,
          accountNumber: maskIfUnmasked(shop.bankDetails.accountNumber),
          ibanOrIfsc: maskIfUnmasked(shop.bankDetails.ibanOrIfsc),
        }
      : undefined,
  };
}

export function unsealShopSecrets(shop) {
  if (!shop) return shop;
  return {
    ...shop,
    fssaiNumber: unsealSecret(shop.fssaiNumber),
    gstNumber: unsealSecret(shop.gstNumber),
    bankDetails: shop.bankDetails
      ? {
          ...shop.bankDetails,
          accountNumber: unsealSecret(shop.bankDetails.accountNumber),
          ibanOrIfsc: unsealSecret(shop.bankDetails.ibanOrIfsc),
        }
      : undefined,
  };
}

export function sealRiderSecrets(boy) {
  if (!boy) return boy;
  const { idPhoto: _omitIdPhoto, ...rest } = boy;
  return {
    ...rest,
    hasIdPhoto: Boolean(_omitIdPhoto || boy.hasIdPhoto),
    drivingLicence: maskIfUnmasked(boy.drivingLicence),
    idProofNumber: maskIfUnmasked(boy.idProofNumber),
    bankDetails: boy.bankDetails
      ? {
          ...boy.bankDetails,
          accountNumber: maskIfUnmasked(boy.bankDetails.accountNumber),
          ibanOrIfsc: maskIfUnmasked(boy.bankDetails.ibanOrIfsc),
        }
      : undefined,
  };
}

export function unsealRiderSecrets(boy) {
  if (!boy) return boy;
  return {
    ...boy,
    drivingLicence: unsealSecret(boy.drivingLicence),
    idProofNumber: unsealSecret(boy.idProofNumber),
    bankDetails: boy.bankDetails
      ? {
          ...boy.bankDetails,
          accountNumber: unsealSecret(boy.bankDetails.accountNumber),
          ibanOrIfsc: unsealSecret(boy.bankDetails.ibanOrIfsc),
        }
      : undefined,
  };
}

export function sealEmployeeSecrets(emp) {
  if (!emp) return emp;
  const {
    password: _omitPass,
    passwordHash: _omitHash,
    aadhaarPhoto: _omitAadhaarPhoto,
    pccFile: _omitPccFile,
    idPhoto: _omitIdPhoto,
    ...rest
  } = emp;
  return {
    ...rest,
    hasAadhaarPhoto: Boolean(_omitAadhaarPhoto || emp.hasAadhaarPhoto),
    hasPccFile: Boolean(_omitPccFile || emp.pccFileName || emp.hasPccFile),
    aadhaarNumber: maskIfUnmasked(emp.aadhaarNumber),
    bankDetails: emp.bankDetails
      ? {
          ...emp.bankDetails,
          accountNumber: maskIfUnmasked(emp.bankDetails.accountNumber),
          ibanOrIfsc: maskIfUnmasked(emp.bankDetails.ibanOrIfsc),
        }
      : undefined,
  };
}

export function unsealEmployeeSecrets(emp) {
  if (!emp) return emp;
  return {
    ...emp,
    aadhaarNumber: unsealSecret(emp.aadhaarNumber),
    bankDetails: emp.bankDetails
      ? {
          ...emp.bankDetails,
          accountNumber: unsealSecret(emp.bankDetails.accountNumber),
          ibanOrIfsc: unsealSecret(emp.bankDetails.ibanOrIfsc),
        }
      : undefined,
  };
}

export function sealCustomerSecrets(customer) {
  if (!customer) return customer;
  const {
    password: _omitPass,
    aadhaarPhoto: _omitAadhaar,
    pccFile: _omitPcc,
    idPhoto: _omitId,
    ...rest
  } = customer;
  return {
    ...rest,
    ...(rest.aadhaarNumber ? { aadhaarNumber: maskIfUnmasked(rest.aadhaarNumber) } : {}),
  };
}

export function unsealCustomerSecrets(customer) {
  if (!customer) return customer;
  return {
    ...customer,
    ...(customer.aadhaarNumber ? { aadhaarNumber: unsealSecret(customer.aadhaarNumber) } : {}),
  };
}

export function sanitizeStaffSessionForStorage(session) {
  if (!session || typeof session !== 'object') return session;
  return sealEmployeeSecrets(session);
}
