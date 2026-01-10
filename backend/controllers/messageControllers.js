import asyncHandler from "express-async-handler";
// Import from index to ensure associations are loaded
import { Message, User, Chat } from "../models/index.js";
import { transformResponse } from "../utils/transformResponse.js";

/**
 * @desc    Get all messages from a chat
 * @route   GET /api/message/:chatId
 * @access  Private
 */
const allMessages = asyncHandler(async (req, res) => {
  try {
    // Ensure models are associated
    if (!Message.associations.senderRef) {
      console.error("ERROR: Message.senderRef association not found!");
      return res.status(500).json({ message: "Model associations not initialized" });
    }

    const messages = await Message.findAll({
      where: { chatId: req.params.chatId },
      include: [
        {
          model: User,
          as: "senderRef",
          attributes: ["id", "name", "photo", "email"],
          required: false, // Left join in case sender is deleted
        },
        {
          model: Chat,
          as: "chatRef",
          required: false,
          include: [
            {
              model: User,
              as: "users",
              attributes: ["id", "name", "photo", "email"],
              through: { attributes: [] }, // remove join table fields
            },
          ],
        },
      ],
      order: [["createdAt", "ASC"]],
    });

    res.json(transformResponse(messages));
  } catch (error) {
    console.error("Error fetching messages:", error);
    console.error("Error stack:", error.stack);
    console.error("Message associations:", Object.keys(Message.associations || {}));
    res.status(500).json({ 
      message: "Failed to fetch messages",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @desc    Send a new message
 * @route   POST /api/message
 * @access  Private
 */
const sendMessage = asyncHandler(async (req, res) => {
  const { content, chatId } = req.body;

  if (!content || !chatId) {
    return res.status(400).json({ 
      message: "Invalid data passed into request",
      details: !content ? "Content is required" : "Chat ID is required"
    });
  }

  try {
    // Validate chat exists and user is part of it
    const chat = await Chat.findOne({
      where: { id: chatId },
      include: [
        {
          model: User,
          as: "users",
          attributes: ["id"],
          through: { attributes: [] },
        },
      ],
    });

    if (!chat) {
      return res.status(404).json({ message: "Chat not found" });
    }

    // Check if user is part of the chat
    const userInChat = chat.users.some(u => u.id === req.user.id);
    if (!userInChat) {
      return res.status(403).json({ message: "You are not a member of this chat" });
    }

    // create message
    let message = await Message.create({
      senderId: req.user.id,
      content: content.trim(),
      chatId,
    });

    // fetch message with sender & chat details
    // Ensure associations are available
    if (!Message.associations.senderRef) {
      console.error("ERROR: Message.senderRef association not found in sendMessage!");
      return res.status(500).json({ message: "Model associations not initialized" });
    }

    message = await Message.findOne({
      where: { id: message.id },
      include: [
        {
          model: User,
          as: "senderRef",
          attributes: ["id", "name", "photo", "email"],
          required: false,
        },
        {
          model: Chat,
          as: "chatRef",
          required: false,
          include: [
            {
              model: User,
              as: "users",
              attributes: ["id", "name", "photo", "email"],
              through: { attributes: [] },
            },
          ],
        },
      ],
    });

    if (!message) {
      return res.status(500).json({ message: "Message created but could not be retrieved" });
    }

    // update latest message in chat
    await Chat.update(
      { latestMessage: message.id },
      { where: { id: chatId } }
    );

    res.json(transformResponse(message));
  } catch (error) {
    console.error("Error sending message:", error);
    console.error("Error details:", {
      name: error.name,
      message: error.message,
      stack: error.stack,
      chatId,
      userId: req.user?.id,
    });
    
    // Provide more specific error messages
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ 
        message: "Validation error",
        details: error.errors.map(e => e.message).join(", ")
      });
    }
    
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(400).json({ 
        message: "Invalid chat or user reference",
        details: "The chat or user does not exist"
      });
    }

    res.status(500).json({ 
      message: "Failed to send message",
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

export { allMessages, sendMessage };
