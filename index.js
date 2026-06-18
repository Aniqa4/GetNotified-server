const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
require("dotenv").config();

const { connectMongoDB } = require("./connectDB");
const { apiLimiter } = require("./middleware/rateLimiter");

if (!process.env.JWT_SECRET) {
  console.error("FATAL: JWT_SECRET environment variable is not set");
  process.exit(1);
}

const app = express();

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim())
  : ["http://localhost:3000", "http://localhost:5173", "https://e-commerce-server2026.vercel.app", "https://e-commerce-client-alpha-blush.vercel.app"];

const port = process.env.PORT || 5000;

app.use(helmet());

app.use(
  cors({
    origin: (origin, callback) => {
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

connectMongoDB(
  `mongodb+srv://${process.env.MongoDB_USER}:${process.env.MongoDB_PASS}@cluster0.9rbemd3.mongodb.net/?appName=Cluster0`
);

app.use(require("./routes/auth.routes"));
app.use(require("./routes/categories.routes"));
app.use(require("./routes/products.routes"));
app.use(require("./routes/orders.routes"));
app.use(require("./routes/notifications.routes"));

app.get("/", (req, res) => {
  res.send("Hello World!");
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server is running at port ${port}`);
  });
}

module.exports = app;
