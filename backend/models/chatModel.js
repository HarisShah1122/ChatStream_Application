import { Sequelize, DataTypes } from "sequelize";
import sequelize from "../config/database.js";

// NOTE: Associations are defined in models/index.js to avoid circular dependencies
// Do NOT define associations here

const Chat = sequelize.define(
  "Chat",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    chatName: {
      type: DataTypes.STRING,
      allowNull: false,
      set(value) {
        this.setDataValue("chatName", value.trim());
      },
    },
    isGroupChat: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    groupAdmin: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    latestMessage: {
      type: DataTypes.UUID,
      allowNull: true,
    },
  },
  {
    tableName: "chats",
    timestamps: true,
  }
);

export default Chat;
