// talks to ImageKit with plain fetch (no extra package). Needs IMAGEKIT_PRIVATE_KEY in .env
const auth = () => {
  const key = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!key) throw new Error("Image storage is not set up (IMAGEKIT_PRIVATE_KEY is missing)");
  return "Basic " + Buffer.from(key + ":").toString("base64");
};

// returns { url, fileId }
const uploadImage = async (buffer, mimetype, fileName) => {
  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mimetype }), fileName);
  form.append("fileName", fileName);
  form.append("folder", "/expense-tracker/avatars");
  form.append("useUniqueFileName", "true");
  const res = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    headers: { Authorization: auth() },
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Image upload failed");
  return { url: data.url, fileId: data.fileId };
};

// best effort: a failed delete must never break the user's request
const deleteImage = async (fileId) => {
  if (!fileId) return;
  try {
    await fetch(`https://api.imagekit.io/v1/files/${fileId}`, { method: "DELETE", headers: { Authorization: auth() } });
  } catch (err) {
    console.error("ImageKit delete failed:", err.message);
  }
};

module.exports = { uploadImage, deleteImage };
