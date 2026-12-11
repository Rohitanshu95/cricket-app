export const protect = (req, _res, next) => {
  if (!req.user) {
    req.user = {
      sub: null,
      role: 'Super Admin',
      displayName: 'KSC Admin',
    };
  }
  next();
};

export const authorize = () => (_req, _res, next) => {
  next();
};
