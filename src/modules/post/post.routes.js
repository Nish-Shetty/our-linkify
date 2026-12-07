const express = require("express");
const authMiddleware = require("../../middleware/auth");
const postUpload = require("../../config/multer-upload");

const {
  newPost,
  getMyPosts,
  getPostFollowing,
  deletePost,
  likeOrUnlikePost,
  addCommentInPost,
  replyToCommentInPost,
  deleteCommentFromPost,
} = require("./post.controller");
const router = express.Router();

router.post("/", authMiddleware, postUpload.array("media", 10), newPost);
router.get("/myposts", authMiddleware, getMyPosts);
router.get("/following", authMiddleware, getPostFollowing);
router.delete("/:postId", authMiddleware, deletePost);
//like/unlike posts
router.patch("/:postId/like", authMiddleware, likeOrUnlikePost);
//add comments in posts
router.post("/:postId/comments", authMiddleware, addCommentInPost);
//reply comment
router.post(
  "/:postId/comments/:commentId/replies",
  authMiddleware,
  replyToCommentInPost,
);
// to delete comment from posts
router.delete(
  "/:postId/comments/:commentId",
  authMiddleware,
  deleteCommentFromPost,
);
module.exports = router;
