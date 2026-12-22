const { dataSource } = require("../db/data-source");
const appError = require("../utils/appError");
const { isValidString, isInteger, isValidUrl } = require("../utils/validUtils");
// 可以將使用到的資料庫放置外層共用，不用再 function 裡一直呼叫
const { In, And, MoreThanOrEqual, LessThan, IsNull } = require("typeorm");
const userRepo = dataSource.getRepository("User");//EntitySchema 的 name
const coachRepo = dataSource.getRepository("Coach");
const skillRepo = dataSource.getRepository("Skill");
const coachSkillRepo = dataSource.getRepository("CoachSkill");

const courseRepo = dataSource.getRepository("Course");

// = M6 = 取得所有方案
const packageRepo = dataSource.getRepository("Package");
const bookingRepo = dataSource.getRepository("CourseBooking");

const adminCoachController = {
    //= 關聯表呼叫方法 =
    async allCoach(req, res, next){
        const coaches = await dataSource.getRepository("Coach").find({
            // 1. 修改為物件語法：告訴 TypeORM 要連集（JOIN）哪一個關聯名稱
            relations: {
                user: true,//下面多寫條件可以指定顯示欄位，如果沒有寫就是拉出全部
                coachSkills: true
            }, 
            // 2. 指定 Coach 以及關聯的 User 表中各自要顯示的欄位
            select: {
                id: true, experience_years: true, description: true, profile_image_url: true, user_id: true,
                // 對應到 relations 裡的 user 物件，再點進去選欄位
                // user: {
                //     id: true,   // 通常建議把關聯表的主鍵也選出來
                //     name: true,
                //     email: true
                // }
            },
        });
        res.json({ status: "success", data: coaches });
    },
    async beCoach(req, res, next){
        // 這裡的做法是，升級為教練，要在教練表裡面新增一筆教練資料，並用 user_id 關聯 user 資料表
        const { userId } = req.params;
        const { experience_years, description, profile_image_url } = req.body;

        if (!isValidString(userId)) {
            return next(appError(400, "id不正確"));
        }
        
        if(!isInteger(experience_years)){// || !isValidUrl(profile_image_url) - 測試會空值先關起來
            return next(appError(400, "欄位未填寫正確"));
        }

        const findUser = await userRepo.findOneBy({ id: userId });
        if(!findUser){
            return next(appError(400, "使用者不存在"));
        }

        if (findUser.role === "COACH") {
            return next(appError(409, "使用者已經是教練"));
        }

        findUser.role = "COACH";
        const beCoach = await userRepo.save(findUser);
        
        const newCoachData = {
            user_id: userId, // ← 直接傳入字串，不需要包成物件，多開的欄位
            // user: { id: userId }, // ← 帶入物件也可以，relations 的欄位
            experience_years,
            description: description.trim(),
            profile_image_url: profile_image_url ? profile_image_url.trim() : profile_image_url
        }
        const newCoach = await coachRepo.save(newCoachData);

        res.status(201).json({
            status: "success",
            data: {
                user: {
                    name: beCoach.name,
                    role: beCoach.role
                },
                coach: newCoach
            },
        })
    },

    async getCoach(req, res, next){
        // 這裡有驗證是否登入跟是否是教練
        const userData = req.user;
        const coachData = await coachRepo.findOne({
            where: { user_id: userData.id },// 是 user 欄位比對
            relations: { coachSkills: true },
            // select:{
            //     coachSkills:{ id: true }
            // }
        });
        const { id, experience_years, description, profile_image_url, coachSkills } = coachData;
        const skill_ids = coachSkills.map(item => item.skill_id);

        res.status(200).json({
            status: "success",
            data: {
                id,//這是教練表的 id，不是 userId 
                experience_years,
                description,
                profile_image_url,
                skill_ids
            }
        })
    },

    async updateCoach(req, res, next){
        const userData = req.user;//靠 token 取得的資料
        console.log(userData);
        const userId = userData.id;

        const { experience_years, description, profile_image_url, skill_ids } = req.body;

        if(!isInteger(experience_years) || !isValidString(description) || !isValidUrl(profile_image_url)|| !skill_ids.length){
            return next(appError(400, "欄位未填寫正確"));
        }
        // 先修改 coach 表
        const findCoach = await coachRepo.findOneBy({ user_id: userId });
        if(!findCoach){
            return next(appError(400, "使用者不存在"));
        }
        // console.log(findCoach);  
        const coachId = findCoach.id;

        const updateCoach = await coachRepo.update(coachId, {
            experience_years,
            description,
            profile_image_url
        });
        // console.log(updateCoach);// UpdateResult { generatedMaps: [], raw: [], affected: 1 }
        // affected: 1 - 一筆更新成功

        // 再修改 coackSkill 關聯表，取 user 表就會自己去抓
        // 使用開啟外來鍵的欄位就好
        const delCoachSkill = await coachSkillRepo.delete({ coach_id: coachId });
        // console.log(delCoachSkill);// DeleteResult { raw: [], affected: 0 }
        // affected: 1 - 一筆刪除成功

        // 雖然資料庫會讓有設置外來鍵的欄位自動去比對是否有存在連結欄位的ID是否存在
        // 但可以也自行判斷，給前端正確錯誤資訊
        const validSkills = await skillRepo.findBy({
            id: In(skill_ids),
            // is_active: true // 甚至可以加上商業邏輯限制
        });
        if (validSkills.length !== skill_ids.length) {
            return next(appError(400,"輸入的技能不存在"));
            // 找出到底哪個 ID 無效 (選做，增加除錯便利性)
            // const validIds = validSkills.map(s => s.id);
            // console.log(validIds);
            // const invalidIds = skill_ids.filter(id => !validIds.includes(id));
            // console.log(invalidIds);
        }

        if(skill_ids.length > 0){
            const newLinks = skill_ids.map(id => ({
                coach_id: coachId,
                skill_id: id
            }));
            // console.log(newLinks);
            const skills = await coachSkillRepo.insert(newLinks); 
            // console.log(skills);//返回表的Id
        }

        res.json({
            status: "success",
            data: {
                id: coachId,
                experience_years,
                description,
                profile_image_url,
                skill_ids
            }
        })
    },

    async getCoachCourse(req, res, next){
        const userData = req.user;
        const couresData = await courseRepo.find({
            where: { user_id: userData.id },// 是 user 欄位比對
        });
        console.log(couresData);
        res.json({ status: "success", data: couresData });
    },

    async addCoachCourse(req, res, next){
        console.log(123);
        const userData = req.user;
        console.log(userData);
        const { skill_id, name, description, start_at, end_at, max_participants, meeting_url } = req.body;

        if(!isValidString(skill_id) || !isValidString(name) || !isValidString(description) || !isValidString(start_at) || !isValidString(end_at) || !isInteger(max_participants) || !isValidUrl(meeting_url)){
            return next(appError(400, "欄位未填寫正確"));
        }

        const validSkill = await skillRepo.findOneBy({ id: skill_id });
        if(!validSkill){
            return next(appError(400, "輸入的技能不存在"));
        }

        const hasName = await courseRepo.existsBy({ name });
        if (hasName) {
            return next(appError(400, "課程名稱已存在"));
        }

        const newCourse = {
            user_id: userData.id,
            skill_id,
            name,
            description,
            start_at,
            end_at,
            max_participants,
            meeting_url
        }
        const addCourse = await courseRepo.save(newCourse);

        const { id, user_id, created_at, updated_at } = addCourse;
        res.status(201).json({
            status: "success",
            data: {
                course: { id, user_id, skill_id, name, description, start_at, end_at, max_participants, meeting_url, created_at, updated_at }
            }
        });
    },

    async getOneCoachCourse(req, res, next){
        const { courseId } = req.params;
        const userData = req.user;

        const findCourse = await courseRepo.findOneBy({ id: courseId });
        if(!findCourse || userData.id !== findCourse.user_id){
            return next(appError(400, "課程不存在"));
        }

        res.json({
            status: "success",
            data: findCourse
        });
    },

    async putCoachCourse(req, res, next){
        const userData = req.user;
        const { courseId } = req.params;
        const findCourse = await courseRepo.findOneBy({ id: courseId });
        if(!findCourse || userData.id !== findCourse.user_id ){
            return next(appError(400, "課程不存在"));
        }

        const { skill_id, name, description, start_at, end_at, max_participants, meeting_url } = req.body;

        if(!isValidString(skill_id) || !isValidString(name) || !isValidString(description) || !isValidString(start_at) || !isValidString(end_at) || !isInteger(max_participants) || !isValidUrl(meeting_url)){
            return next(appError(400, "欄位未填寫正確"));
        }

        const validSkill = await skillRepo.findOneBy({ id: skill_id });
        if(!validSkill){
            return next(appError(400, "輸入的技能不存在"));
        }

        // const hasName = await courseRepo.existsBy({ name });
        // if (hasName) {
        //     return next(appError(400, "課程名稱已存在"));
        // }

        findCourse.skill_id = skill_id;
        findCourse.name = name;
        findCourse.description = description;
        findCourse.start_at = start_at;
        findCourse.end_at = end_at;
        findCourse.max_participants = max_participants;
        findCourse.meeting_url = meeting_url;

        const setCourse = await courseRepo.save(findCourse);

        const { id, user_id, created_at, updated_at } = setCourse;
        
        res.json({
            status: "success",
            data:{
                course: { id, user_id, skill_id, name, description, start_at, end_at, max_participants, meeting_url, created_at, updated_at }
            }
        });
    },
    // = M6 =
    async getRevenue(req, res, next){
        const { month } = req.query;
        const { id } = req.user;
        console.log(month,id);
        const month_map = {
            january: 1,
            february: 2,
            march: 3,
            april: 4,
            may: 5,
            june: 6,
            july: 7,
            august: 8,
            september: 9,
            october: 10,
            november: 11,
            december: 12
        }

        // month 沒帶、或不是合法的英文小寫月份名稱 → 欄位未填寫正確
        if (!isValidString(month) || !(month in month_map)) {
            return next(appError(400, "欄位未填寫正確"));
        }
        const monthNum = month_map[month];
        // 固定當年
        const year = new Date().getFullYear();
        // 單堂均價 = 全部購買方案的 Σprice ÷ Σcredit_amount（所有方案一起算，不是只算某一包）
        // 所有方案價個總和 / 所有方案堂數
        const findPackages = await packageRepo.find();
        // console.log(findPackages);
        const priceTotal = findPackages.reduce((sum,item)=>sum + item.price, 0);
        const courseTotal = findPackages.reduce((sum,item)=>sum + item.credit_amount, 0);
        const avgCoursePrice = courseTotal > 0 ? priceTotal / courseTotal : 0;
        
        // 撈出登入教練的課 / 報名未取消 / 報名的 created_at 收尋指定年月
        const startDay = new Date(Date.UTC(year, monthNum - 1));
        const endDay = new Date(Date.UTC(year, monthNum));
        console.log(startDay,endDay);
        const findBooks = await bookingRepo.find({
            relations: { 
                user: true,
                course: true
            },
            where: {
                cancelled_at: IsNull(),
                created_at: And(
                    MoreThanOrEqual(startDay),
                    LessThan(endDay)
                ),
                course:{
                    user_id: id
                }
            }
        });
        // 實際未取消報名的堂數
        const courseCount = findBooks.length;
        // 報名學生
        const studentList = findBooks.map((item)=>item.user_id);
        const studentNum = [...new Set(studentList)];
        // 課堂分潤
        console.log(Math.floor(courseCount * avgCoursePrice));
        const revenue = courseCount > 0 ? Math.floor(courseCount * avgCoursePrice) : 0;
        const participants = courseCount > 0 ? studentNum.length : 0;
        const course_count = courseCount > 0 ? courseCount : 0;
        const resData = {
            total: {
                revenue,//上面公式算出的整數營收
                participants,//該月不重複的報名學員數（同一人報多堂只算 1 人）
                course_count//該月未取消的報名筆數（⚠️ 欄位名雖然叫 course_count，實際語意是報名數，跟 revenue 公式裡乘的數字是同一個）
            }
        }

        res.json({ status: "success", data: resData });
    }
}

module.exports = adminCoachController;

// ＊updateCoach 補充：輸入錯誤或不存在的 skill_id
// const { In } = require("typeorm");

// async function updateCoachSkills(coachId, skillIds, manager) {
//   // 1. 如果傳進來是空的，直接清空中間表並結束
//   if (!skillIds || skillIds.length === 0) {
//     await manager.delete("CoachSkill", { coach_id: coachId });
//     return;
//   }

//   // 2. 去重 (防止前端傳重複的 id)
//   const uniqueSkillIds = [...new Set(skillIds)];

//   // 3. 後端主動驗證：一次查詢所有傳入的 skillIds 哪些是真的存在的 (可順便過濾 is_active)
//   const validSkills = await manager.getRepository("Skill").findBy({
//     id: In(uniqueSkillIds),
//     // is_active: true // 甚至可以加上商業邏輯限制
//   });

//   // 4. 數量比對：如果查出來的筆數跟傳進來的不一致，代表有不存在或非法的 ID
//   if (validSkills.length !== uniqueSkillIds.length) {
//     // 找出到底哪個 ID 無效 (選做，增加除錯便利性)
//     const validIds = validSkills.map(s => s.id);
//     const invalidIds = uniqueSkillIds.filter(id => !validIds.includes(id));
    
//     // 拋出 HTTP 400 自訂錯誤，不讓它進到 DB 撞外鍵報錯
//     throw new Error(`包含了無效的技能 ID: ${invalidIds.join(", ")}`);
//   }

//   // 5. 驗證完全通過，安心執行 Delete-then-Insert
//   await manager.delete("CoachSkill", { coach_id: coachId });

//   const newSkills = validIds.map(skill_id => ({
//     coach_id: coachId,
//     skill_id
//   }));

//   await manager.insert("CoachSkill", newSkills);
// }