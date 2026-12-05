const { EntitySchema } = require("typeorm");
// 學生報名課程表，M5
module.exports = new EntitySchema({
  name: "CourseBooking",
  tableName: "course_bookings",
  columns: {
    id: { type: "uuid", primary: true, generated: "uuid" },
    user_id: { type: "uuid", nullable: false },
    course_id: { type: "uuid", nullable: false },
    // 取消報名是「軟刪除」：不刪資料，只標記取消時間；未取消時是 null
    cancelled_at: { type: "timestamp", nullable: true },
    created_at: { type: "timestamp", createDate: true },
  },
  relations: {
    user: {
      type: "many-to-one",
      target: "User",
      joinColumn: { name: "user_id" },
    },
    course: {
      type: "many-to-one",
      target: "Course",
      joinColumn: { name: "course_id" },
    },
  },
});