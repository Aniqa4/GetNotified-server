const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { connectMongoDB } = require("./connectDB");

const app = express();
const port = process.env.PORT || 5000;

//middlewares
app.use(cors());
app.use(express.json());

//connection to mongoDb
connectMongoDB(
  `mongodb+srv://${process.env.MongoDB_USER}:${process.env.MongoDB_PASS}@cluster0.9rbemd3.mongodb.net/?appName=Cluster0`
);

// Routes
app.use(require("./routes/auth.routes"));
app.use(require("./routes/categories.routes"));
app.use(require("./routes/products.routes"));
app.use(require("./routes/orders.routes"));

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(port, () => {
  console.log(`Server is running at port ${port}`);
});
