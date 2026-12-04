const { EntitySchema } = require("typeorm")

module.exports = new EntitySchema({
  name: "Course",
  tableName: "courses",
  columns: {
    id: {
      type: "uuid",
      generated: "uuid",
      primary: true,
      nullable: false
    },
    user_id:{ type: "uuid" },
    skill_id:{ type: "uuid" },
    name: {
      type: "varchar",
      length: 50,
      nullable: false,
      unique: true
    },
    status: {
      type: "enum",
      enum: ["尚未開始","進行中","已結束"],
      default: "尚未開始",
      nullable: false
    },
    description: {
      type: "varchar",
      length: 255,
      nullable: false
    },
    participants:{
      type: "int",
      default: 0,
      nullable: false
    },
    max_participants:{
      type: "int",
      default: 20,
      nullable: false
    },
    meeting_url: {
      type: "varchar",
      length: 255,
      nullable: false
    },
    start_at: {
      type: "timestamp",
      nullable:false
    },
    end_at: {
      type:"timestamp",
      nullable: false
    },
    created_at: {
      type: "timestamp",
      createDate: true,
      nullable: false
    },
    updated_at: {
      type: "timestamp",
      updateDate: true,
      nullable: false
    }
  },
  relations: {
    user: {
      target: "User",
      type: "many-to-one",//從這張表(id)看，很多堂課只對一個教練(使用者)
      joinColumn: { name: "user_id"}
    },
    skill: {
      target: "Skill",
      type: "many-to-one",//從這張表(id)看，很多堂課只對一個技能
      joinColumn: { name: "skill_id"}
    }
  }
})