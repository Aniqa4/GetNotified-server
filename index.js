const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { connectMongoDB } = require("./connectDB");

const app = express();
const port = process.env.PORT || 5000;

//middlewares
app.use(cors());
app.use(express.json());

// Swagger setup
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Radiance API',
      version: '1.0.0',
      description: 'Radiance API documentation'
    },
    servers: [{ url: `http://localhost:${port}` }],
  },
  apis: ['./routes/*.js', './models/*.js'],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/swagger.json', (req, res) => res.json(swaggerSpec));

//connection to mongoDb
connectMongoDB(
  `mongodb+srv://${process.env.MongoDB_USER}:${process.env.MongoDB_PASS}@cluster0.pfkgkpr.mongodb.net/radiance?retryWrites=true&w=majority&appName=Cluster0`
);

// Routes
app.use(require("./routes/categories.routes"));
app.use(require("./routes/products.routes"));
app.use(require("./routes/orders.routes"));

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(port, () => {
  console.log(`Server is running at port ${port}`);
});
