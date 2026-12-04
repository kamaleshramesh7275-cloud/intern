function checkRole(req, res, next) {
  const role = req.body && req.body.role;

  if (role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admins only." });
  }

  next();
}

module.exports = checkRole;
