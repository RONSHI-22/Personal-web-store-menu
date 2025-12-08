const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const Product = require("./models/product");

const app = express();

// MIDDLEWARES
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve HTML files
app.use(express.static(path.join(__dirname)));

// Serve uploaded images
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname)
});
const upload = multer({ storage });

// MongoDB Atlas connection
mongoose.connect("mongodb+srv://ron1:rondb_user@ronshi.30ipur5.mongodb.net/products?retryWrites=true&w=majority&appName=Ronshi", {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log("Connected to MongoDB Atlas"))
.catch(err => console.log("MongoDB Connection Error:", err));


// ---------------- ROUTES ----------------

// Load index.html
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Get all products
app.get("/api/products", async (req, res) => {
  const products = await Product.find().sort({ createdAt: -1 });
  res.json(products);
});

// Add product
app.post("/api/products", upload.single("image"), async (req, res) => {
  try {
    const { name, price, description, category } = req.body;

    const product = new Product({
      name,
      price: Number(price),
      description,
      category,
      image: req.file ? req.file.filename : null
    });

    await product.save();
    res.json({ message: "Product saved!", product });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// Update product
app.put("/api/products/:id", upload.single("image"), async (req, res) => {
  try {
    const { name, price, description, category } = req.body;

    const updateData = {
      name,
      price: Number(price),
      description,
      category
    };

    const prev = await Product.findById(req.params.id);

    if (req.file) {
      updateData.image = req.file.filename;

      if (prev.image) {
        const oldPath = `uploads/${prev.image}`;
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
    }

    await Product.findByIdAndUpdate(req.params.id, updateData);
    res.json({ message: "Product updated" });

  } catch {
    res.status(500).json({ error: "Server error" });
  }
});

// Delete product
app.delete("/api/products/:id", async (req, res) => {
  const p = await Product.findById(req.params.id);

  if (p.image) {
    const imgPath = `uploads/${p.image}`;
    if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
  }

  await Product.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted" });
});


// START SERVER
app.listen(3020, () => {
  console.log("Server running on http://localhost:3020");
});


