//import multer
import multer from "multer";
// Store uploaded files temporarily in memory
const storage = multer.memoryStorage();
// Allow only image files
//cb function to accept or reject this file
//mime type : image/jpeg , image/png
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true); //two parameters : error,filetrue
  } else {
    cb(new Error("Only image files are allowed!"), false);
  }
}; 
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
});

export default upload;

