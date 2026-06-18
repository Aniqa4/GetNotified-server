const mongoose = require("mongoose");

async function connectMongoDB(url) {
  return mongoose
    .connect(url, {
      maxPoolSize: 1,
      minPoolSize: 0,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      bufferCommands: false,
    })
    .then(() => console.log("MongoDB Connected"))
    .catch((err) => console.log("Mongo Error", err));
}

module.exports = { connectMongoDB };
