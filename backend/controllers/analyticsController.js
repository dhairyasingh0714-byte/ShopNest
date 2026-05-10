const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const demoStore = require('../data/demoStore');

const getAdminStats = async (req, res) => {
  try {
    let totalOrders, totalProducts, totalUsers, totalRevenue;

    // Try to get stats from MongoDB first
    try {
      totalOrders = await Order.countDocuments({});
      totalProducts = await Product.countDocuments({});
      totalUsers = await User.countDocuments({ role: 'user' });

      const orders = await Order.find({});
      totalRevenue = orders.reduce((acc, item) => acc + item.totalAmount, 0);
    } catch (dbError) {
      // Fallback to demoStore if MongoDB is unavailable
      console.warn('Using demo data for analytics');
      totalOrders = demoStore.orders.length;
      totalProducts = demoStore.products.length;
      totalUsers = demoStore.users.filter((u) => u.role === 'user').length;
      totalRevenue = demoStore.orders.reduce((acc, item) => acc + (item.totalAmount || 0), 0);
    }

    res.json({ totalOrders, totalProducts, totalUsers, totalRevenue });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getAdminStats };
