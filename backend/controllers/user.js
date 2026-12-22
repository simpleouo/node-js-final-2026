const bcrypt = require("bcryptjs");// 密碼雜湊
const jwt = require("jsonwebtoken");// 登入 token
const { dataSource } = require("../db/data-source");
const config = require("../config/index");
const appError = require("../utils/appError");
const { isValidString, isValidPassword } = require("../utils/validUtils");

const purchaseRepo = dataSource.getRepository("Purchase");
const bookingRepo = dataSource.getRepository("CourseBooking");

const PW_ERR = "密碼不符合規則，需要包含英文數字大小寫，最短8個字，最長16個字";
//＊ 需要先寫 entities 檔案，並掛載至db/data-source內，才可以取得資料庫
const userController = {
  async allUser(req, res, next){
    const userRepo = dataSource.getRepository("User");//EntitySchema 的 name
    const users = await userRepo.find({
      select:{ id: true, name: true, email: true, role: true }
    });
    res.json({status: "success",data: users});
  },
  async signup(req, res, next) {
    const { name, email, password } = req.body;
    if (!isValidString(name) || !isValidString(email) || !isValidString(password)) {
      return next(appError(400, "欄位未填寫正確"));
    }
    if(!isValidPassword(password)){
      return next(appError(400, PW_ERR));
    }
    //驗證是否有存在email
    const userRepo = dataSource.getRepository("User");
    const existing = await userRepo.findOneBy({
      email: email.trim().toLowerCase(),
    });
    if (existing) {
      return next(appError(409, "Email 已被使用"));
    }
    // 都驗證成功後，密碼雜湊後加入資料庫
    const hashed = await bcrypt.hash(password, 10);
    const newUser = await userRepo.save({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: hashed,
      role: "USER",
    });
    res.status(201).json({
      status: "success",
      data: {
        user: {
          id: newUser.id,
          name: newUser.name
        }
      },
    });
  },

  async login(req, res, next) {
    const { email, password } = req.body;

    if (!isValidString(email) || !isValidString(password)) {
      return next(appError(400, "欄位未填寫正確"));
    }
    if (!isValidPassword(password)) {
      return next(appError(400, PW_ERR));
    }

    const userRepo = dataSource.getRepository("User");
    const user = await userRepo.findOneBy({
      email: email.trim().toLowerCase(),
    });
    if (!user) {
      return next(appError(400, "使用者不存在或密碼輸入錯誤"));
      //直接去找，一起驗證，不讓惡意知道帳號正確後一直嘗試
    }
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return next(appError(400, "使用者不存在或密碼輸入錯誤"));
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },//登入比對成功後可以取得的資料
      config.get("secret.jwtSecret"),//jwt秘密簽名
      { expiresIn: config.get("secret.jwtExpiresDay") }//token的期效
    );

    res.status(201).json({
      status: "success",
      data: {
        token,
        user: { name: user.name }
      },
    });
  },

  async getProfile(req, res, next) {
    // isAuth 已經把 user 掛到 req.user 了
    const userData = req.user;
    res.json({
      status: "success",
      data: {
        user: {
          name: userData.name,
          email: userData.email
        }
      },
    });
  },

  async setProfile(req, res, next) {
    try{
      const userData = req.user;//靠 token 取得的資料
      const { name } = req.body;//api 欄位輸入的值
      if (!isValidString(name)) {
        return next(appError(400, "欄位未填寫正確"));
      }
      //資料庫尋找使用者
      const userRepo = dataSource.getRepository("User");
      const user = await userRepo.findOneBy({
        email: userData.email.trim().toLowerCase(),
      });

      if (!user) {
        return next(appError(400, "使用者不存在或密碼輸入錯誤"));
      }

      if(user.name === name.trim()){
        return next(appError(400, "使用者名稱未變更"));
      }

      user.name = name.trim();
      const newName = await userRepo.save(user);

      res.json({
        status: "success",
        data: {
          user: {
            name: newName.name
          }
        },
      });
    }catch(err){
      return next(appError(400, "更新使用者資料失敗"));
    }
  },

  async setNewPwd(req,res,next){
    const userData = req.user;//靠 token 取得的資料
    const { password, new_password, confirm_new_password } = req.body;//api 欄位輸入的值

    if (!isValidString(password) || !isValidString(new_password) || !isValidString(confirm_new_password)) {
      return next(appError(400, "欄位未填寫正確"));
    }

    if(!isValidPassword(password) || !isValidPassword(new_password) || !isValidPassword(confirm_new_password)){ 
      return next(appError(400, PW_ERR));
    }

    const match = await bcrypt.compare(password.trim(), userData.password);
    if(!match){
      return next(appError(400, "密碼輸入錯誤"));
    }

    const isSamePwd = await bcrypt.compare(new_password.trim(), userData.password);
    if(isSamePwd){
      return next(appError(400, "新密碼不能與舊密碼相同"));
    }

    const newPwdNotSame = new_password.trim() === confirm_new_password.trim();
    if(!newPwdNotSame){
      return next(appError(400, "新密碼與驗證新密碼不一致"));
    }

    const userRepo = dataSource.getRepository("User");
    // const user = await userRepo.findOneBy({ id: userData.id });
    const hashed = await bcrypt.hash(new_password, 10);
    userData.password = hashed;
    const newUser = await userRepo.save(userData);

    res.json({
      status: "success",
      data: null
    });
  },

  // M5 5-2 使用者購買方案紀錄
  async userGetPackage(req,res,next){
    const { id } = req.user;
    
    const findPurchase = await purchaseRepo.find({
      where: { user_id: id },
      relations: { package: true },
      order: { purchase_at: "DESC" }
    });

    const resData = findPurchase.map((item)=>(
      {
        name: item.package.name,
        purchased_credits: item.purchased_credits,
        price_paid: item.price_paid,
        purchase_at: item.purchase_at
      }
    ));

    res.json({ status: "success", data: resData });
  },
  // M5 5-3 課表與剩餘堂數
  async userGetCourse(req,res,next){
    const { id } = req.user;

    const findPurchase = await purchaseRepo.findBy({ user_id: id });
    const totalBuy = findPurchase.reduce((sum,item)=> sum + item.purchased_credits, 0);

    const findBooking = await bookingRepo.find({ 
      where: { user_id: id },
      relations: { course: { user: true } }
    });
    const usedBooking = findBooking.filter((item)=>item.cancelled_at==null);
    const usage = usedBooking.length;
    const remain = totalBuy - usage;
    const bookingList = findBooking.map((item)=>({
      course_id: item.course.id,
      name: item.course.name,
      start_at: item.course.start_at,
      end_at: item.course.end_at,
      meeting_url: item.course.meeting_url,
      coach_name: item.course.user.name,
      cancelled_at: item.cancelled_at
    }));
    // console.log(findPurchase,findBooking,bookingList);
    const reaData = {
      credit_remain: remain,
      credit_usage: usage,
      course_booking: bookingList
    }
    res.json({ status: "success", data: reaData });
  }
};
module.exports = userController;

//=== 取的網頁傳送資訊 ===
// const { name, email, password } = req.body;
// = 取的網頁上ID api/url/12 =
// router.delete("/:packageId",packageController.deletePackege);
// const { packageId } = req.params;

// === bcrypt 密碼雜湊 ===
// const hashed = await bcrypt.hash(password, 10); - (輸入的密碼,加鹽值)這樣就是新雜湊後的密碼
// const match = await bcrypt.compare(password, user.password); - (輸入的密碼,資料庫存的密碼)比對後是否相等

// === jwt token封裝簽名 ===
// const token = jwt.sign(
//      { id: user.id, role: user.role },//#token 簽入的資料，登入比對成功後可以取得的資料
//      config.get("secret.jwtSecret"),//jwt秘密簽名字串
//      { expiresIn: config.get("secret.jwtExpiresDay") }//token 的期效
//    );

// 2. 驗證 token
// const decoded = jwt.verify(token, config.get("secret.jwtSecret"));
// 驗證通過的話，decoded 內就是 "#token 簽入的資料" 內容

// === typeorm 資料庫溝通方式 ===
// 1. 取的列表
// const packages = await dataSource.getRepository("Package").find({
//      where: { id: id }, // 搜尋條件，撈全部資料的話，不寫此參數
//      select:{ id: true, name: true, credit_amount: true, price: true}, // 需要顯示欄位
//      order: { created_at: "ASC" } // 排序
//  });
// = 關聯方法 =
// const coaches = await dataSource.getRepository("Coach").find({
//   // 1. 修改為物件語法：告訴 TypeORM 要連集（JOIN）哪一個關聯名稱
//   relations: { user: true }, // 這裡的 user 是設定表單欄位 relations.user
//   // 2. 指定 Coach 以及關聯的 User 表中各自要顯示的欄位
//   select: {
//     id: true, experience_years: true, description: true, profile_image_url: true, user_id: true,
//     // 對應到 relations 裡的 user 物件，再點進去選欄位
//     user: {//可指定欄位，如果不指定，只寫 relations: { user: true }, 就會拉出全部
//       id: true,   // 通常建議把關聯表的主鍵也選出來
//       name: true,
//       email: true
//     }
//   },
//   where:{ // 也可以在關聯表上下篩選條件
//     user:{
//        id: id
//     }
//   },
//   order: { start_at: "ASC" }// DESC
// });

// 2. 尋找資料庫
// const userRepo = dataSource.getRepository("User");
// - findOneBy：
// const existing = await userRepo.findOneBy({
//      email: email.trim().toLowerCase(),
// });
// = OR = 
// const user = await userRepo.findOneBy({
// id: decoded.id,
// cancelled_at: IsNull()
// });
// const { IsNull } = require("typeorm");

// - findOne：
// const coachData = await coachRepo.findOne({
//   where: { user_id: userData.id },// 是 user 欄位比對
//   relations: { coachSkills: true },
//   select: {// 可選欄位
//     coachSkills:{ id: true }
//   }
// });

// - findOneBy：適合用在「極度簡單」的查詢。例如：findOneBy({ id: 1 })，不支援任何進階設定。
// - findOne：支援完整的查詢設定物件（Options），包含 where, relations, select, order 等。

//3. 存進資料庫
// const userRepo = dataSource.getRepository("User");
// const newUser = await userRepo.save(user); // 新增一筆
// = OR =
// const setUser = await userRepo.update(id, { name: "小娃" }); // 更新 id 這筆

// ＊注意：如果是更新一筆資料庫的資料的話，可以使用save，
//       靠 id（主鍵）來自動判斷是要新增還是更新，存在id會自動比對並更新，沒有的話就會新增
// ＊ 也可以 await userRepo.update(id, { name: "小娃" })
// 但有這兩點不建議
// 1. 重置欄位風險：你提供的資料裡有 mail 這個欄位，但資料庫欄位是 email。如果不小心直接把整個物件丟進 update()，很容易造成程式碼報錯或欄位對應錯誤。
// 2. 觸發器失效：update() 是直接向資料庫發送原生 SQL 語法，它不會觸發 TypeORM 的 @BeforeUpdate 等生命週期鉤子（Hooks）。而使用 save(user) 則能完整保留實體物件的特性與完整驗證。
// save() 和 update() 的區別
// - save
//   1. 效能問題
//      save 的話 TypeORM 會先背地裡跑去 SELECT 一次確認這筆 id 存不存在，
//      才發送 UPDATE，白白浪費一次資料庫連線與查詢時間。
//   2. 使用 save(entity)：如果你是先把 coach 取出來修改再 save()，
//      在「取出」到「存回」這幾毫秒內，如果有其他人修改了 description，
//      你最後 save() 的舊實體就會把別人的變更強制覆蓋掉。
//   3. 會回傳完整物件
// - update
//   1. 效能更好（少一次 SELECT）
//   2. 避免「蓋掉其他欄位」的競態條件（Race Condition）
//      使用 update()：只會將 experience_years(有傳送的欄位) 更新為 5，其他欄位完全不影響。
//   3. 只回傳執行結果
// = 使用 save 時機 =
// 1. 需要觸發 Entity Subscriber / Hooks：例如你有設定 @BeforeUpdate() 要在更新前做密碼加密或發送 Log。
// 2. 需要回傳更新後的完整物件：update() 回傳的是執行結果（如受影響筆數 affected: 1），而 save() 會直接回傳更新後的 Entity 物件。
// 3. 新增與更新共用同一套邏輯：例如同一個函式，有 id 就更新、沒 id 就新增（save() 會自動判斷）。

// = 一次撈出多筆 =
// 補充 In 用法
// import { In } from "typeorm"; X
// const { In } = require("typeorm"); V
// 假設前端傳來 body: { skillIds: [10, 20] }
// const { skillIds } = req.body; 
// 一次撈出這兩個技能物件
// const skills = await skillRepository.findBy({ id: In(skillIds) }); 
// = 一次新增多筆 =
// const newLinks = skillIds.map(id => ({
//     coach_id: coachId,
//     skill_id: id
// }));
// ＊ 整批新增（使用 insert 效能比一筆筆 save 還要好）
// await coachSkillRepository.insert(newLinks);


//4. 刪除資料 (表單主ID)
// const result = await dataSource.getRepository("Package").delete(packageId);
// if (result.affected === 0) {
//    next(appError(400, "ID錯誤"));
//    return;
// }

// 5.額外工具應用
// - 時間判斷
// const { LessThanOrEqual, MoreThan, MoreThanOrEqual, LessThan } = require("typeorm");
// const courses = await courseRepo.find({
//   where: {
//     start_at: LessThanOrEqual(new Date()),
//     end_at: MoreThan(new Date())
//   },
// });
// = 區間使用 =
// const rows = await bookingRepo.find({
//   where: {
//     created_at: And(
//       MoreThanOrEqual(new Date(2026,12)),
//       LessThan(new Date("2027-01-01T00:00:00.000Z"))
//     ),
//   },
// });
// LessThanOrEqual 小於等於 / LessThan 小於
// MoreThanOrEqual 大於等於 / MoreThan 大於


// - 回傳資料筆數計算
// const used = await courseBookingRepo.count({
//   where: {
//     user_id: req.user.id,
//     cancelled_at: IsNull()
//   }
// })

// === 另一種包裝方式 ===
// const allUser = async(req, res, next)=>{
//     //dosomething...
// }
// module.exports = { allUser };
