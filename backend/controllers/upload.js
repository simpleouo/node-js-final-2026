const { uploadImageToCloudinary } = require('../utils/upload');

async function uploadImage(req, res, next) {
  try {
    const result = await uploadImageToCloudinary(req.file.buffer);
    res.status(200).json({
      status: 'success',
      data: {
        image_url: result.secure_url
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { uploadImage };