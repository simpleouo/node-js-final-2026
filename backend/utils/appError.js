const appError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

//= 方法一 =
module.exports = appError;
// const appError = require("./utils/appError");

//= 方法二 =
// module.exports = { appError };
// const { appError } = require("./utils/appError");