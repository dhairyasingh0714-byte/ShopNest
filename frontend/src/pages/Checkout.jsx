import React, { useState, useContext } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { clearCart } from '../redux/cartSlice';
import '../styles/cart.css';

const Checkout = () => {
  const { user } = useContext(AuthContext);
  const cartItems = useSelector((state) => state.cart.cartItems);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [address, setAddress] = useState({
    fullName: '',
    street: '',
    city: '',
    postalCode: '',
    country: ''
  });
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const totalPrice = cartItems.reduce((acc, item) => acc + item.price * item.qty, 0);

  const saveOrder = async (paymentId) => {
    const saveOrderRes = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user.token}`
      },
      body: JSON.stringify({
        items: cartItems,
        totalAmount: totalPrice,
        address,
        paymentId
      })
    });

    const data = await saveOrderRes.json();
    if (!saveOrderRes.ok) {
      throw new Error(data.message || 'Order saving failed');
    }

    dispatch(clearCart());
    navigate('/ordersuccess');
  };

  const createPaymentOrder = async () => {
    try {
      const orderRes = await fetch('/api/payment/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: totalPrice })
      });
      
      if (!orderRes.ok) {
        const orderData = await orderRes.json();
        throw new Error(orderData.message || `Payment initialization failed (${orderRes.status})`);
      }
      
      const orderData = await orderRes.json();
      return orderData;
    } catch (err) {
      console.error('Payment order creation error:', err);
      throw new Error(err.message || 'Failed to connect to payment service. Please check your internet connection.');
    }
  };

  const handleRazorpayPayment = async () => {
    const orderData = await createPaymentOrder();

    if (!window.Razorpay || !orderData.key) {
      throw new Error('Razorpay is not configured. Please enable Razorpay in the backend or select Cash on Delivery.');
    }

    const options = {
      key: orderData.key,
      amount: orderData.amount,
      currency: orderData.currency,
      name: 'ShopNest',
      description: 'ShopNest Order Payment',
      order_id: orderData.id,
      handler: async (response) => {
        try {
          const verifyRes = await fetch('/api/payment/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(response)
          });

          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            setError(verifyData.message || 'Payment verification failed');
            return;
          }

          try {
            await saveOrder(response.razorpay_payment_id);
          } catch (error) {
            setError(error.message || 'Order saving failed');
          }
        } catch (error) {
          console.error('Payment verification error:', error);
          setError('Payment verification failed. ' + (error.message || 'Please try again.'));
        }
      },
      prefill: {
        name: address.fullName,
        email: user?.email,
        contact: '9999999999'
      },
      theme: {
        color: '#f97316'
      }
    };

    const razorpay = new window.Razorpay(options);
    razorpay.open();
  };

  const handlePayment = async () => {
    if (cartItems.length === 0) {
      throw new Error('Your cart is empty');
    }

    if (paymentMethod === 'cod') {
      await saveOrder('cash_on_delivery_' + Date.now());
      return;
    }

    await handleRazorpayPayment();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!user) {
      alert('Please login first');
      navigate('/login');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await handlePayment();
    } catch (error) {
      setError(error.message || 'Payment failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="checkout-container">
      <h2>Checkout</h2>
      <div className="checkout-content">
        <form onSubmit={handleSubmit} className="shipping-form">
          <h3>Shipping Address</h3>
          <input type="text" placeholder="Full Name" required value={address.fullName} onChange={(e) => setAddress({ ...address, fullName: e.target.value })} />
          <input type="text" placeholder="Street" required value={address.street} onChange={(e) => setAddress({ ...address, street: e.target.value })} />
          <input type="text" placeholder="City" required value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} />
          <input type="text" placeholder="Postal Code" required value={address.postalCode} onChange={(e) => setAddress({ ...address, postalCode: e.target.value })} />
          <input type="text" placeholder="Country" required value={address.country} onChange={(e) => setAddress({ ...address, country: e.target.value })} />

          <div className="payment-options">
            <h3>Payment Method</h3>
            <label className="payment-option">
              <input type="radio" name="paymentMethod" value="razorpay" checked={paymentMethod === 'razorpay'} onChange={(e) => setPaymentMethod(e.target.value)} />
              <span>
                <strong>Online Payment</strong>
                <small>Pay securely with Razorpay.</small>
              </span>
            </label>
            <label className="payment-option">
              <input type="radio" name="paymentMethod" value="cod" checked={paymentMethod === 'cod'} onChange={(e) => setPaymentMethod(e.target.value)} />
              <span>
                <strong>Cash on Delivery</strong>
                <small>Confirm now and pay when your order arrives.</small>
              </span>
            </label>
          </div>

          {error && <p className="checkout-error">{error}</p>}

          <div className="checkout-summary">
            <h4>Total to Pay: Rs. {totalPrice.toFixed(2)}</h4>
            <button type="submit" className="btn" disabled={submitting}>
              {submitting ? 'Processing...' : 'Place Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Checkout;
