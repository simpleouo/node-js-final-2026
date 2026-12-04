const isValidString = (value) =>
  typeof value === "string" && value.trim() !== "";
const isInteger = (value) =>
  typeof value === "number" && Number.isInteger(value);
const isValidPassword = (value) =>
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,16}$/.test(value);

// 圖片網址驗證
const isValidUrl = (url) => {
  if (typeof url !== "string" || url.trim().length === 0) {
    return false;
  }
  if (!url.trim().toLowerCase().startsWith("https://")) {
    return false;
  }
  return true;
};

module.exports = { isValidString, isInteger, isValidPassword, isValidUrl };