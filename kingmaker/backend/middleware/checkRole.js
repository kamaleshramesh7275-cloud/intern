
const checkRole = (req, res, next) => {
  const role = req.body.role;

  if (role !== "admin") {
    return res.status(403).json({
      message: "Only admin can perform this action",
    });
  }

  next();
};

export default checkRole;





