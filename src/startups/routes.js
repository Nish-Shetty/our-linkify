const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const logger = require("../config/logger");
const userRoutes = require("../modules/user/user.routes");
const chatRoutes = require("../modules/chat/chat.routes");
const postRoutes = require("../modules/post/post.routes");

module.exports = function (app) {
  app.use(cors());
  app.use(express.json());

  // cookie
  app.use(cookieParser());

  app.use("/api/user", userRoutes);
  app.use("/api/posts", postRoutes);
  app.use("/api/chats", chatRoutes);

  // Custom Error Handler
  app.use((error, req, res, next) => {
    console.log("Error Middleware is running!!!", error);

    logger.error(error.message, {
      method: req.method,
      path: req.originalUrl,
      stack: error.stack,
    });
    return res
      .status(500)
      .json({ message: "Something went wrong with server!" });
  });
};
