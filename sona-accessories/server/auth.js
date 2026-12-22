const jwt = require("jsonwebtoken");
const SECRET = process.env.JWT_SECRET || "development-only-change-this-secret";
function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ message: "Please sign in to continue." });
  try { req.user = jwt.verify(token, SECRET); next(); }
  catch { return res.status(401).json({ message: "Your session expired. Please sign in again." }); }
}
function optionalAuth(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (token) { try { req.user = jwt.verify(token, SECRET); } catch { /* guest checkout remains available */ } }
  next();
}
function admin(req, res, next) {
  if (req.user?.role !== "admin") return res.status(403).json({ message: "Admin access required." });
  next();
}
module.exports = { auth, optionalAuth, admin, SECRET };
