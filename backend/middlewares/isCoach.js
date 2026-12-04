const appError = require("../utils/appError");

function isCoach(req, res, next) {
  if (!req.user || req.user.role !== "COACH") {
    // 語意上「有登入但無權限」應為 403，但本作業測試規定統一用 401。
    return next(appError(401, "使用者尚未成為教練"));
  }
  next();
}
module.exports = isCoach;