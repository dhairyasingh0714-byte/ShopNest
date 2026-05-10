const jwt = require('jsonwebtoken');
const User = require('../models/User');
const demoStore = require('../data/demoStore');

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (global.__USE_MEMORY_DB) {
        const user = demoStore.users.find((item) => item._id === decoded.id);
        if (!user) return res.status(401).json({ message: 'Not authorized, user not found' });
        req.user = demoStore.toPublicUser(user);
        return next();
      }

      req.user = await User.findById(decoded.id).select('-password');
      next();
    } catch (error) {
      res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Not authorized, no token' });
  }
};

module.exports = { protect };
