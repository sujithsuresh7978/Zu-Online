/**
 * Client-side Sensitive Document & Payout Vault Helpers
 * Seals PII, KYC document IDs, bank accounts & partner passwords before localStorage persistence,
 * and provides masked display strings until explicitly revealed by authorized Admin.
 */

const VAULT_PREFIX = 'ZU_VAULT_v1:';
const SALT = 'zu-online-sec-2026';

export function sealSecret(plain) {
  if (!plain || typeof plain !== 'string') return plain || '';
  if (plain.startsWith(VAULT_PREFIX)) return plain;
  try {
    const bytes = new TextEncoder().encode(plain);
    const keyBytes = new TextEncoder().encode(SALT);
    const xored = bytes.map((b, i) => b ^ keyBytes[i % keyBytes.length]);
    let bin = '';
    xored.forEach((b) => {
      bin += String.fromCharCode(b);
    });
    return `${VAULT_PREFIX}${btoa(bin)}`;
  } catch {
    return plain;
  }
}

export function unsealSecret(stored) {
  if (!stored || typeof stored !== 'string') return stored || '';
  if (!stored.startsWith(VAULT_PREFIX)) return stored;
  try {
    const b64 = stored.slice(VAULT_PREFIX.length);
    const bin = atob(b64);
    const keyBytes = new TextEncoder().encode(SALT);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      out[i] = bin.charCodeAt(i) ^ keyBytes[i % keyBytes.length];
    }
    return new TextDecoder().decode(out);
  } catch {
    return '';
  }
}

export function maskSecret(value, visibleTail = 4) {
  const clean = String(value || '').trim();
  if (!clean) return '—';
  if (clean.length <= visibleTail) return '•'.repeat(clean.length);
  return `${'•'.repeat(Math.max(4, clean.length - visibleTail))}${clean.slice(-visibleTail)}`;
}

export function sealShopSecrets(shop) {
  if (!shop) return shop;
  return {
    ...shop,
    fssaiNumber: sealSecret(shop.fssaiNumber),
    gstNumber: sealSecret(shop.gstNumber),
    partnerPassword: sealSecret(shop.partnerPassword),
    bankDetails: shop.bankDetails
      ? {
          ...shop.bankDetails,
          accountNumber: sealSecret(shop.bankDetails.accountNumber),
          ibanOrIfsc: sealSecret(shop.bankDetails.ibanOrIfsc),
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
    partnerPassword: unsealSecret(shop.partnerPassword),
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
  return {
    ...boy,
    drivingLicence: sealSecret(boy.drivingLicence),
    idProofNumber: sealSecret(boy.idProofNumber),
    idPhoto: sealSecret(boy.idPhoto),
    bankDetails: boy.bankDetails
      ? {
          ...boy.bankDetails,
          accountNumber: sealSecret(boy.bankDetails.accountNumber),
          ibanOrIfsc: sealSecret(boy.bankDetails.ibanOrIfsc),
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
    idPhoto: unsealSecret(boy.idPhoto),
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
  return {
    ...emp,
    password: sealSecret(emp.password),
    aadhaarNumber: sealSecret(emp.aadhaarNumber),
    aadhaarPhoto: sealSecret(emp.aadhaarPhoto),
    pccFile: sealSecret(emp.pccFile),
    bankDetails: emp.bankDetails
      ? {
          ...emp.bankDetails,
          accountNumber: sealSecret(emp.bankDetails.accountNumber),
          ibanOrIfsc: sealSecret(emp.bankDetails.ibanOrIfsc),
        }
      : undefined,
  };
}

export function unsealEmployeeSecrets(emp) {
  if (!emp) return emp;
  return {
    ...emp,
    password: unsealSecret(emp.password),
    aadhaarNumber: unsealSecret(emp.aadhaarNumber),
    aadhaarPhoto: unsealSecret(emp.aadhaarPhoto),
    pccFile: unsealSecret(emp.pccFile),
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
  return {
    ...customer,
    password: sealSecret(customer.password),
  };
}

export function unsealCustomerSecrets(customer) {
  if (!customer) return customer;
  return {
    ...customer,
    password: unsealSecret(customer.password),
  };
}
