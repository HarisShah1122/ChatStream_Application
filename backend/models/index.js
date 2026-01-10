import User from "./userModel.js";
import Chat from "./chatModel.js";
import Message from "./messageModel.js";
import ChatUsers from "./chatUsersModel.js";

// 🔗 Associations here (after models are loaded)
// IMPORTANT: Define associations in the correct order to avoid circular dependencies

// Chat ↔ Users (many-to-many) - Define first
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
Chat.belongsTo(User, { 
  as: "groupAdminRef", 
  foreignKey: "groupAdmin"
});

// Chat → latestMessage
Chat.belongsTo(Message, { 
  as: "latestMessageRef", 
  foreignKey: "latestMessage"
});

// Message → sender (CRITICAL: Must be defined with proper foreign key)
Message.belongsTo(User, { 
  as: "senderRef", 
  foreignKey: "senderId"
});

// Message → chat
Message.belongsTo(Chat, { 
  as: "chatRef", 
  foreignKey: "chatId"
});

// Reverse associations (hasMany) - Optional but helps with queries
User.hasMany(Message, { 
  as: "messages", 
  foreignKey: "senderId"
});

Chat.hasMany(Message, { 
  as: "messages", 
  foreignKey: "chatId"
});

User.hasMany(Chat, { 
  as: "adminGroups", 
  foreignKey: "groupAdmin"
});

// Verify associations are set up
console.log("✅ Model associations initialized");

export { User, Chat, Message, ChatUsers };
