/**
 * M-Pesa Checkout Component
 * A React functional component for E-commerce Checkout & M-Pesa Payment
 * 
 * Features:
 * - Order Summary with cart items and subtotal
 * - M-Pesa payment method with Kenyan phone validation
 * - Loading overlay with STK push simulation
 */

import React, { useState, useEffect } from 'react';
import './MPesaCheckout.css';

// Mock cart data - in real app, this would come from props or context
const useCart = () => {
  const [items, setItems] = useState([]);
  
  useEffect(() => {
    // Load cart from localStorage
    const savedCart = localStorage.getItem('gadgetnest_cart');
    if (savedCart) {
      setItems(JSON.parse(savedCart));
    }
  }, []);
  
  return items;
};

const MPesaCheckout = () => {
  const cartItems = useCart();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('mpesa');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');
  
  // Calculate subtotal
  const subtotal = cartItems.reduce((total, item) => {
    return total + (item.price * item.quantity);
  }, 0);
  
  // Format currency
  const formatCurrency = (amount) => {
    return `Ksh ${amount.toLocaleString('en-KE')}`;
  };
  
  // Validate Kenyan phone number
  const validatePhoneNumber = (phone) => {
    // Remove any spaces or special characters
    const cleaned = phone.replace(/[\s\-\(\)]/g, '');
    
    // Check for valid Kenyan formats:
    // 2547XXXXXXXX (international format)
    // 07XXXXXXXX (local format)
    // 7XXXXXXXX (without leading zero)
    const patterns = [
      /^254[17]\d{8}$/,  // 2547XXXXXXXX or 2541XXXXXXXX
      /^07\d{8}$/,       // 07XXXXXXXX
      /^7\d{8}$/         // 7XXXXXXXX
    ];
    
    return patterns.some(pattern => pattern.test(cleaned));
  };
  
  // Format phone number for display
  const formatPhoneNumber = (phone) => {
    const cleaned = phone.replace(/[\s\-\(\)]/g, '');
    if (cleaned.startsWith('254')) {
      return `+${cleaned}`;
    }
    if (cleaned.startsWith('07')) {
      return `+254${cleaned.slice(1)}`;
    }
    if (cleaned.startsWith('7')) {
      return `+254${cleaned}`;
    }
    return phone;
  };
  
  // Handle phone input change
  const handlePhoneChange = (e) => {
    const value = e.target.value;
    // Allow only numbers and common phone characters
    const filtered = value.replace(/[^0-9\s\-\(\)]/g, '');
    setPhoneNumber(filtered);
    setError('');
  };
  
  // Handle payment submission
  const handlePayNow = async () => {
    // Validate phone number
    if (!validatePhoneNumber(phoneNumber)) {
      setError('Please enter a valid Kenyan phone number (e.g., 254712345678 or 07XXXXXXXX)');
      return;
    }
    
    // Show processing modal
    setIsProcessing(true);
    setShowModal(true);
    
    // Simulate M-Pesa STK push and payment processing
    // In production, this would call the backend API
    setTimeout(() => {
      // Mock successful payment
      handlePaymentSuccess();
    }, 5000);
  };
  
  // Handle successful payment
  const handlePaymentSuccess = () => {
    setIsProcessing(false);
    setShowModal(false);
    
    // Clear cart after successful payment
    localStorage.removeItem('gadgetnest_cart');
    
    // Navigate to success page
    // In a real app, use React Router: navigate('/order-success')
    window.location.href = '/order-success/';
  };
  
  // Handle modal cancel
  const handleCancel = () => {
    setShowModal(false);
    setIsProcessing(false);
  };
  
  // Check if pay button should be disabled
  const isPayDisabled = !validatePhoneNumber(phoneNumber) || cartItems.length === 0;

  return (
    <div className="mpesa-checkout">
      {/* Header */}
      <div className="checkout-header">
        <h1>Checkout</h1>
        <a href="/cart/" className="back-to-cart">
          ← Back to Cart
        </a>
      </div>
      
      <div className="checkout-container">
        {/* Order Summary Section */}
        <div className="order-summary">
          <h2>Order Summary</h2>
          
          {cartItems.length === 0 ? (
            <div className="empty-cart-message">
              <p>Your cart is empty</p>
              <a href="/products/" className="continue-shopping">
                Continue Shopping
              </a>
            </div>
          ) : (
            <>
              <div className="cart-items">
                {cartItems.map((item) => (
                  <div key={item.id} className="cart-item">
                    <div className="item-details">
                      <span className="item-name">{item.name}</span>
                      <span className="item-quantity">Qty: {item.quantity}</span>
                    </div>
                    <span className="item-price">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              
              <div className="subtotal-section">
                <div className="subtotal-row">
                  <span>Subtotal</span>
                  <span className="subtotal-amount">{formatCurrency(subtotal)}</span>
                </div>
                <p className="tax-note">* Tax and shipping calculated by backend</p>
              </div>
            </>
          )}
        </div>
        
        {/* Payment Method Section */}
        <div className="payment-section">
          <h2>Payment Method</h2>
          
          <div className="payment-methods">
            <label className={`payment-option ${paymentMethod === 'mpesa' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="paymentMethod"
                value="mpesa"
                checked={paymentMethod === 'mpesa'}
                onChange={() => setPaymentMethod('mpesa')}
              />
              <span className="payment-icon">📱</span>
              <span className="payment-name">M-Pesa</span>
            </label>
          </div>
          
          {/* M-Pesa Phone Input */}
          {paymentMethod === 'mpesa' && (
            <div className="mpesa-input-section">
              <label htmlFor="phone" className="phone-label">
                Enter M-Pesa Phone Number
              </label>
              <input
                type="tel"
                id="phone"
                className={`phone-input ${error ? 'error' : ''}`}
                placeholder="e.g., 254712345678 or 07XXXXXXXX"
                value={phoneNumber}
                onChange={handlePhoneChange}
                maxLength={12}
              />
              {error && <p className="error-message">{error}</p>}
              <p className="phone-hint">
                Format: 2547XXXXXXXX or 07XXXXXXXX
              </p>
            </div>
          )}
          
          {/* Pay Now Button */}
          <button
            className="pay-now-btn"
            disabled={isPayDisabled || isProcessing}
            onClick={handlePayNow}
          >
            {isProcessing ? 'Processing...' : `Pay ${formatCurrency(subtotal)} with M-Pesa`}
          </button>
        </div>
      
      {/* Loading Modal Overlay */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="spinner-container">
              <div className="spinner"></div>
            <h3>Processing Payment</h3>
            <p className="mpesa-instructions">
              Request sent! Please check your phone for the M-Pesa PIN prompt.
            </p>
            <p className="phone-confirmation">
              Confirming payment from: <strong>{formatPhoneNumber(phoneNumber)}</strong>
            </p>
            <div className="loading-progress">
              <div className="progress-bar"></div>
            <p className="waiting-text">Waiting for payment confirmation...</p>
            <button className="cancel-btn" onClick={handleCancel}>
              Cancel
            </button>
          </div>
      )}
    </div>
  );
};

export default MPesaCheckout;
