const { EntitySchema } = require("typeorm");
// 堂數購買表，搭 M5
module.exports = new EntitySchema({
    name: "Purchase",
    // tableName 建議與資料庫命名慣例一致（通常為小寫或 snake_case，例如 purchases），為複數。
    tableName: "purchases",
    columns: {
        id: { type: "uuid", primary: true, generated: "uuid" },
        user_id: { type: "uuid", nullable: false },
        package_id: { type: "uuid", nullable: false },
        purchased_credits: { type: "integer", nullable: false },
        price_paid: { type: "integer", nullable: false },
        purchase_at: { type: "timestamp", createDate: true },
    },
    relations: {
        user: {
            type: "many-to-one", // 很多學生可以買，欄位有很多相同學生
            target: "User", // ← 對應 Entity 的 name，不是 tableName
            joinColumn: { name: "user_id" },
        },
        package: {
            type: "many-to-one", // 欄位有很多相同方案
            target: "Package", // ← 對應 Entity 的 name，不是 tableName
            joinColumn: { name: "package_id" },
        },
    },
});