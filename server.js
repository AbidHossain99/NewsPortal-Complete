// server.js
const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const cors = require("cors");
const mongoose = require("mongoose");
const authenticateToken = require("./authMiddleware");

// Models
const User = require("./models/User");
const News = require("./models/News");
const Comment = require("./models/Comment");

const app = express();
app.use(express.json());
app.use(cors());

const SECRET_KEY = "MY_SECRET_KEY";

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/jwt_news_portal_db')
  .then(() => console.log('Connected to MongoDB: jwt_news_portal_db'))
  .catch(err => console.error('MongoDB connection error:', err));


// --- AUTHENTICATION ---

app.post("/register", async (req, res) => {
  const { username, password, role } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }

  try {
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: "Username already exists" });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    const newUser = new User({
      username,
      password: hashedPassword,
      role: role || "student"
    });

    await newUser.save();
    res.status(201).json({ message: "User registered successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error registering user" });
  }
});

app.post("/login", async (req, res) => {
  const { username, password } = req.body;

  try {
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    const isValid = bcrypt.compareSync(password, user.password);
    if (!isValid) {
      return res.status(401).json({ message: "Invalid password" });
    }

    const token = jwt.sign(
      { userId: user._id, role: user.role, username: user.username },
      SECRET_KEY,
      { expiresIn: "1h" }
    );

    res.json({ token });
  } catch (error) {
    res.status(500).json({ message: "Login error" });
  }
});

app.post("/logout", (req, res) => {
  res.json({ message: "Logout successful" });
});

app.get("/profile", authenticateToken, async (req, res) => {
  res.json({
    message: "Profile accessed",
    user: req.user,
  });
});

app.get("/admin", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access only" });
  }
  res.json({ message: "Welcome Admin!" });
});


// --- NEWS CRUD ---

app.get("/news", async (req, res) => {
  let { search, page, limit } = req.query;

  const query = {};
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { content: { $regex: search, $options: 'i' } }
    ];
  }

  page = parseInt(page) || 1;
  limit = parseInt(limit) || 10;
  const skip = (page - 1) * limit;

  try {
    const total = await News.countDocuments(query);
    const newsItems = await News.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Map _id to id for frontend compatibility if needed, though frontend likely handles _id or id loosely.
    // Let's return objects as is, but ensure frontend uses _id or id.
    // Mongoose objects have _id. I'll verify frontend usage.
    // Frontend uses `item.id`. I should map `_id` to `id` for compatibility.

    const data = newsItems.map(item => ({
      id: item._id,
      ...item.toObject()
    }));

    res.json({
      page,
      limit,
      total,
      data
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching news" });
  }
});

app.post("/news", authenticateToken, async (req, res) => {
  const { title, content } = req.body;

  if (!title || !content) {
    return res.status(400).json({ message: "Title and content are required" });
  }

  try {
    const newNews = new News({
      title,
      content,
      authorId: req.user.userId,
      authorName: req.user.username
    });

    await newNews.save();

    res.status(201).json({
      id: newNews._id,
      ...newNews.toObject()
    });
  } catch (error) {
    res.status(500).json({ message: "Error creating news" });
  }
});

app.put("/news/:id", authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { title, content } = req.body;

  try {
    const newsItem = await News.findById(id);
    if (!newsItem) {
      return res.status(404).json({ message: "News not found" });
    }

    if (newsItem.authorId.toString() !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (title) newsItem.title = title;
    if (content) newsItem.content = content;

    await newsItem.save();
    res.json({
      id: newsItem._id,
      ...newsItem.toObject()
    });
  } catch (error) {
    res.status(500).json({ message: "Error updating news" });
  }
});

app.delete("/news/:id", authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    const newsItem = await News.findById(id);
    if (!newsItem) {
      return res.status(404).json({ message: "News not found" });
    }

    if (newsItem.authorId.toString() !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: "Not authorized" });
    }

    await News.deleteOne({ _id: id });
    await Comment.deleteMany({ newsId: id });

    res.json({ message: "News deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting news" });
  }
});


// --- COMMENTS CRUD ---

app.get("/news/:newsId/comments", async (req, res) => {
  const { newsId } = req.params;

  try {
    const comments = await Comment.find({ newsId }).sort({ createdAt: -1 });
    const data = comments.map(c => ({
      id: c._id,
      ...c.toObject()
    }));
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: "Error fetching comments" });
  }
});

app.post("/news/:newsId/comments", authenticateToken, async (req, res) => {
  const { newsId } = req.params;
  const { content } = req.body;

  if (!content) {
    return res.status(400).json({ message: "Content required" });
  }

  try {
    const newComment = new Comment({
      content,
      newsId,
      userId: req.user.userId,
      username: req.user.username
    });

    await newComment.save();
    res.status(201).json({
      id: newComment._id,
      ...newComment.toObject()
    });
  } catch (error) {
    res.status(500).json({ message: "Error adding comment" });
  }
});

app.delete("/comments/:id", authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    const comment = await Comment.findById(id);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    if (comment.userId.toString() !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: "Not authorized" });
    }

    await Comment.deleteOne({ _id: id });
    res.json({ message: "Comment deleted" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting comment" });
  }
});


const server = app.listen(3000, () => {
  console.log("Server running on port 3000");
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error('ERROR: Port 3000 is already in use!');
  } else {
    console.error('Server error:', e);
  }
});

process.on('uncaughtException', (err) => { console.error('UNCAUGHT EXCEPTION:', err); });
process.on('unhandledRejection', (reason, promise) => { console.error('UNHANDLED REJECTION:', reason); });
process.on('exit', (code) => { console.log(`Process exited with code: ${code}`); });
