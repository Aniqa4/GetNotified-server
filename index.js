const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const http = require("http");
const socketIO = require("socket.io");
require("dotenv").config();

const { connectMongoDB } = require("./connectDB");
const { apiLimiter } = require("./middleware/rateLimiter");

const app = express();
const server = http.createServer(app);

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim())
  : ["http://localhost:3000", "http://localhost:5173", "https://e-commerce-server2026.vercel.app"];

const io = socketIO(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
});

const port = process.env.PORT || 5000;

// Security headers
app.use(helmet());

// CORS whitelist
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, Postman, server-to-server)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(apiLimiter);

// Make io accessible to route handlers
app.set("io", io);

connectMongoDB(
  `mongodb+srv://${process.env.MongoDB_USER}:${process.env.MongoDB_PASS}@cluster0.9rbemd3.mongodb.net/?appName=Cluster0`
);

// Routes
app.use(require("./routes/auth.routes"));
app.use(require("./routes/categories.routes"));
app.use(require("./routes/products.routes"));
app.use(require("./routes/orders.routes"));
app.use(require("./routes/notifications.routes"));

app.get("/", (req, res) => {
  res.send("Hello World!");
});

// Socket.io
io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);

  socket.on("user:join", (userId) => {
    socket.join(`user:${userId}`);
    console.log(`User ${userId} joined their room`);
  });

  socket.on("disconnect", () => {
    console.log("A user disconnected:", socket.id);
  });
});

server.listen(port, () => {
  console.log(`Server is running at port ${port}`);
});
