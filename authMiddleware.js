// authMiddleware.js
const jwt = require("jsonwebtoken");

const SECRET_KEY = "MY_SECRET_KEY";

function authenticateToken(req, res, next) {
  // 1. Read Authorization header
  const authHeader = req.headers["authorization"];

  // 2. Check if header exists
  if (!authHeader) {
    return res.status(401).json({ message: "Token missing" });
  }

  // 3. Extract token from "Bearer <token>"
  const token = authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Invalid token format" });
  }

  // 4. Verify token
  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) {
      return res.status(403).json({ message: "Token invalid or expired" });
    }

    // 5. Attach decoded payload
    req.user = user;

    // 6. Continue
    next();
  });
}

module.exports = authenticateToken;
