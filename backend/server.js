// backend/server.js
import express from "express";
import dotenv from "dotenv";
import config from "./config/config.js";
import sequelize from "./config/database.js";
import colors from "colors";
import userRoutes from "./routes/userRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import { Server } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";

// Fix __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const webapp = express();

// ✅ Allow both local dev & deployed frontend
const allowedOrigins = [
  "http://localhost:3000",
  "https://chat-stream-6uay.onrender.com",
];

webapp.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

// ✅ Handle preflight requests
webapp.options("*", cors());

webapp.use(express.json());

// API Routes
webapp.use("/api/user", userRoutes);
webapp.use("/api/chat", chatRoutes);
webapp.use("/api/message", messageRoutes);

// ✅ Serve frontend in production
if (process.env.NODE_ENV === "production") {
  webapp.use(express.static(path.join(__dirname, "frontend/build")));
  webapp.get("*", (req, res) => {
    res.sendFile(path.resolve(__dirname, "frontend", "build", "index.html"));
  });
} else {
  webapp.get("/", (req, res) => {
    res.send("Our API is running fine");
  });
}

// Error handling
webapp.use(notFound);
webapp.use(errorHandler);

const port = config.port || 8081;
const server = webapp.listen(port, () =>
  console.log(`✅ Server running at port ${port}`.blue.bold)
);

// ✅ Socket.IO setup
const io = new Server(server, {
  pingTimeout: 60000,
  cors: { origin: allowedOrigins },
});

io.on("connection", (socket) => {
  console.log("⚡ New client connected to socket.io");

  socket.on("setup", (userData) => {
    socket.join(userData.id);
    socket.emit("connected");
  });

  socket.on("join chat", (room) => {
    socket.join(room);
    console.log("User joined room: " + room);
  });

  socket.on("typing", (room) => socket.in(room).emit("typing"));
  socket.on("stop typing", (room) => socket.in(room).emit("stop typing"));

  socket.on("new message", (newMessageRecieved) => {
    const chat = newMessageRecieved.chat;
    if (!chat.users) return console.log("chat.users not defined");

    chat.users.forEach((user) => {
      if (user.id === newMessageRecieved.sender.id) return;
      socket.in(user.id).emit("message recieved", newMessageRecieved);
    });
  });

  socket.off("setup", () => {
    console.log("❌ User disconnected (setup off)");
    socket.leaveAll();
  });

  socket.on("disconnect", () => {
    console.log("❌ Socket fully disconnected");
    socket.leaveAll();
  });
});
