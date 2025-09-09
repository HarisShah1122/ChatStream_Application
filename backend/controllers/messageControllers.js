import asyncHandler from "express-async-handler";
import Message from "../models/messageModel.js";
import User from "../models/userModel.js";
import Chat from "../models/chatModel.js";

/**
 * @desc    Get all messages from a chat
 * @route   GET /api/message/:chatId
 * @access  Private
 */
const allMessages = asyncHandler(async (req, res) => {
  try {
    const messages = await Message.findAll({
      where: { chatId: req.params.chatId },
      include: [
        {
          model: User,
          as: "senderRef",
          attributes: ["id", "name", "photo", "email"],
        },
        {
          model: Chat,
          as: "chatRef",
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

    res.json(messages);
  } catch (error) {
    console.error("Error fetching messages:", error);
    res.status(500).json({ message: "Failed to fetch messages" });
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
    return res.status(400).json({ message: "Invalid data passed into request" });
  }

  try {
    // create message
    let message = await Message.create({
      senderId: req.user.id,
      content,
      chatId,
    });

    // fetch message with sender & chat details
    message = await Message.findOne({
      where: { id: message.id },
      include: [
        {
          model: User,
          as: "senderRef",
          attributes: ["id", "name", "photo", "email"],
        },
        {
          model: Chat,
          as: "chatRef",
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

    // update latest message in chat
    await Chat.update(
      { latestMessage: message.id },
      { where: { id: chatId } }
    );

    res.json(message);
  } catch (error) {
    console.error("Error sending message:", error);
    res.status(500).json({ message: "Failed to send message" });
  }
});

export { allMessages, sendMessage };
