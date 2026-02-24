const express = require("express");
const cors = require("cors");
const http = require("http");
const socketIO = require("socket.io");
require("dotenv").config();

const { connectMongoDB } = require("./connectDB");

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

const port = process.env.PORT || 5000;

//middlewares
app.use(cors());
app.use(express.json());

// Make io accessible to route handlers
app.set("io", io);

//connection to mongoDb
connectMongoDB(
  `mongodb+srv://${process.env.MongoDB_USER}:${process.env.MongoDB_PASS}@cluster0.9rbemd3.mongodb.net/?appName=Cluster0`
);

// Routes
app.use(require("./routes/auth.routes"));
app.use(require("./routes/categories.routes"));
app.use(require("./routes/products.routes"));
app.use(require("./routes/orders.routes"));
app.use("/notifications", require("./routes/notifications.routes"));

app.get("/", (req, res) => {
  res.send("Hello World!");
});

// Socket.io connection handling
io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);

  // User joins their personal room for targeted notifications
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
