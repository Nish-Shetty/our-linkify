const authMiddleware = require("../../middleware/auth");

const {
  getChats,
  getMessages,
  createChat,
  sendMessages,
  createGroupChat,
} = require("./chat.controller");

const router = require("express").Router();

router.get("/", authMiddleware, getChats);

router.get("/:chatId/messages", authMiddleware, getMessages);

//create chat
router.post("/createChat", authMiddleware, createChat);

router.post("/sendMessages", authMiddleware, sendMessages);

//group create chat
router.post("/createGroup", authMiddleware, createGroupChat);

module.exports = router;
