const { EntitySchema } = require("typeorm");
module.exports = new EntitySchema({
  name: "Coach",
  tableName: "coaches",
  columns: {
    id: {
        type: "uuid",
        primary: true,
        generated: "uuid"
    },
    user_id: { // 保留這個欄位，方便日後直接讀取 user_id 字串，relations 有的話也會自動補上這個欄位
        type: "uuid",
        // nullable: false,
        unique: true
    },
    experience_years: {
        type: "integer",//int
        nullable: false,
        default: 0
    },
    description: {
        type: "text",
        nullable: true
    },
    profile_image_url: {
        type: "varchar",
        length: 2048,
        nullable: true
    },
    created_at: {
        type: "timestamp",
        createDate: true
    },
    updated_at: {
        type: "timestamp",
        updateDate: true
    },
  },
  relations: {
    user: {
		type: "one-to-one",
		target: "User", // ← 對應 Entity 的 name，不是 tableName
		nullable: false, // ← 在這裡強制限制「一定要有對應的 User」
		joinColumn: {
			name: "user_id" // ← 對應本表的欄位名
		},
		onDelete: "CASCADE" // ← 建議加上，當 User 被刪除時，連帶刪除 Coach
    },
    // 新增關聯表，因為一個教練多個技能，一個技能多個教練
    coachSkills: {
		type: "one-to-many", // 一個教練對很多技能
		target: "CoachSkill", // 連線到中間表
		inverseSide: "coach" // 對應中間表(Coac)裡(relations)的 coach 參數
    }
  },
});

// ＊ 補：如果沒有加寫 user_id，欄位會需要靠關聯表格去撈資料
// 如果你只是想要一個 ID 字串，卻被迫去 JOIN 另一張大表，會浪費資料庫效能（過多的 JOIN）。
// const coach = await coachRepository.findOne({
//    where: { id: 1 },
//    relations: { user } // 必須強迫撈出整張 user 表
// });
// 這時候你才能透過物件層層進去拿到 ID
// console.log(coach.user.id); 

// - findOneBy：適合用在「極度簡單」的查詢。例如：findOneBy({ id: 1 })，不支援任何進階設定。
// - findOne：支援完整的查詢設定物件（Options），包含 where, relations, select, order 等。