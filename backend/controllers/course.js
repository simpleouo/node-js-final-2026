const { dataSource } = require("../db/data-source");
const appError = require("../utils/appError");
const { isValidString, isInteger, isValidUrl } = require("../utils/validUtils");

const courseRepo = dataSource.getRepository("Course");

const courseController = {
    //報名上課
    async courseBooking(req, res, next){
        // const userData = req.user;
        // const couresData = await courseRepo.findOne({
        //     where: { user_id: userData.id },// 是 user 欄位比對
        // });
        //= ！！！！ =
        console.log(123);
        res.json({ status: "success", data: null });
    }
}
module.exports = courseController;