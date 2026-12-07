const { dataSource } = require("../db/data-source");
const appError = require("../utils/appError");
const { isValidString, isInteger, isValidUrl } = require("../utils/validUtils");
const { IsNull } = require("typeorm");

const courseRepo = dataSource.getRepository("Course");//課堂
const purchaseRepo = dataSource.getRepository("Purchase");//購買堂數
const bookingRepo = dataSource.getRepository("CourseBooking");//報名課程

const courseController = {
    //報名上課
    async courseBooking(req, res, next){
        const { id } = req.user;
        const { courseId } = req.params;
        if (!isValidString(courseId)) {
            return next(appError(400, "ID錯誤"));
        }
        // courseId 查無此課程 → 「ID錯誤」
        const couresData = await courseRepo.findOneBy({ id: courseId });
        if(!couresData){
            return next(appError(400,"ID錯誤"));
        }
        // 已有此課程的報名紀錄（含已取消） → 「已經報名過此課程」(設計取消報名的也算，不能再報名)
        const bookingData = await bookingRepo.findOneBy({
            user_id: id,
            course_id: courseId
        });
        console.log(bookingData);
        if(bookingData){
            return next(appError(400,"已經報名過此課程"));
        }
        // 剩餘堂數歸零（購買堂數加總 − 未取消報名數 ≤ 0，沒買過方案也算） → 「已無可使用堂數」
        // - 購買的堂數
        const purchaseData = await purchaseRepo.findBy({ user_id: id });
        const totalBuy = purchaseData.reduce((sum,item)=> sum + item.purchased_credits, 0);
        // - 實際花費堂數，未取消報名數(已花掉的點數)
        const used = await bookingRepo.count({
            where: {
                user_id: id,
                cancelled_at: IsNull()
            }
        });
        if(totalBuy - used <= 0){
            return next(appError(400,"已無可使用堂數"));
        }
        // 課程有效報名人數已達上限 → 「已達最大參加人數，無法參加」
        const bookingNum = await bookingRepo.count({
            where: {
                course_id: courseId,
                cancelled_at: IsNull()
            }
        });
        if(bookingNum >= couresData.max_participants) {
            return next(appError(400, "已達最大參加人數，無法參加"))
        }
        // 報名
        await bookingRepo.save({
            user_id: id,
            course_id: courseId
        });

        res.json({ status: "success", data: null });
    },
    // 刪除報名
    async delBooking(req, res, next){
        const { id } = req.user;
        const { courseId } = req.params;
        // 課程不存在、從未報名過、已經取消過 → 400「ID錯誤」
        const findBooking = await bookingRepo.findOneBy({
            user_id: id,
            course_id: courseId,
            cancelled_at: IsNull() // 拉出取消欄位為 null 的
        });
        console.log(findBooking);

        if(!findBooking) {
            return next(appError(400, "ID錯誤"))
        }
        findBooking.cancelled_at = new Date();
        await bookingRepo.save(findBooking);
        // await bookingRepo.delete(ID); // 完全刪除

        res.json({ status: "success", data: null })
    }
}
module.exports = courseController;