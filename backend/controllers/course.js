const { dataSource } = require("../db/data-source");
const courseRepo = dataSource.getRepository("Course");
const appError = require("../utils/appError");
const { isValidString, isInteger, isValidUrl } = require("../utils/validUtils");

const courseController = {
    async getCourse(req, res, next){
        const userData = req.user;
        const couresData = await courseRepo.findOne({
            where: { user_id: userData.id },// 是 user 欄位比對
        });
        res.json({ status: "success", data: couresData });
    }
}
module.exports = courseController;