import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'zu-online-super-secret-jwt-key-change-in-prod';

export function signToken(payload, expiresIn = process.env.JWT_EXPIRES_IN || '7d') {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ ok: false, error: 'Authentication required' });
  }
  try {
    req.user = verifyToken(token);
    return next();
  } catch {
    return res.status(401).json({ ok: false, error: 'Invalid or expired token' });
  }
}

export function requireStaff(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'staff' && req.user?.role !== 'admin') {
      return res.status(403).json({ ok: false, error: 'Staff access required' });
    }
    return next();
  });
}

export function requirePermission(mainId, subId = null) {
  return (req, res, next) => {
    requireStaff(req, res, () => {
      if (req.user?.isSuperAdmin) return next();
      const perms = Array.isArray(req.user?.permissions) ? req.user.permissions : [];
      if (!perms.includes(mainId)) {
        return res.status(403).json({ ok: false, error: `Missing permission: ${mainId}` });
      }
      if (subId) {
        const subMap = req.user?.subPermissions || {};
        const allowedSubs = Array.isArray(subMap[mainId]) ? subMap[mainId] : [];
        // Empty array in subMap means all sub-permissions for that module if mainId is granted, unless explicitly restricted
        if (allowedSubs.length > 0 && !allowedSubs.includes(subId)) {
          return res.status(403).json({ ok: false, error: `Missing sub-permission: ${mainId}.${subId}` });
        }
      }
      return next();
    });
  };
}
