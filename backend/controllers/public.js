const { dataSource } = require("../db/data-source");
const appError = require("../utils/appError");
const { isValidString, isInteger, isValidUrl } = require("../utils/validUtils");
const { MoreThan, LessThanOrEqual } = require("typeorm");// 時間判斷

const coachRepo = dataSource.getRepository("Coach");
const courseRepo = dataSource.getRepository("Course");
const coachSkillRepo = dataSource.getRepository("CoachSkill");

const publicController = {
    async getCoaches(req, res, next){
        const { per,page } = req.query;
        console.log(per,page);
        console.log(!Number(per));
        console.log(!Number(page));
        if( !Number(per) || !Number(page) || per < 1 || page < 1){
            return next(appError(400, "欄位未填寫正確"));
        }

        const skipNum = (page - 1) * per;

        const coachRepo = dataSource.getRepository("Coach");
        const coaches = await coachRepo.find({
            relations: { user: true },
            order: { created_at: "ASC" },
            take: per, // 限制筆數（Limit）
            skip: skipNum // 跳過筆數（Offset），第幾筆之後開始
        });
        console.log(coaches);
        const coachesList = coaches.map((item)=>{
            return { id: item.id, user_id: item.user_id, name: item.user.name };
        })

        res.json({ status: "success", data: coachesList });
    },
    async getOneCoach(req, res, next){
        const { coachId } = req.params;

        if (!isValidString(coachId)) {
            return next(appError(400, "欄位未填寫正確"));
        }

        const findCoach = await coachRepo.findOne({
            where: { id: coachId },
            relations: {
                user: true,
                // coachSkills: true
            },
        });
        if(!findCoach){
            return next(appError(400, "找不到該教練"));
        }
        const { id, user_id, experience_years, description, profile_image_url, created_at, updated_at, user } = findCoach;
        
        const findCoachSkill = await coachSkillRepo.find({
            where: { coach_id: coachId },
            relations: { skill: true }
        });
        const skillList = findCoachSkill.map((item)=>item.skill.name);
        const resData = {
            "user":{
                name: user.name,
                role: user.role
            },
            "coach":{
                id, user_id, experience_years, description, profile_image_url, created_at, updated_at,
                skills: skillList
            }
        }

        res.json({ status: "success", data: resData });
    },
    async getCoachCourses(req, res, next){
        const { coachId } = req.params;

        if (!isValidString(coachId)) {
            return next(appError(400, "欄位未填寫正確"));
        }

        const findCoach = await coachRepo.findOneBy({ id: coachId });
        if(!findCoach){
            return next(appError(400, "找不到該教練"));
        }
        const findCourse = await courseRepo.find({
            where: {
                user_id: findCoach.user_id,
                end_at: MoreThan(new Date())
            },
            relations: { user: true, skill: true },
            order: { start_at: "ASC"}
        });

        const resData = findCourse.map((item)=>{
            const { id, name, description, start_at, end_at, max_participants, user, skill } = item;
            return { id, name, description, start_at, end_at, max_participants,
                coach_name: user.name,
                skill_name: skill.name
             }
        });
        res.json({ status: "success", data: resData });
    },
    async getCourses(req, res, next){
        const courseRepo = dataSource.getRepository("Course");
        const courses = await courseRepo.find({
            where: {
                start_at: LessThanOrEqual(new Date()),
                end_at: MoreThan(new Date())
            },
            relations: { user: true, skill: true },
            order: { start_at: "ASC"}
        });
        const resData = courses.map((item)=>({
            id: item.id,
            name: item.name,
            description: item.description,
            start_at: item.start_at,
            end_at: item.end_at,
            max_participants: item.max_participants,
            coach_name: item.user.name,
            skill_name: item.skill.name
        }));
        res.json({ status: "success", data: resData });
    }
}
module.exports = publicController;