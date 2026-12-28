const express = require("express");
const multer = require("multer");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const { uploadPhoto, removePhoto } = require("../controllers/profileController");

// the photo stays in memory (max 2 MB, jpg / png / webp only) and goes straight to ImageKit
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only jpg, png or webp images are allowed"));
  },
}).single("photo");

const readPhoto = (req, res, next) =>
  upload(req, res, (err) => {
    if (!err) return next();
    const message = err.code === "LIMIT_FILE_SIZE" ? "The image must be 2 MB or smaller" : err.message;
    res.status(400).json({ message });
  });

router.put("/photo", authMiddleware, readPhoto, uploadPhoto);
router.delete("/photo", authMiddleware, removePhoto);

module.exports = router;
