// server.js
import express from "express";
import dotenv from "dotenv";
import config from "./config/config.js";
import sequelize from "./config/database.js";
import colors from "colors";
import userRoutes from "./routes/userRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import { protect } from "./middleware/authMiddleware.js";
import { Server } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";

// Fix __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

// Import models FIRST to ensure associations are initialized before any routes
// This must happen before importing routes that use the models
import "../models/index.js";

// Connect to DB
(async () => {
  try {
    await sequelize.authenticate();
    console.log("✅ Database connected".green.bold);
    await sequelize.sync(); // optionally sync models
  } catch (error) {
    console.error("❌ Unable to connect to database:", error);
    process.exit(1);
  }
})();

const app = express();

const allowedOrigins = [
  "http://localhost:3000",
  "https://chat-stream-6uay.onrender.com",
];

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

// Handle preflight
app.options("*", cors());

// Increase body size limit to handle base64 images (50MB)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// API Routes
app.use("/api/user", userRoutes);
app.use("/api/chat", protect, chatRoutes);         // protect chat endpoints
app.use("/api/message", protect, messageRoutes);   // protect message endpoints
app.use("/api/ai", protect, aiRoutes);             // protect AI routes

// Serve frontend in production
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "frontend/build")));
  app.get("*", (req, res) =>
    res.sendFile(path.resolve(__dirname, "frontend", "build", "index.html"))
  );
} else {
  app.get("/", (req, res) => {
    res.send("Our API is running fine");
  });
}

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

const PORT = config.port || 8081;

const server = app.listen(PORT, () =>
  console.log(`✅ Server running on port ${PORT}`.blue.bold)
);

// Socket.io setup
const io = new Server(server, {
  pingTimeout: 60000,
  cors: { origin: allowedOrigins },
});

io.on("connection", (socket) => {
  console.log("⚡ New client connected");

  socket.on("setup", (userData) => {
    // Handle both _id and id for compatibility
    const userId = userData._id || userData.id;
    socket.join(userId);
    socket.emit("connected");
  });

  socket.on("join chat", (room) => {
    socket.join(room);
    console.log("User joined chat room:", room);
  });

  socket.on("typing", (room) => socket.in(room).emit("typing"));
  socket.on("stop typing", (room) => socket.in(room).emit("stop typing"));

  socket.on("new message", (newMessageReceived) => {
    const chat = newMessageReceived.chat;
    if (!chat || !chat.users) {
      console.log("chat.users not defined, message:", newMessageReceived);
      // Try to broadcast to all connected clients if chat.users is missing
      io.emit("message received", newMessageReceived);
      return;
    }
    
    chat.users.forEach((user) => {
      // Handle both _id and id for compatibility
      const userId = user._id || user.id;
      const senderId = newMessageReceived.sender?._id || newMessageReceived.sender?.id;
      
      // Don't send message back to sender, but allow AI messages
      if (userId === senderId && newMessageReceived.sender?._id !== "ai_bot") return;
      
      socket.in(userId).emit("message received", newMessageReceived);
    });
  });

  socket.off("setup", () => {
    console.log("❌ User disconnected (setup off)");
    socket.leaveAll();
  });

  socket.on("disconnect", () => {
    console.log("❌ Socket disconnected");
    socket.leaveAll();
  });
});
