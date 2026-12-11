export const protect = (_req, _res, next) => {
  if (!_req.user) {
    _req.user = {
      sub: 'ksc-open',
      role: 'Super Admin',
      displayName: 'KSC Admin',
    };
  }
  next();
};

export const authorize = () => (_req, _res, next) => {
  next();
};
