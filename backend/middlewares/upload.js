const multer = require('multer');
const appError = require("../utils/appError");

// 設定 Multer（記憶體暫存、限 jpg/png、限 2MB）
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 2 * 1024 * 1024, // 2MB
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('FILE_TYPE_NOT_ALLOWED'));//建立錯誤新訊息
            // cb(new Error('僅支援 jpg / png 圖片格式'), false);
        }
    },
});
function uploadSingleImage(req, res, next){
    upload.single('file')(req, res, async (err) => {
        // 攔截檔案過大或格式不符的錯誤
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ status: 'failed', message: '檔案大小不可超過 2MB' });
        }
        if (err && err.message === 'FILE_TYPE_NOT_ALLOWED') {
            return next(appError(400, '僅接受 jpg 或 png 格式的圖片'));
        }
        if (err) {
            return res.status(400).json({ status: 'failed', message: err.message });
        }
        if (!req.file) {
            return res.status(400).json({ status: 'failed', message: '請上傳圖片檔案' });
        }
        // next() 在 Multer 完成前就被呼叫了，可能導致 controller 執行時 req.file 還不存在。
        // 應把 next() 移到 Multer callback 裡，並放在錯誤與檔案檢查都通過之後。
        next();
    });
}

module.exports = uploadSingleImage;