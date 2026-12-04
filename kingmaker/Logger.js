function middleware(req, res, next) {
  console.log("URL METHOD", req.method);
  console.log("URL:", req.originalUrl);
  next();
}

module.exports = middleware;