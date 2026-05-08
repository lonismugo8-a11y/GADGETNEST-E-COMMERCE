// Backend Cart API Helper
// Removed all localStorage/JS cart logic - use /api/cart/ endpoints

// Refresh cart data from API and update nav count
async function refreshCart() {
    try {
        const cartData = await apiRequest(getApiUrl('cart'));
        updateNavCartCount(cartData.total_items || 0);
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: cartData }));
        return cartData;
    } catch (error) {
        if (error.message.includes('401')) {
            // Redirect to login if unauthorized
            window.location.href = '/login/?next=' + encodeURIComponent(window.location.pathname);
            return null;
        }
        console.error('Failed to refresh cart:', error);
        updateNavCartCount(0);
        return { items: [], total_items: 0, total_price: 0 };
    }
}

// Update navigation cart badge
function updateNavCartCount(count) {
    const badge = document.getElementById('navCartCount');
    if (badge) {
        badge.textContent = count;
        badge.style.display = count > 0 ? 'inline-block' : 'none';
    }
}

// Add to cart via API
async function addToCart(productId, productName = '', price = 0, category = '', image = '') {
    try {
        const response = await apiRequest(getApiUrl('cart') + 'add/', {
            method: 'POST',
            body: JSON.stringify({
                product_id: productId,
                quantity: 1
            })
        });
        showNotification('Item added to cart!', 'success');
        await refreshCart(); // Optimistic + refresh
        return response;
    } catch (error) {
        showNotification('Failed to add item: ' + (error.message || 'Unknown error'), 'error');
        return null;
    }
}

// Remove from cart via API
async function removeFromCart(productId) {
    try {
        const response = await apiRequest(getApiUrl('cart') + 'remove/', {
            method: 'POST',
            body: JSON.stringify({ product_id: productId })
        });
        showNotification('Item removed from cart', 'info');
        await refreshCart();
        return response;
    } catch (error) {
        showNotification('Failed to remove item', 'error');
        return null;
    }
}

// Update cart quantity via API
async function updateCartQuantity(productId, quantity) {
    try {
        const response = await apiRequest(getApiUrl('cart') + 'update-qty/', {
            method: 'POST',
            body: JSON.stringify({ 
                product_id: productId, 
                quantity: quantity 
            })
        });
        if (quantity <= 0) {
            showNotification('Item removed from cart', 'info');
        }
        await refreshCart();
        return response;
    } catch (error) {
        showNotification('Failed to update quantity', 'error');
        return null;
    }
}

// Get current cart (async)
async function getCart() {
    return await refreshCart();
}

// Clear cart (remove all items)
async function clearCart() {
    const cart = await getCart();
    if (cart && cart.items.length > 0) {
        for (const item of cart.items) {
            await removeFromCart(item.product.id);
        }
    }
}

// Export for global use
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.updateCartQuantity = updateCartQuantity;
window.getCart = getCart;
window.clearCart = clearCart;
window.refreshCart = refreshCart;
window.updateNavCartCount = updateNavCartCount;

// Init on DOM load
document.addEventListener('DOMContentLoaded', () => {
    // Initial nav count refresh
    refreshCart();
});

