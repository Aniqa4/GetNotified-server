const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./swagger");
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

// Swagger UI — override helmet's CSP for this route only, load assets from CDN
app.use(
  "/api-docs",
  (req, res, next) => {
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; " +
        "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; " +
        "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com; " +
        "font-src 'self' https://fonts.gstatic.com; " +
        "img-src 'self' data:;"
    );
    next();
  },
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customCssUrl: "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css",
    customJs: [
      "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js",
      "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-standalone-preset.js",
    ],
  })
);

const dbUrl = `mongodb+srv://${process.env.MongoDB_USER}:${process.env.MongoDB_PASS}@cluster0.9rbemd3.mongodb.net/?appName=Cluster0`;

// Ensure DB is connected before every request (cached after first connect)
app.use(async (req, res, next) => {
  try {
    await connectMongoDB(dbUrl);
    next();
  } catch (err) {
    console.error("DB connection failed:", err);
    res.status(503).json({ message: "Database unavailable" });
  }
});

app.use(require("./routes/auth.routes"));
app.use(require("./routes/categories.routes"));
app.use(require("./routes/products.routes"));
app.use(require("./routes/orders.routes"));
app.use(require("./routes/notifications.routes"));
app.use(require("./routes/cart.routes"));
app.use(require("./routes/wishlist.routes"));

app.get("/", (req, res) => {
  res.send("Hello World!");
});

// Global error handler — must be last middleware
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(err.status || 500).json({ message: err.message || "Internal server error" });
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught exception:", err);
  process.exit(1);
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server is running at port ${port}`);
  });
}

module.exports = app;
