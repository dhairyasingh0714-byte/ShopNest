const Order = require('../models/Order');
const sendEmail = require('../utils/sendEmail');
const demoStore = require('../data/demoStore');

const addOrderItems = async (req, res) => {
  try {
    const { items, totalAmount, address, paymentId } = req.body;
    if (items && items.length === 0) {
      return res.status(400).json({ message: 'No order items' });
    } else {
      if (global.__USE_MEMORY_DB) {
        const order = {
          _id: `demo-order-${Date.now()}`,
          userId: req.user._id,
          items,
          totalAmount,
          address,
          paymentId,
          status: 'Pending',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        demoStore.orders.push(order);
        return res.status(201).json(order);
      }

      const order = new Order({
        userId: req.user._id,
        items,
        totalAmount,
        address,
        paymentId
      });
      const createdOrder = await order.save();

      // Send Order Confirmation Email
      const message = `
        <h2>Order Confirmation</h2>
        <p>Hello ${req.user.name},</p>
        <p>Your order has been successfully placed! Order ID: <strong>${createdOrder._id}</strong></p>
        <p>Total Amount Paid: $${totalAmount.toFixed(2)}</p>
        <p>It will be shipped to: ${address.street}, ${address.city}</p>
        <p>Thank you for shopping with ShopNest!</p>
      `;

      await sendEmail({
        email: req.user.email,
        subject: 'ShopNest - Order Confirmation',
        message
      });

      res.status(201).json(createdOrder);
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMyOrders = async (req, res) => {
  try {
    if (global.__USE_MEMORY_DB) {
      return res.json(demoStore.orders.filter((order) => order.userId === req.user._id));
    }

    const orders = await Order.find({ userId: req.user._id });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getOrders = async (req, res) => {
  try {
    if (global.__USE_MEMORY_DB) {
      const orders = demoStore.orders.map((order) => ({
        ...order,
        userId: demoStore.users.find((user) => user._id === order.userId) || order.userId
      }));
      return res.json(orders);
    }

    const orders = await Order.find({}).populate('userId', 'id name');
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    if (global.__USE_MEMORY_DB) {
      const order = demoStore.orders.find((item) => item._id === req.params.id);
      if (!order) return res.status(404).json({ message: 'Order not found' });
      order.status = req.body.status || order.status;
      order.updatedAt = new Date().toISOString();
      return res.json(order);
    }

    const order = await Order.findById(req.params.id);
    if (order) {
      order.status = req.body.status || order.status;
      const updatedOrder = await order.save();
      res.json(updatedOrder);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { addOrderItems, getMyOrders, getOrders, updateOrderStatus };
