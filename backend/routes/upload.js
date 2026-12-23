const router = require("express").Router();
const isAuth = require("../middlewares/isAuth");//驗證 token

const uploadSingleImage = require('../middlewares/upload');
const { uploadImage } = require('../controllers/upload');

router.post("/", isAuth, uploadSingleImage, uploadImage);

module.exports = router;

// 上傳圖片請參考順序
// 1. middlewares/upload.js 
// 使用 multer 檢測檔案大小與檔案限制，並存在暫時庫
// 2. utils/upload.js
// 使用 cloudinary 去上傳圖片。
// 3. controllers/upload.js
// 實際呼叫函式上傳圖片
// 4. routes/upload.js
// 設定上傳路由