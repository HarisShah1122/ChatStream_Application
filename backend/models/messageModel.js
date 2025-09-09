import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Message = sequelize.define(
  "Message",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    senderId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
      set(value) {
        this.setDataValue("content", value.trim());
      },
    },
    chatId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
  },
  { tableName: "messages", timestamps: true }
);

export default Message;
