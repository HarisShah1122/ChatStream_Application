import User from "./userModel.js";
import Chat from "./chatModel.js";
import Message from "./messageModel.js";
import ChatUsers from "./chatUsersModel.js";

// 🔗 Associations here (after models are loaded)

// Chat ↔ Users (many-to-many)
Chat.belongsToMany(User, {
  through: ChatUsers,
  as: "users",
  foreignKey: "chatId",
  otherKey: "userId",
});

User.belongsToMany(Chat, {
  through: ChatUsers,
  as: "chats",
  foreignKey: "userId",
  otherKey: "chatId",
});

// Chat → groupAdmin
Chat.belongsTo(User, { as: "groupAdminRef", foreignKey: "groupAdmin" });

// Chat → latestMessage
Chat.belongsTo(Message, { as: "latestMessageRef", foreignKey: "latestMessage" });

// Message → sender
Message.belongsTo(User, { as: "senderRef", foreignKey: "senderId" });

// Message → chat
Message.belongsTo(Chat, { as: "chatRef", foreignKey: "chatId" });

export { User, Chat, Message, ChatUsers };
