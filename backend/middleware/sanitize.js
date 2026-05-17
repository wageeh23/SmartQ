// Recursively strip HTML tags from strings to prevent XSS stored in DB
const stripTags = (val) => {
  if (typeof val === 'string') return val.replace(/<[^>]*>/g, '').trim();
  if (Array.isArray(val))     return val.map(stripTags);
  if (val && typeof val === 'object') {
    return Object.fromEntries(Object.entries(val).map(([k, v]) => [k, stripTags(v)]));
  }
  return val;
};

export const sanitizeBody = (req, res, next) => {
  if (req.body) req.body = stripTags(req.body);
  next();
};
