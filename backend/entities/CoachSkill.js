// 此為關聯表
const { EntitySchema } = require("typeorm");
module.exports = new EntitySchema({
    name: "CoachSkill",
    tableName: "coach_skill",
    columns: {
        id: {
            type: "uuid",
            primary: true,
            generated: "uuid"
        },
        coach_id: { type: "uuid" }, // 不需要 unique(唯一): true，會變成one to one
        skill_id: { type: "uuid" },
        // 關聯表會隨時刪除修改，created_at updated_at 就不太需要紀錄
        // created_at: {
        //     type: "timestamp",
        //     createDate: true
        // },
        // updated_at: {
        //     type: "timestamp",
        //     updateDate: true,
        //     nullable: false
        // }
    },
    relations: {
        coach: {
            type: "many-to-one", // 這張表看多筆對一個教練
            target: "Coach",
            joinColumn: { name: "coach_id" },// 對照上面開的欄位
            onDelete: "CASCADE" // 當 Coach 被刪除時，自動清除中間表紀錄
        },
        skill: {
            type: "many-to-one", // 這張表看多筆對一個技能
            target: "Skill",
            joinColumn: { name: "skill_id" },// 對照上面開的欄位
            onDelete: "CASCADE" // 當 Skill 被刪除時，自動清除中間表紀錄
        }
    }
});


// === 關聯表相關 ===
// 可以在建表時，直接讓他連出關聯表，但這樣無法用呼叫的方始只看這張關聯表
// 因為是一對多的話，資料庫會建立為一張表為以下去紀錄：
// id     coachId      SkillId
//  1       1             1
//  2       1             3
//  3       2             3

// = 方法一 =
// relations: {
//   skills: {
//     target: 'Skill',
//     type: 'many-to-many',
//     joinTable: {
//       name: 'COACH_LINK_SKILL',// ← 自己定義的關聯表名稱
//       joinColumn: { //（當前實體的欄位）
//         name: 'coach_id',
//         referencedColumnName: 'id',// ← 對應到 Coach 表裡面的主鍵 id
//       },
//       inverseJoinColumn: { //（對方實體的欄位）
//         name: 'skill_id',
//         referencedColumnName: 'id',// ← 對應到 Skill 表裡面的主鍵 id
//       },
//     },
//   }
// }

// = 關聯表取得值方法 =
// const coaches = await dataSource.getRepository("Coach").find({
//     // 1. 啟用這兩個關聯
//     relations: { user: true, skills: true }, 
//     // 2. 指定各自要顯示的欄位
//     select: { 
//         id: true, 
//         experience_years: true,
//         user: { id: true, name: true },
//         // 對應到 relations 裡的 skills，再選取 Skill 表的欄位
//         skills: { id: true, name: true }
//     },
// });

// = 是這樣方式的新增方法 =
// 如果 coach.skills = [{ id: 10 }, { id: 20 }] 直接 save 進 coach，
// 完全沒問題，資料庫會正確拉好線！

// 但在業界最正統的做法就是「乖乖去資料庫把技能查出來再塞進去」：
// 前端通常會傳送一個 ID 陣列過來，例如 [10, 20]，
// 你可以用 TypeORM 的 In 語法把這些技能撈出來，一次覆蓋或塞給教練：

// import { In } from "typeorm";
// 假設前端傳來 body: { skillIds: [10, 20] }
// const { skillIds } = req.body; 
// const coach = await coachRepository.findOne({ where: { id: 1 } });
// 一次撈出這兩個技能物件
// const skills = await skillRepository.findBy({ id: In(skillIds) }); 
// 直接取代教練原有的技能陣列
// coach.skills = skills; 
// 儲存教練，TypeORM 會自動更新中間表（多退少補）
// await coachRepository.save(coach); 

// = 方法二 = v
// 如果要另外件一張相關聯表的話，在 entities 在創建一張關聯表
// = CoachSkill Entity =
// CoachSkill.js
// const CoachSkill = new EntitySchema({
//   name: "CoachSkill",
//   tableName: "COACH_LINK_SKILL",
//   columns: {
//     id: { primary: true, type: "int", generated: true },
//     coach_id: { type: "int" },
//     skill_id: { type: "int" },
//     // 💡 自己獨立創表的好處：可以加自己想要的欄位！
//     created_at: { type: "timestamp", default: () => "CURRENT_TIMESTAMP" } 
//   },
//   relations: {
//     coach: {
//       type: "many-to-one",
//       target: "Coach",
//       joinColumn: { name: "coach_id" }
//     },
//     skill: {
//       type: "many-to-one",
//       target: "Skill",
//       joinColumn: { name: "skill_id" }
//     }
//   }
// });
// = 上面的關聯寫法要改為 (Skill.js 也可以加)=
// relations: {
//   // 改成連到新創的中間表
//   coachSkills: {
//     type: "one-to-many",
//     target: "CoachSkill", // 連線到中間表
//     inverseSide: "coach" // 對應中間表裡(relations)的 coach 欄位
//   }
// }
// = 取值方法  =
// 撈法 A：從 Coach 查過去（可以看到配對過程）
// const coaches = await dataSource.getRepository("Coach").find({
//    relations: {
//        coachSkills: { skill: true } // 透過中間表再連到 Skill
//    }
// });
// 撈法 B：直接撈這張中間表（看所有對配對的完整流水帳）
// 你可以直接對這張表做任何事了！
// const allPairs = await dataSource.getRepository("CoachSkill").find({
//    relations: { coach: true, skill: true }
// });
// = OR =
// const coachSkills = await coachSkillRepo.find({
//     where: { coach: { id: targetCoach.id } },// 先篩選出這個 coach ID 的部分
//     relations: { skill: true },
// });

// = 新增修改方法 =
//「直接對這張中間表進行資料列的新增與刪除」
// - 情境一：新增技能 (建立配對) - (這個方法要先尋找比對後一筆一筆修改，會很浪費效能)
// 當你想為 張教練（id: 1） 綁定 重訓（id: 10） 這個技能時，你只需要直接往 CoachSkill 表裡新增（save 或 insert）一筆新紀錄。
// async addSkillToCoach(req, res, next) {
//    const coachSkillRepository = dataSource.getRepository("CoachSkill");    
//      // 接收前端傳來的教練 ID 與技能 ID
//      const { coachId, skillId } = req.body; 
//      // 1. 先檢查這筆配對是不是早就存在了（防止重複綁定）
//      const exists = await coachSkillRepository.findOne({
//          where: { coach_id: coachId, skill_id: skillId }
//      });
//      if (exists) {
//          return res.status(400).json({ message: "該教練已擁有此技能" });
//      }
//      // 2. 直接對中間表建立並儲存新資料
//      const newLink = coachSkillRepository.create({
//          coach_id: coachId,
//          skill_id: skillId
//      // 💡 如果你有自訂欄位（如證照名稱、建立時間），也可以直接在這裡塞進去：
//      // certificate_url: "https://...",
//      });
//      await coachSkillRepository.save(newLink);
//      res.json({ status: "success", message: "技能綁定成功" });
// }
// - 情境二：修改技能 (推薦，通常是「整批更新」)
// 實務上「修改技能」最常見的情境是：前端有一個打勾介面，教練勾選了重訓和拳擊，最後按下儲存。
// 這時候前端會傳來一整串 ID 陣列（例如：``）。
// 最乾淨、最不容易出錯的修改（整批更新）策略是：「先刪除該教練舊的所有配對，再重新寫入新的配對」。
// import { In } from "typeorm"; X
// const { In } = require("typeorm"); V
// async updateCoachSkills(req, res, next) {
//     const coachSkillRepository = dataSource.getRepository("CoachSkill");
//     const { coachId, skillIds } = req.body; // 假設 coachId = 1, skillIds = [10, 20]
//     // 💡 為了確保資料一致性，建議在修改多筆資料時加上交易（Transaction）隔離，此處先以基本邏輯示範：
//     // 1. 刪除該教練在中間表「所有」舊的技能配對紀錄
//     await coachSkillRepository.delete({ coach_id: coachId });
//     // 2. 如果前端傳來的陣列有資料，就重組並整批塞入新紀錄
//     if (skillIds && skillIds.length > 0) {
//         // 把數字陣列 [10, 20] 轉換成中間表需要的物件陣列
//         const newLinks = skillIds.map(id => ({
//             coach_id: coachId,
//             skill_id: id
//         }));
//         // 3. 整批新增（使用 insert 效能比一筆筆 save 還要好）
//         await coachSkillRepository.insert(newLinks);
//     }
//     res.json({ status: "success", message: "技能更新成功" });
// }

// 補充 In 用法
// const { In } = require("typeorm");
// 假設前端傳來 body: { skillIds: [10, 20] }
// const { skillIds } = req.body; 
// 一次撈出這兩個技能物件
// const skills = await skillRepository.findBy({ id: In(skillIds) }); 

// ＊＊＊ 推薦使用另外建表方式，會比較單純 ＊＊＊
// 1. 它是真正的「資料庫思考」
// 用 CoachSkill.js 時，你的思考邏輯跟資料庫是一致的。
// - 想新增一個配對？就 insert 一筆資料。
// - 想取消一個配對？就 delete 一筆資料。
// - 刪除舊的再寫入新的（你剛剛看到的情境二）在邏輯上非常乾淨，
//   完全不用擔心 JavaScript 陣列裡面有沒有舊的殘留物件，
//   或是跟 TypeORM 的緩存（Cache）衝突。

// 2. 未來「加欄位」超好擴充（最強大的優點）
// - 「我們需要記錄教練這個技能的證照照片（certificate_url）。」
// - 「我們需要記錄這個技能是哪時候綁定的（created_at）。」 等等欄位新增
// 如果用 Many-to-Many，此時你必須整張表打掉重練，改成自訂表；
// 但如果你一開始就用自訂表，你只需要直接在 CoachSkill.js 加上一欄欄位，就搞定了！

// 3. 避免不必要的資料庫撈取（省效能）
// - Many-to-Many 的做法：你要新增一個技能，一定要先 findOne 撈出整個教練，
//   包括他「原本所有的技能物件」，在記憶體裡 push 完後再整個 save。
//   如果某個資深教練原本就會 30 個技能，你就要平白無故先撈出這 30 個物件。
// - 自訂中間表的做法：你完全不需要知道教練原本會什麼。
//   前端給你 coachId 和 skillId，你直接往 CoachSkill 表下 insert，一小行指令就完成。

// ＊ Many-to-Many 的時機
//   只有在「這張中間表這輩子、百分之百、絕對不可能增加其他欄位」，
//   而且功能極度簡單時（例如：一篇文章的標籤 Tags，只要記錄 ID 和名稱），
//   才會考慮用 Many-to-Many 省幾行程式碼。

// ＊ 什麼時候「不適合」用整批刪除再更新？
// 1. 中間表帶有重要的歷史紀錄或額外狀態：
//    例如 CoachSkill 裡面有記錄 created_at（創建時間）、review_status（審核狀態），
//    且你希望保留舊技能原本的建立時間與審核狀態，不能被蓋掉。

// 2. 中間表的主鍵（ID）被其他第三方資料表外鍵引用：
//    如果別的表引用了 CoachSkill 的 id，刪除舊資料會導致關聯斷裂。