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

app.use(express.json());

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
    socket.join(userData.id);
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
    if (!chat.users) {
      console.log("chat.users not defined");
      return;
    }
    chat.users.forEach((user) => {
      if (user.id === newMessageReceived.sender.id) return;
      socket.in(user.id).emit("message received", newMessageReceived);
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
