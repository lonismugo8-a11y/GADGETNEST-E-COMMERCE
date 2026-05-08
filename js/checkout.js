// Checkout JavaScript - Summary and Order Submission

let checkoutData = {
    items: [],
    subtotal: 0,
    promoDiscount: null
};

document.addEventListener('DOMContentLoaded', function() {
    // Only run on checkout page
    if (!document.getElementById('checkoutContainer')) return;
    
    initCheckout();
});

// Initialize checkout page
function initCheckout() {
    // Check if user is logged in
    if (!isLoggedIn()) {
        showNotification('Please login to checkout', 'error');
        window.location.href = '/login/?next=/checkout/';
        return;
    }
    
    // Load cart data
    loadCheckoutData();
    
    // Render checkout summary
    renderCheckoutSummary();
    
    // Setup form handlers
    setupCheckoutForm();
}

// Load checkout data from localStorage or cart
function loadCheckoutData() {
    const savedCheckout = localStorage.getItem('checkoutData');
    if (savedCheckout) {
        checkoutData = JSON.parse(savedCheckout);
    } else {
        // Get from cart
        checkoutData.items = getCartItems();
        checkoutData.subtotal = getCartSubtotal();
    }
    
    // Get promo discount
    const promoStr = localStorage.getItem('promoDiscount');
    if (promoStr) {
        checkoutData.promoDiscount = JSON.parse(promoStr);
    }
}

// Render checkout summary
function renderCheckoutSummary() {
    const itemsContainer = document.getElementById('checkoutItems');
    const subtotalEl = document.getElementById('checkoutSubtotal');
    const discountEl = document.getElementById('checkoutDiscount');
    const totalEl = document.getElementById('checkoutTotal');
    
    if (!itemsContainer) return;
    
    // Check if cart is empty
    if (!checkoutData.items || checkoutData.items.length === 0) {
        itemsContainer.innerHTML = '<p class="empty-cart">Your cart is empty</p>';
        const checkoutForm = document.getElementById('checkoutForm');
        if (checkoutForm) checkoutForm.style.display = 'none';
        return;
    }
    
    // Render items
    itemsContainer.innerHTML = checkoutData.items.map(item => `
        <div class="checkout-item">
            <div class="checkout-item-image">${item.image || '📦'}</div>
            <div class="checkout-item-details">
                <h4>${item.name}</h4>
                <p>${item.category || 'Gadgets'}</p>
                <p>Qty: ${item.quantity}</p>
            </div>
            <div class="checkout-item-price">
                ${formatCurrency(item.price * item.quantity)}
            </div>
        </div>
    `).join('');
    
    // Calculate totals
    let subtotal = checkoutData.subtotal;
    let discount = 0;
    
    if (checkoutData.promoDiscount) {
        discount = subtotal * checkoutData.promoDiscount.discount;
        subtotal = subtotal - discount;
    }
    
    // Update summary elements
    if (subtotalEl) subtotalEl.textContent = formatCurrency(checkoutData.subtotal);
    if (discountEl) {
        if (discount > 0) {
            discountEl.textContent = `-${formatCurrency(discount)}`;
            discountEl.style.display = 'block';
        } else {
            discountEl.style.display = 'none';
        }
    }
    if (totalEl) totalEl.textContent = formatCurrency(subtotal);
    
    // Store final total for checkout
    checkoutData.total = subtotal;
}

// Setup checkout form
function setupCheckoutForm() {
    const form = document.getElementById('checkoutForm');
    if (!form) return;
    
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await submitOrder();
    });
}

// Submit order to backend
async function submitOrder() {
    const submitBtn = document.getElementById('submitOrderBtn');
    const originalText = submitBtn ? submitBtn.textContent : 'Place Order';
    
    // Validate cart
    const validation = validateCartForCheckout();
    if (!validation.valid) {
        showNotification(validation.message, 'error');
        return;
    }
    
    // Get user
    const user = getCurrentUser();
    if (!user) {
        showNotification('Please login to place an order', 'error');
        window.location.href = '/login/?next=/checkout/';
        return;
    }
    
    // Prepare order data
    const orderItems = getOrderItems();
    
    // Show loading
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Processing...';
    }
    
    // Prepare payload - only order_items and user_id as per requirements
    // Backend will calculate final total including tax/shipping
    const orderData = {
        user: user.id,
        order_items: orderItems.map(item => ({
            product: item.id,
            quantity: item.quantity
        }))
    };
    
    try {
        // Try to submit to API
        const response = await apiRequest(getApiUrl('orders'), {
            method: 'POST',
            body: JSON.stringify(orderData)
        });
        
        // Success!
        showNotification('Order placed successfully!', 'success');
        
        // Clear cart after successful order
        clearCart();
        localStorage.removeItem('checkoutData');
        localStorage.removeItem('promoDiscount');
        
        // Redirect to success page or orders
        setTimeout(() => {
            window.location.href = `/orders/`;
        }, 1500);
        
    } catch (error) {
        console.error('Order submission error:', error);
        
        // Handle different error types
        if (error.message && error.message.includes('401')) {
            showNotification('Please login to place an order', 'error');
            window.location.href = '/login/?next=/checkout/';
            return;
        }
        
        if (error.message && error.message.includes('404')) {
            showNotification('Product not found. Some items may be unavailable.', 'error');
            return;
        }
        
        // Demo mode - create order locally
        await createDemoOrder(orderData);
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
    }
}

// Create demo order in offline mode
async function createDemoOrder(orderData) {
    // Generate order number
    const orderNumber = generateOrderNumber();
    
    // Calculate totals
    const subtotal = checkoutData.subtotal;
    let discount = 0;
    if (checkoutData.promoDiscount) {
        discount = subtotal * checkoutData.promoDiscount.discount;
    }
    const finalSubtotal = subtotal - discount;
    
    // Create demo order object
    const demoOrder = {
        id: Date.now(),
        order_number: orderNumber,
        status: 'pending',
        subtotal: finalSubtotal,
        total: finalSubtotal,
        created_at: new Date().toISOString(),
        items: checkoutData.items.map(item => ({
            product_name: item.name,
            quantity: item.quantity,
            price: item.price,
            total: item.price * item.quantity
        }))
    };
    
    // Store in localStorage (demo orders)
    const demoOrders = JSON.parse(localStorage.getItem('demoOrders') || '[]');
    demoOrders.unshift(demoOrder);
    localStorage.setItem('demoOrders', JSON.stringify(demoOrders));
    
    // Clear cart
    clearCart();
    localStorage.removeItem('checkoutData');
    localStorage.removeItem('promoDiscount');
    
    showNotification('Order placed successfully! (Demo Mode)', 'success');
    
    // Redirect to orders
    setTimeout(() => {
        window.location.href = '/orders/';
    }, 1500);
}

// Generate order number
function generateOrderNumber() {
    const timestamp = new Date().toISOString().slice(0,10).replace(/-/g,'');
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `ORD-${timestamp}-${random}`;
}

// ==========================================
// ADDITIONAL CHECKOUT FUNCTIONS
// ==========================================

// Update quantity in checkout
function updateCheckoutQuantity(productId, change) {
    const item = checkoutData.items.find(i => i.id === productId);
    if (!item) return;
    
    const newQty = item.quantity + change;
    if (newQty <= 0) {
        // Remove item
        checkoutData.items = checkoutData.items.filter(i => i.id !== productId);
    } else {
        item.quantity = newQty;
    }
    
    // Recalculate subtotal
    checkoutData.subtotal = checkoutData.items.reduce((sum, item) => {
        return sum + (item.price * item.quantity);
    }, 0);
    
    // Save to localStorage
    localStorage.setItem('checkoutData', JSON.stringify(checkoutData));
    
    // Re-render
    renderCheckoutSummary();
}

// Remove item from checkout
function removeCheckoutItem(productId) {
    checkoutData.items = checkoutData.items.filter(i => i.id !== productId);
    checkoutData.subtotal = checkoutData.items.reduce((sum, item) => {
        return sum + (item.price * item.quantity);
    }, 0);
    
    localStorage.setItem('checkoutData', JSON.stringify(checkoutData));
    renderCheckoutSummary();
}

// Apply promo code
function applyCheckoutPromo() {
    const codeInput = document.getElementById('promoCode');
    if (!codeInput) return;
    
    const code = codeInput.value.trim().toUpperCase();
    const messageEl = document.getElementById('promoMessage');
    
    const promoCodes = {
        'WELCOME10': { discount: 0.10, description: '10% off' },
        'SAVE20': { discount: 0.20, description: '20% off' },
        'GADGET50': { discount: 0.50, description: '50% off' }
    };
    
    if (promoCodes[code]) {
        const promo = promoCodes[code];
        checkoutData.promoDiscount = promo;
        localStorage.setItem('promoDiscount', JSON.stringify(promo));
        
        if (messageEl) {
            messageEl.textContent = `Code applied! ${promo.description}`;
            messageEl.className = 'promo-message success';
            messageEl.style.display = 'block';
        }
        
        renderCheckoutSummary();
        showNotification(`Promo code applied! ${promo.description}`, 'success');
    } else {
        if (messageEl) {
            messageEl.textContent = 'Invalid promo code';
            messageEl.className = 'promo-message error';
            messageEl.style.display = 'block';
        }
    }
}

// Get checkout data
function getCheckoutData() {
    return checkoutData;
}

// Clear checkout data
function clearCheckoutData() {
    checkoutData = {
        items: [],
        subtotal: 0,
        promoDiscount: null
    };
    localStorage.removeItem('checkoutData');
    localStorage.removeItem('promoDiscount');
}

// ==========================================
// BACKEND ORDER SUBMISSION (for reference)
// ==========================================

/*
Backend expects:
POST /api/orders/
{
    "user": <user_id>,
    "order_items": [
        {"product": <product_id>, "quantity": <qty>},
        ...
    ]
}

Backend calculates:
- subtotal: sum of (product_price * quantity)
- total: subtotal
*/

