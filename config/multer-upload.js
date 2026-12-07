const multer = require("multer");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/posts");
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const originalName = file.originalname
      .replace("/\s+/g", "-")
      .replace("/[^a-zA-Z0-9.-]/g", "");

    cb(null, `${timestamp}-${originalName}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "video/mp4",
    "video/mov",
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        "Invalid filetype. Only JPEG, PNG, GIF, MP4, MOV are supported",
        false,
      ),
    );
  }
};

const postUpload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 15 * 1024 * 1024 }, // keep upload limit as 15 mb for images/videos
});

module.exports = postUpload;
