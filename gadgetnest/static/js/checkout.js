// ==========================================
// CHECKOUT SYSTEM - Backend Cart Version
// ==========================================

let checkoutData = {
    items: [],
    subtotal: 0,
    promoDiscount: null
};

document.addEventListener('DOMContentLoaded', async function() {
    if (!document.getElementById('checkoutContainer')) return;
    
    await initCheckout();
});

// Initialize checkout page
async function initCheckout() {
    if (!isLoggedIn()) {
        showNotification('Please login to checkout', 'error');
        saveIntendedUrl('/checkout/');
        window.location.href = '/login/';
        return;
    }
    
    await loadCheckoutData();
    
    if (!checkoutData.items || checkoutData.items.length === 0) {
        showNotification('Your cart is empty', 'error');
        return;
    }
    
    renderCheckoutSummary();
    setupCheckoutForm();
}

// Load checkout data from API
async function loadCheckoutData() {
    try {
        const cartData = await getCart(); // API call
        checkoutData.items = cartData.items || [];
        checkoutData.subtotal = cartData.total_price || 0;
        
        const promoStr = localStorage.getItem('promoDiscount');
        if (promoStr) {
            checkoutData.promoDiscount = JSON.parse(promoStr);
        }
    } catch (error) {
        showNotification('Failed to load cart data', 'error');
        console.error('Checkout load error:', error);
    }
}

// Render checkout summary
function renderCheckoutSummary() {
    const itemsContainer = document.getElementById('checkoutItems');
    const subtotalEl = document.getElementById('checkoutSubtotal');
    const discountEl = document.getElementById('checkoutDiscount');
    const totalEl = document.getElementById('checkoutTotal');
    
    if (!itemsContainer) return;
    
    if (!checkoutData.items || checkoutData.items.length === 0) {
        itemsContainer.innerHTML = '<p class="empty-cart">Your cart is empty</p>';
        const checkoutForm = document.getElementById('checkoutForm');
        if (checkoutForm) checkoutForm.style.display = 'none';
        return;
    }
    
    // Render items from API data: item.product.name, item.product.image_url
    itemsContainer.innerHTML = checkoutData.items.map(item => {
        const product = item.product;
        const image = product.image_url || '📦';
        return `
        <div class="checkout-item">
            <div class="checkout-item-image">
                ${image.startsWith('http') ? `<img src="${image}" alt="${product.name}">` : image}
            </div>
            <div class="checkout-item-details">
                <h4>${product.name}</h4>
                <p>${product.category_name || 'Gadgets'}</p>
                <p>Qty: ${item.quantity}</p>
            </div>
            <div class="checkout-item-price">
                ${formatCurrency(item.total_price)}
            </div>
        </div>
        `;
    }).join('');
    
    let subtotal = checkoutData.subtotal;
    let discount = 0;
    
    if (checkoutData.promoDiscount) {
        discount = subtotal * checkoutData.promoDiscount.discount;
        subtotal -= discount;
    }
    
    if (subtotalEl) subtotalEl.textContent = formatCurrency(checkoutData.subtotal);
    if (discountEl) {
        if (discount > 0) {
            discountEl.textContent = `-${formatCurrency(discount)}`;
            discountEl.style.display = 'flex';
        } else {
            discountEl.style.display = 'none';
        }
    }
    if (totalEl) totalEl.textContent = formatCurrency(subtotal);
    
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

// Submit order - already uses backend checkout
async function submitOrder() {
    const submitBtn = document.getElementById('submitOrderBtn');
    const originalText = submitBtn ? submitBtn.textContent : 'Place Order';
    
    if (!checkoutData.items.length) {
        showNotification('Cart is empty', 'error');
        return;
    }
    
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Processing...';
    }
    
    try {
        const response = await apiRequest('/api/cart/checkout/', {
            method: 'POST',
            body: JSON.stringify({
                phone_number: document.getElementById('phoneNumber')?.value || '',
                notes: document.getElementById('notes')?.value || ''
            })
        });
        
        showNotification('Order placed successfully!', 'success');
        
        // Clear local data
        localStorage.removeItem('checkoutData');
        localStorage.removeItem('promoDiscount');
        await clearCart(); // Backend clear
        
        setTimeout(() => {
            window.location.href = '/orders/';
        }, 1500);
        
    } catch (error) {
        console.error('Order error:', error);
        if (error.message?.includes('401')) {
            window.location.href = '/login/?next=/checkout/';
            return;
        }
        showNotification(error.message || 'Checkout failed', 'error');
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
    }
}

// Apply promo code
function applyCheckoutPromo() {
    const codeInput = document.getElementById('promoCode');
    if (!codeInput) return;
    
    const code = codeInput.value.trim().toUpperCase();
    const messageEl = document.getElementById('promoMessage');
    
    const promoCodes = {
        'WELCOME10': { discount: 0.10 },
        'SAVE20': { discount: 0.20 },
        'GADGET50': { discount: 0.50 }
    };
    
    if (promoCodes[code]) {
        checkoutData.promoDiscount = promoCodes[code];
        localStorage.setItem('promoDiscount', JSON.stringify(promoCodes[code]));
        renderCheckoutSummary();
        showNotification('Promo applied!', 'success');
        if (messageEl) {
            messageEl.textContent = `${code} applied`;
            messageEl.className = 'promo-message success';
            messageEl.style.display = 'block';
        }
    } else if (messageEl) {
        messageEl.textContent = 'Invalid code';
        messageEl.className = 'promo-message error';
        messageEl.style.display = 'block';
    }
}

// Global exports
window.submitOrder = submitOrder;
window.applyCheckoutPromo = applyCheckoutPromo;

