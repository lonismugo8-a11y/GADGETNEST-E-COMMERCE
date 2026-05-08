// Cart Page - Backend API Version
document.addEventListener('DOMContentLoaded', async function() {
    await loadCart();
});

// Load and render cart from API
async function loadCart() {
    try {
        const cartData = await refreshCart();
        renderCart(cartData.items || []);
        updateCartSummary(cartData);
    } catch (error) {
        console.error('Failed to load cart:', error);
        document.getElementById('cartItems').innerHTML = '<p>Error loading cart. <a href="/login/">Login required</a></p>';
    }
}

// Render cart items from backend data
function renderCart(items) {
    const itemsContainer = document.getElementById('cartItems');
    const emptyCartEl = document.getElementById('emptyCart');

    if (!items || items.length === 0) {
        itemsContainer.innerHTML = '';
        if (emptyCartEl) emptyCartEl.style.display = 'block';
        return;
    }

    if (emptyCartEl) emptyCartEl.style.display = 'none';
    
    let html = `
        <div class="cart-item-header">
            <div>Product</div>
            <div>Price</div>
            <div>Quantity</div>
            <div>Total</div>
            <div></div>
        </div>
    `;
    
    html += items.map(item => {
        const product = item.product;
        const image = product.image_url || '📦';
        return `
        <div class="cart-item">
            <div class="cart-item-product">
                <div class="cart-item-image">
                    ${image.startsWith('http') ? `<img src="${image}" alt="${product.name}">` : `<span class="emoji">${image}</span>`}
                </div>
                <div class="cart-item-info">
                    <h3>${product.name}</h3>
                    <p class="cart-item-category">${product.category_name || 'Gadgets'}</p>
                </div>
            </div>
            <div class="cart-item-price">${formatCurrency(product.price)}</div>
            <div class="cart-item-quantity">
                <button class="qty-btn" onclick="updateCartQuantity(${product.id}, ${item.quantity - 1})">-</button>
                <span class="qty-display">${item.quantity}</span>
                <button class="qty-btn" onclick="updateCartQuantity(${product.id}, ${item.quantity + 1})">+</button>
            </div>
            <div class="cart-item-total">${formatCurrency(item.total_price)}</div>
            <button class="cart-item-remove" onclick="removeFromCart(${product.id})">&times;</button>
        </div>
        `;
    }).join('');

    itemsContainer.innerHTML = html;
}

// Update cart summary from cartData
function updateCartSummary(cartData) {
    const subtotal = cartData.total_price || 0;
    const subtotalEl = document.getElementById('cartSubtotal');
    const totalEl = document.getElementById('cartTotal');

    if (subtotalEl) subtotalEl.textContent = formatCurrency(subtotal);
    if (totalEl) totalEl.textContent = formatCurrency(subtotal);
}

// Apply promo code (local, not persisted)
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
        if (messageEl) {
            messageEl.className = 'promo-message success';
            messageEl.textContent = `${promo.description} applied!`;
        }
        localStorage.setItem('promoDiscount', JSON.stringify({ code: code, discount: promo.discount }));
        showNotification(`Promo ${promo.description} applied!`, 'success');
    } else if (messageEl) {
        messageEl.className = 'promo-message error';
        messageEl.textContent = 'Invalid promo code';
        showNotification('Invalid promo code', 'error');
    }
}

// Proceed to checkout
async function proceedToCheckout() {
    const cartData = await getCart();
    if (!cartData || cartData.items.length === 0) {
        showNotification('Your cart is empty', 'error');
        return;
    }

    // Save promo for checkout (local)
    const checkoutData = {
        items: cartData.items,
        subtotal: cartData.total_price,
        promo: localStorage.getItem('promoDiscount')
    };
    localStorage.setItem('checkoutData', JSON.stringify(checkoutData));
    
    window.location.href = '/checkout/';
}

// Global functions (called from onclick)
window.updateCartQuantity = async function(productId, quantity) {
    await updateCartQuantity(productId, quantity);
    await loadCart(); // Re-render
};

window.removeFromCart = async function(productId) {
    await removeFromCart(productId);
    await loadCart();
};

window.clearCartItems = async function() {
    if (confirm('Clear all items from cart?')) {
        await clearCart();
        await loadCart();
        showNotification('Cart cleared!', 'success');
    }
};

