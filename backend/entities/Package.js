const { EntitySchema } = require("typeorm");
// 堂數方案表
module.exports = new EntitySchema({
  name: "Package",
  tableName: "packages",
  columns: {
    id: {
        type: "uuid",
        primary: true,
        generated: "uuid"
    },
    name: {
        type: "varchar",
        length: 50,
        nullable: false
    },
    // 想要credit_amount為正整數，不是的話請擋掉
    credit_amount:{
        type: "int",
        nullable: false
        // type: 'integer',
        // nullable: false,
        // transformer: {
        //     to: (value) => {
        //         if (value <= 0 || !Number.isInteger(value)) {
        //             throw new Error("credit_amount must be a positive integer");
        //         }
        //         return value;
        //     },
        //     from: (value) => value
        // }
    },
    price:{
        type: "integer",
        nullable: false
    },
    created_at: {
        type: "timestamp",
        createDate: true // 新增資料時自動填入當下時間
    }
  }
});