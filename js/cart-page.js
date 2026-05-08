// Cart Page JavaScript
document.addEventListener('DOMContentLoaded', function() {
    renderCart();
});

// Render cart items
function renderCart() {
    const items = cart.items;
    const itemsContainer = document.getElementById('cartItems');
    const emptyCartEl = document.getElementById('emptyCart');

    if (!items || items.length === 0) {
        itemsContainer.innerHTML = '';
        emptyCartEl.style.display = 'block';
        updateCartSummary();
        return;
    }

    emptyCartEl.style.display = 'none';
    
    itemsContainer.innerHTML = items.map(item => `
        <div class="cart-item">
            <div class="cart-item-image">${item.image || '📦'}</div>
            <div class="cart-item-details">
                <h3>${item.name}</h3>
                <p class="cart-item-category">${item.category || 'Gadgets'}</p>
                <div class="cart-item-price">${formatCurrency(convertToKsh(item.price))}</div>
            <div class="cart-item-quantity">
                <button class="qty-btn" onclick="updateCartQuantity(${item.id}, ${item.quantity - 1})">-</button>
                <span>${item.quantity}</span>
                <button class="qty-btn" onclick="updateCartQuantity(${item.id}, ${item.quantity + 1})">+</button>
            </div>
            <div class="cart-item-total">
                ${formatCurrency(convertToKsh(item.price * item.quantity))}
            </div>
            <button class="cart-item-remove" onclick="removeFromCart(${item.id})">&times;</button>
        </div>
    `).join('');

    updateCartSummary();
}

// Update cart summary
function updateCartSummary() {
    const subtotal = cart.getTotal();

    const subtotalEl = document.getElementById('cartSubtotal');
    const totalEl = document.getElementById('cartTotal');

    if (subtotalEl) subtotalEl.textContent = formatCurrency(subtotal);
    if (totalEl) totalEl.textContent = formatCurrency(subtotal);
}

// Apply promo code
function applyPromoCode() {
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
        const subtotal = cart.getTotal();
        const discount = subtotal * promo.discount;
        
        if (messageEl) {
            messageEl.className = 'promo-message success';
            messageEl.textContent = 'Code applied! You save ' + formatCurrency(convertToKsh(discount));
        }
        
        localStorage.setItem('promoDiscount', JSON.stringify({ code: code, discount: promo.discount }));
    } else if (messageEl) {
        messageEl.className = 'promo-message error';
        messageEl.textContent = 'Invalid promo code';
    }
}

// Proceed to checkout - FIXED: Redirect to Django checkout URL
function proceedToCheckout() {
    if (cart.getCount() === 0) {
        showNotification('Your cart is empty!', 'error');
        return;
    }

    // Save cart for checkout
    const checkoutData = {
        items: cart.items,
        subtotal: cart.getTotal(),
        promo: localStorage.getItem('promoDiscount')
    };
    localStorage.setItem('checkoutData', JSON.stringify(checkoutData));
    
    // Redirect to Django checkout page
    window.location.href = '/checkout/';
}

// Update quantity and re-render
function updateCartQuantity(productId, quantity) {
    cart.updateQuantity(productId, quantity);
    renderCart();
}

// Remove and re-render
function removeFromCart(productId) {
    cart.removeItem(productId);
    renderCart();
}
