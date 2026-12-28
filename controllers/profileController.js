const userModel = require("../models/User");
const { uploadImage, deleteImage } = require("../utils/imagekit");

// the new photo is uploaded first; the old one is deleted only after the new link is saved
const uploadPhoto = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "Choose an image first" });
    const user = await userModel.findById(req.user.id);
    const ext = req.file.mimetype.split("/")[1];
    const saved = await uploadImage(req.file.buffer, req.file.mimetype, `${user._id}.${ext}`);
    const oldFileId = user.photoFileId;
    user.photoUrl = saved.url;
    user.photoFileId = saved.fileId;
    await user.save();
    await deleteImage(oldFileId);
    res.status(200).json({ photoUrl: user.photoUrl });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const removePhoto = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id);
    const oldFileId = user.photoFileId;
    user.photoUrl = undefined;
    user.photoFileId = undefined;
    await user.save();
    await deleteImage(oldFileId);
    res.status(200).json({ photoUrl: "" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { uploadPhoto, removePhoto };
