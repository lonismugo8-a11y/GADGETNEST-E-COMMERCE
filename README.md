# E-commerce Frontend - HTML, CSS, JavaScript

A complete frontend interface for the Django e-commerce backend, built with vanilla HTML, CSS, and JavaScript.

## Features

✅ **Product Catalog** - Browse all products with filtering and search
✅ **Shopping Cart** - Add, remove, update items with real-time totals
✅ **Category Filtering** - Filter by category, price, search
✅ **Product Details** - View detailed product information
✅ **User Authentication** - Login to access features
✅ **Responsive Design** - Works on desktop, tablet, and mobile
✅ **Cart Persistence** - Cart saved in browser localStorage
✅ **Coupon System** - Apply discount codes
✅ **Modern UI** - Beautiful gradient design with animations

## Project Structure

```
frontend/
├── index.html          # Homepage with featured products
├── products.html       # All products with filters
├── cart.html           # Shopping cart page
├── login.html          # Login/authentication page
├── css/
│   └── style.css       # All styles (responsive)
└── js/
    ├── config.js       # API configuration
    ├── cart.js         # Cart management
    ├── home.js         # Homepage functionality
    ├── products.js     # Products page functionality
    ├── cart-page.js    # Cart page functionality
    └── auth.js         # Authentication functionality
```

## Setup Instructions

### Step 1: Ensure Django Backend is Running

The frontend needs the Django backend to be running:

```powershell
# Navigate to Django project
cd C:\Users\USER\Downloads\ecommerce_backend

# Activate virtual environment
venv\Scripts\activate

# Start server
python manage.py runserver
```

Server should be running at: **http://localhost:8000**

### Step 2: Open Frontend

**Option A: Using Live Server (Recommended)**

1. Install Live Server extension in VS Code
2. Right-click `index.html`
3. Select "Open with Live Server"

**Option B: Direct File Access**

1. Navigate to the frontend folder
2. Double-click `index.html`
3. Browser will open the site

**Option C: Using Python HTTP Server**

```powershell
# Navigate to frontend folder
cd frontend

# Start server
python -m http.server 8080

# Open browser to http://localhost:8080
```

## Usage Guide

### Homepage (index.html)

- View featured products
- Browse categories
- Quick navigation to products
- See store features

### Products Page (products.html)

**Features:**
- Search products by name or description
- Filter by category
- Filter by price range
- Sort by: Name, Price (Low-High), Price (High-Low), Newest
- Click product card to view details in modal
- Add to cart directly from product cards

**How to Use:**
1. Use search bar to find specific products
2. Click category filters on left sidebar
3. Select price range
4. Sort results with dropdown
5. Click "Add to Cart" to add items

### Shopping Cart (cart.html)

**Features:**
- View all cart items
- Update quantities with +/- buttons
- Remove items
- See subtotal, tax (8%), shipping ($10)
- Apply promo codes
- Proceed to checkout

**Available Promo Codes:**
- `WELCOME10` - 10% off orders over $50
- `SAVE20` - $20 off orders over $100

**How to Use:**
1. Review items in cart
2. Adjust quantities as needed
3. Enter promo code and click "Apply"
4. Click "Proceed to Checkout"

### Login Page (login.html)

**Test Credentials:**
- **Admin:** admin / admin123
- **User:** user1 / password123

**Features:**
- Login to existing account
- View account information
- Logout functionality

## How It Connects to Django

### API Endpoints Used

The frontend connects to these Django REST API endpoints:

```javascript
// Products
GET /api/products/              // All products
GET /api/products/featured/     // Featured products
GET /api/products/{slug}/       // Product details

// Categories
GET /api/categories/            // All categories

// Authentication
POST /api-auth/login/           // Login
POST /api-auth/logout/          // Logout

// Cart (requires authentication)
GET /api/cart/current/          // Get cart
POST /api/cart/add_item/        // Add to cart
POST /api/cart/update_item/     // Update quantity
POST /api/cart/remove_item/     // Remove item

// Orders (requires authentication)
GET /api/orders/                // User's orders
POST /api/orders/create_from_cart/  // Create order
```

### Configuration

API base URL is set in `js/config.js`:

```javascript
const API_CONFIG = {
    BASE_URL: 'http://localhost:8000/api',
    // ...
};
```

**To change the backend URL:**
1. Open `js/config.js`
2. Change `BASE_URL` to your Django server URL

## Features Explained

### Cart Management

The cart is managed entirely in browser localStorage:

```javascript
// Cart stored as JSON
localStorage.setItem('shoppingCart', JSON.stringify(items));

// Retrieved on page load
const items = JSON.parse(localStorage.getItem('shoppingCart'));
```

**Persistence:**
- Cart survives page refreshes
- Cart persists across sessions
- Cart clears only when user clears or completes order

### Real-time Filtering

Products are filtered client-side for instant results:

```javascript
// Filter by search term
products.filter(p => p.name.toLowerCase().includes(searchTerm))

// Filter by category
products.filter(p => p.category === categoryId)

// Filter by price range
products.filter(p => p.price >= min && p.price <= max)
```

### Authentication Flow

```
1. User enters credentials
2. POST to /api-auth/login/
3. Django sets session cookie
4. Frontend stores login state in localStorage
5. Subsequent API requests include credentials
```

## Customization

### Change Colors

Edit `css/style.css`:

```css
:root {
    --primary-color: #667eea;     /* Main color */
    --secondary-color: #764ba2;   /* Secondary color */
    --accent-color: #f093fb;      /* Accent */
    /* ... */
}
```

### Add New Pages

1. Create new HTML file
2. Include same navigation structure
3. Link CSS and JS files:

```html
<link rel="stylesheet" href="css/style.css">
<script src="js/config.js"></script>
<script src="js/cart.js"></script>
```

### Modify Product Display

Edit product card template in `js/home.js` or `js/products.js`:

```javascript
const productHTML = `
    <div class="product-card">
        <!-- Your custom structure -->
    </div>
`;
```

## Browser Compatibility

✅ Chrome (recommended)
✅ Firefox
✅ Safari
✅ Edge
✅ Opera

**Required Features:**
- ES6 JavaScript support
- Fetch API
- localStorage
- CSS Grid & Flexbox

## Performance Optimization

### Current Optimizations:
- Minimal external dependencies (no frameworks)
- CSS animations use transform (GPU accelerated)
- Images loaded lazily (placeholder emojis)
- Client-side filtering (fast, no server requests)

### Future Improvements:
- Image lazy loading for real product images
- Service worker for offline support
- Bundle and minify JS/CSS
- CDN for static assets

## Troubleshooting

### Products Not Loading

**Error:** "Failed to load products"

**Solutions:**
1. Check Django server is running (`python manage.py runserver`)
2. Check console for CORS errors
3. Verify API URL in `js/config.js`
4. Check Django CORS settings in `settings.py`

### Cart Not Persisting

**Issue:** Cart clears on refresh

**Solutions:**
1. Check browser localStorage is enabled
2. Check browser console for errors
3. Try different browser
4. Clear browser cache and reload

### Login Not Working

**Error:** "Invalid credentials"

**Solutions:**
1. Verify backend is running
2. Check test credentials: admin/admin123
3. Check console for CORS errors
4. Ensure `credentials: 'include'` in fetch requests

### CORS Errors

**Error:** "CORS policy blocked"

**Solution:** Add to Django `settings.py`:

```python
CORS_ALLOW_ALL_ORIGINS = True  # Development only!
CORS_ALLOW_CREDENTIALS = True
```

## Development Tips

### Testing Locally

1. **Use browser DevTools:**
   - Console: Check for errors
   - Network: Monitor API requests
   - Application: View localStorage

2. **Test different scenarios:**
   - Empty cart
   - Full cart
   - Invalid coupons
   - Out of stock products

3. **Test responsiveness:**
   - Desktop (1920x1080)
   - Tablet (768x1024)
   - Mobile (375x667)

### Debugging

```javascript
// Enable debug mode in console
localStorage.setItem('debug', 'true');

// View cart contents
console.log(cart.items);

// Check API responses
fetch(url).then(r => r.json()).then(console.log);
```

## Next Steps

### Enhancements to Add:

1. **Product Images** - Replace emojis with real images
2. **User Registration** - Add signup page
3. **Order History** - Show past orders
4. **Wishlist** - Save favorite products
5. **Product Reviews** - Display and add reviews
6. **Advanced Search** - Search with filters
7. **Checkout Flow** - Multi-step checkout
8. **Payment Integration** - Stripe, PayPal
9. **Email Notifications** - Order confirmations
10. **Loading States** - Better loading indicators

### Framework Migration:

Consider migrating to a framework for larger apps:
- **React** - Component-based, large ecosystem
- **Vue.js** - Simpler, progressive framework
- **Svelte** - Compile-time framework

## File Sizes

```
index.html      ~5 KB
products.html   ~6 KB
cart.html       ~5 KB
login.html      ~4 KB
style.css       ~20 KB
config.js       ~2 KB
cart.js         ~3 KB
home.js         ~4 KB
products.js     ~8 KB
cart-page.js    ~4 KB
auth.js         ~5 KB

Total: ~66 KB (uncompressed)
```

## License

MIT License - Free to use and modify

## Support

For issues:
1. Check browser console for errors
2. Verify Django backend is running
3. Check this README for solutions
4. Review API responses in Network tab

---

**Enjoy your e-commerce frontend!** 🛍️
