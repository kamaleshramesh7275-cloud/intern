
import express from "express";
import User from "../models/userModel.js";
import upload from "../middleware/upload.js";
import cloudinary from "../config/cloudinary.js";
import streamifier from "streamifier";
import checkRole from "../middleware/checkRole.js";

const router = express.Router();

// Function to upload image buffesr to Cloudinary
//Multer recieves the file and stores in data memory
//req.file.buffer
const uploadToCloudinary = (fileBuffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "pulsewo rks",
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result);
      }
    );

    streamifier.createReadStream(fileBuffer).pipe(stream);
  });
};

// CREATE USER
//upload - single("image") tells Multer to accept one file.
router.post("/", upload.single("image"), async (req, res) => {
  let uploadedPublicId;  
  try {
    const { name, email, age, role } = req.body;
    let imageUrl = "";
    let imagePublicId = "";
    // Upload image if provided
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer);
      imageUrl = result.secure_url;
      imagePublicId = result.public_id;
      uploadedPublicId = result.public_id;
    }
    const user = await User.create({
      name,
      email,
      age,
      role,
      imageUrl,
      imagePublicId,
    });

    res.status(201).json({
      message: "User created successfully",
      user,
    });

  } catch (error) {

    // Clean up uploaded image if database operation fails
    if (uploadedPublicId) {
      await cloudinary.uploader.destroy(uploadedPublicId);
    }

    res.status(400).json({
      message: error.message,
    });
  }
});


// GET ALL USERS
router.get("/", async (req, res) => {
  try {
    const users = await User.find();

    res.status(200).json(users);

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});


// GET SINGLE USER
router.get("/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.status(200).json(user);

  } catch (error) {
    res.status(400).json({
      message: "Invalid user ID",
    });
  }
});


// UPDATE USER
router.put("/:id", upload.single("image"), async (req, res) => {
  let newPublicId;

  try {
    const { name, email, age, role } = req.body;

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Update normal user fields
    if (name !== undefined) user.name = name;
    if (email !== undefined) user.email = email;
    if (age !== undefined) user.age = age;
    if (role !== undefined) user.role = role;

    let oldPublicId = user.imagePublicId;

    // Replace image only if a new image is uploaded
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer);

      newPublicId = result.public_id;

      user.imageUrl = result.secure_url;
      user.imagePublicId = result.public_id;
    }

    await user.save();

    // Delete old image only after successful database save
    if (req.file && oldPublicId) {
      try {
        await cloudinary.uploader.destroy(oldPublicId);
      } catch (deleteError) {
        console.error("Old image deletion failed:", deleteError);
      }
    }

    res.status(200).json({
      message: "User updated successfully",
      user,
    });

  } catch (error) {

    // Clean up newly uploaded image if update fails
    if (newPublicId) {
      try {
        await cloudinary.uploader.destroy(newPublicId);
      } catch (deleteError) {
        console.error(deleteError);
      }
    }

    res.status(400).json({
      message: error.message,
    });
  }
});


// DELETE USER
router.delete("/:id",checkRole, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Delete image from Cloudinary
    if (user.imagePublicId) {
      await cloudinary.uploader.destroy(user.imagePublicId);
    }

    // Delete user from MongoDB
    await User.findByIdAndDelete(req.params.id);

    res.status(200).json({
      message: "User deleted successfully",
    });

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

export default router;
