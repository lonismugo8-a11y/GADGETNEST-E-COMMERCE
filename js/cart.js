// Cart Management with Stock Validation and Error Handling
class ShoppingCart {
    constructor() {
        this.items = this.loadCart();
        this.maxQuantityPerItem = 99; // Maximum quantity per item
        this.updateNavCartCount();
    }

    // Load cart from localStorage
    loadCart() {
        const saved = localStorage.getItem('gadgetnest_cart');
        return saved ? JSON.parse(saved) : [];
    }

    // Save cart to localStorage
    saveCart() {
        localStorage.setItem('gadgetnest_cart', JSON.stringify(this.items));
        this.updateNavCartCount();
        // Dispatch custom event for cart updates
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: this.items }));
    }

    // Add item to cart with stock validation
    async addItem(productId, productName, price, category = '', image = '', stock = 0) {
        const existingItem = this.items.find(item => item.id === productId);

        // If stock is provided, validate against it
        if (stock !== undefined && stock !== null && stock > 0) {
            const currentQty = existingItem ? existingItem.quantity : 0;
            
            if (currentQty >= stock) {
                showNotification(`Sorry, only ${stock} items available in stock!`, 'error');
                return { success: false, message: 'Insufficient stock', availableStock: stock };
            }
        }

        if (existingItem) {
            // Check if we can add more (if stock is known)
            if (stock !== undefined && stock !== null && stock > 0) {
                if (existingItem.quantity >= stock) {
                    showNotification(`Sorry, only ${stock} items available in stock!`, 'error');
                    return { success: false, message: 'Insufficient stock', availableStock: stock };
                }
                if (existingItem.quantity >= this.maxQuantityPerItem) {
                    showNotification(`Maximum quantity (${this.maxQuantityPerItem}) reached!`, 'error');
                    return { success: false, message: 'Max quantity reached' };
                }
            }
            existingItem.quantity++;
        } else {
            this.items.push({
                id: productId,
                name: productName,
                price: parseFloat(price),
                category: category,
                image: image,
                quantity: 1,
                stock: stock || null // Store stock info for future reference
            });
        }

        this.saveCart();
        showNotification(`"${productName}" added to cart!`, 'success');
        return { success: true, message: 'Item added to cart' };
    }

    // Add item with stock check from API
    async addItemWithStockCheck(productId, productName, price, category = '', image = '') {
        try {
            // Try to get product stock from API
            const product = await apiRequest(`${getApiUrl('products')}${productId}/`);
            const stock = product.stock || 0;
            
            return this.addItem(productId, productName, price, category, image, stock);
        } catch (error) {
            // If API fails, add without stock validation
            console.log('Could not verify stock, adding without validation');
            return this.addItem(productId, productName, price, category, image, null);
        }
    }

    // Remove item from cart
    removeItem(productId) {
        const item = this.items.find(i => i.id === productId);
        this.items = this.items.filter(item => item.id !== productId);
        this.saveCart();
        
        if (item) {
            showNotification(`"${item.name}" removed from cart`, 'info');
        }
        
        return { success: true };
    }

    // Update item quantity with validation
    updateQuantity(productId, quantity, maxStock = null) {
        const item = this.items.find(item => item.id === productId);
        
        if (!item) {
            return { success: false, message: 'Item not found in cart' };
        }

        // If maxStock is provided, validate
        if (maxStock !== null && maxStock !== undefined && maxStock > 0) {
            if (quantity > maxStock) {
                showNotification(`Sorry, only ${maxStock} items available!`, 'error');
                return { success: false, message: 'Insufficient stock', availableStock: maxStock };
            }
        }

        // Enforce max quantity
        if (quantity > this.maxQuantityPerItem) {
            showNotification(`Maximum quantity is ${this.maxQuantityPerItem}!`, 'error');
            return { success: false, message: 'Max quantity reached' };
        }

        if (item) {
            if (quantity <= 0) {
                return this.removeItem(productId);
            } else {
                item.quantity = quantity;
                this.saveCart();
            }
        }

        return { success: true, message: 'Quantity updated' };
    }

    // Get item by ID
    getItem(productId) {
        return this.items.find(item => item.id === productId);
    }

    // Get cart subtotal (items only, no tax/shipping)
    getSubtotal() {
        return this.items.reduce((total, item) => {
            return total + (item.price * item.quantity);
        }, 0);
    }

    // Get formatted subtotal
    getFormattedSubtotal() {
        return formatCurrency(this.getSubtotal());
    }

    // Get cart total
    getTotal() {
        return this.getSubtotal();
    }

    // Get cart count
    getCount() {
        return this.items.reduce((total, item) => {
            return total + item.quantity;
        }, 0);
    }

    // Clear cart
    clear() {
        this.items = [];
        this.saveCart();
        showNotification('Cart cleared', 'info');
    }

    // Update nav cart count badge
    updateNavCartCount() {
        const badge = document.getElementById('navCartCount');
        if (badge) {
            const count = this.getCount();
            badge.textContent = count;
            badge.style.display = count > 0 ? 'inline-block' : 'none';
        }
    }

    // Get cart items for API submission
    getOrderItems() {
        return this.items.map(item => ({
            product: item.id,
            quantity: item.quantity
        }));
    }

    // Validate cart for checkout
    validateForCheckout() {
        if (this.items.length === 0) {
            return { valid: false, message: 'Cart is empty' };
        }
        
        // Check if all items have valid data
        for (const item of this.items) {
            if (!item.id || !item.name || item.price <= 0 || item.quantity <= 0) {
                return { valid: false, message: 'Invalid item in cart' };
            }
        }
        
        return { valid: true, message: 'Cart is valid for checkout' };
    }

    // Sync cart with backend (optional - for logged in users)
    async syncWithBackend() {
        try {
            const cartData = {
                items: this.items.map(item => ({
                    product: item.id,
                    quantity: item.quantity
                }))
            };
            
            await apiRequest(getApiUrl('cart'), {
                method: 'POST',
                body: JSON.stringify(cartData)
            });
        } catch (error) {
            console.log('Using local cart - backend not available');
        }
    }
}

// Create global cart instance
let cart;

document.addEventListener('DOMContentLoaded', () => {
    cart = new ShoppingCart();
    cart.updateNavCartCount();
});

// Add to cart function (called from product cards)
function addToCart(productId, productName, price, category = '', image = '') {
    return cart.addItem(productId, productName, price, category, image);
}

// Add to cart with stock check
function addToCartWithStockCheck(productId, productName, price, category = '', image = '') {
    return cart.addItemWithStockCheck(productId, productName, price, category, image);
}

// Remove from cart function
function removeFromCart(productId) {
    return cart.removeItem(productId);
}

// Update cart quantity
function updateCartQuantity(productId, quantity, maxStock = null) {
    return cart.updateQuantity(productId, quantity, maxStock);
}

// Get cart instance
function getCart() {
    return cart;
}

// Get cart items
function getCartItems() {
    return cart ? cart.items : [];
}

// Get cart subtotal
function getCartSubtotal() {
    return cart ? cart.getSubtotal() : 0;
}

// Get formatted subtotal
function getFormattedSubtotal() {
    return cart ? cart.getFormattedSubtotal() : formatCurrency(0);
}

// Clear cart
function clearCart() {
    if (cart) {
        cart.clear();
    }
}

// Validate cart for checkout
function validateCartForCheckout() {
    return cart ? cart.validateForCheckout() : { valid: false, message: 'Cart not initialized' };
}

// Get order items for API
function getOrderItems() {
    return cart ? cart.getOrderItems() : [];
}

