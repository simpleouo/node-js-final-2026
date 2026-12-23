const cloudinary = require('cloudinary').v2;

// 設定 Cloudinary（建議放 .env）
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

//檔案上傳參考：https://cloudinary.com/documentation/node_image_and_video_upload
function uploadImageToCloudinary(fileBuffer){
    // 將 Buffer 上傳至 Cloudinary
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder: 'livefit' }, // 要存進去的資料夾設定
            (error, uploadResult) => { // 上傳完成後的 callback（會回傳包含 secure_url 的結果物件）
                if (error) return reject(error);
                resolve(uploadResult);
            }
        );
        // 把 multer 接到的圖片資料塞進去送出即可
        stream.end(fileBuffer);// fileBuffer = req.file.buffer
    });
}

module.exports = { uploadImageToCloudinary };
// 如果{ uploadImageToCloudinary } 呼叫時也必須
// const { uploadImageToCloudinary } = require(../utils/upload);
// 單一文件時，使用 module.exports = uploadImageToCloudinary;
// const uploadImageToCloudinary = require(../utils/upload); 這樣也不需解構