const Razorpay = require('razorpay');
const crypto = require('crypto');

const createOrder = async (req, res) => {
  try {
    console.log('Creating Razorpay order with key_id:', process.env.RAZORPAY_KEY_ID);
    const instance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    // Razorpay accepts amount in paise
    const options = {
      amount: req.body.amount * 100,
      currency: "INR",
    };

    console.log('Creating order with options:', options);
    const order = await instance.orders.create(options);
    console.log('Order created:', order);
    if (!order) return res.status(500).send("Some error occured");
    res.json({
      ...order,
      key: process.env.RAZORPAY_KEY_ID
    });
  } catch (error) {
    console.error('Payment creation error:', error);
    res.status(500).json({ message: error.message || 'Payment failed to initialize' });
  }
};

const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSign = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(sign.toString())
      .digest("hex");

    if (razorpay_signature === expectedSign) {
      return res.status(200).json({ message: "Payment verified successfully" });
    } else {
      return res.status(400).json({ message: "Invalid signature sent!" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message || 'Payment verification failed' });
  }
};

module.exports = { createOrder, verifyPayment };
