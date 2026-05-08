from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from django.contrib.auth.models import User
from django.utils import timezone
from django.shortcuts import render, redirect
from django.views.generic import TemplateView
from django.conf import settings
from django.contrib.auth import authenticate, login
from django.contrib import messages
import time
import random
import string
from django.db.models import Q, Min, Max
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from . import serializers
from .models import Collection, Category, Product, Cart, CartItem, Order, OrderItem, Customer
import uuid


# Frontend Page Views
def home(request):
    \"\"\"Home page view.\"\"\" 
    featured_products = Product.objects.filter(is_featured=True, is_available=True).select_related('category', 'collection').prefetch_related('images')[:8]
    categories = Category.objects.all()[:8]
    return render(request, 'store/home.html', {
        'featured_products': featured_products,
        'categories': categories
    })


def products(request):
    \"\"\"Products page view with server-side filtering and sorting.\"\"\" 
    # Get all products
    products = Product.objects.filter(is_available=True).select_related('category', 'collection').prefetch_related('images')
    
    # Get filter parameters
    category_slug = request.GET.get('category')
    search_query = request.GET.get('search', '')
    price_range = request.GET.get('price', 'all')
    sort_by = request.GET.get('sort', 'name')
    
    # Apply category filter
    if category_slug:
        products = products.filter(category__slug=category_slug)
    
    # Apply search filter
    if search_query:
        products = products.filter(
            Q(name__icontains=search_query) | 
            Q(description__icontains=search_query)
        )
    
    # Apply price filter
    if price_range == '0-10000':
        products = products.filter(price__lte=10000)
    elif price_range == '10000-30000':
        products = products.filter(price__gt=10000, price__lte=30000)
    elif price_range == '30000-60000':
        products = products.filter(price__gt=30000, price__lte=60000)
    elif price_range == '60000+':
        products = products.filter(price__gt=60000)
    
    # Apply sorting
    if sort_by == 'price-low':
        products = products.order_by('price')
    elif sort_by == 'price-high':
        products = products.order_by('-price')
    elif sort_by == 'newest':
        products = products.order_by('-created_at')
    else:
        products = products.order_by('name')
    
    # Get all categories for filter sidebar
    categories = Category.objects.all()
    
    # Get price range for filter
    price_min = Product.objects.filter(is_available=True).aggregate(Min('price'))['price__min'] or 0
    price_max = Product.objects.filter(is_available=True).aggregate(Max('price'))['price__max'] or 100000
    
    return render(request, 'store/products.html', {
        'products': products,
        'categories': categories,
        'current_category': category_slug,
        'search_query': search_query,
        'current_price': price_range,
        'current_sort': sort_by,
        'price_min': price_min,
        'price_max': price_max,
    })


def product_detail(request, slug):
    \"\"\"Product detail view.\"\"\" 
    from django.http import Http404
    try:
        product = Product.objects.select_related('category', 'collection').prefetch_related('images').get(slug=slug)
    except Product.DoesNotExist:
        raise Http404(\"Product not found\")
    
    related_products = Product.objects.filter(
        category=product.category, 
        is_available=True
    ).exclude(slug=slug)[:4]
    
    return render(request, 'store/product_detail.html', {
        'product': product,
        'related_products': related_products
    })


def cart(request):
    \"\"\"Cart page view.\"\"\" 
    if request.user.is_authenticated:
        cart, created = Cart.objects.get_or_create(user=request.user)
    else:
        session_key = request.session.session_key
        if not session_key:
            request.session.create()
            session_key = request.session.session_key
        cart, created = Cart.objects.get_or_create(session_key=session_key)
    
    return render(request, 'store/cart.html', {
        'cart': cart
    })


def checkout(request):
    \"\"\"Checkout page view.\"\"\" 
    # Get cart
    if request.user.is_authenticated:
        cart = Cart.objects.filter(user=request.user).first()
    else:
        cart = Cart.objects.filter(session_key=request.session.session_key).first()
    
    if not cart or cart.total_items == 0:
        return redirect('products')
    
    return render(request, 'store/checkout.html', {
        'cart': cart,
        'total': cart.total_price
    })


def login_view(request):
    \"\"\"Custom login view.\"\"\" 
    if request.method == 'POST':
        username = request.POST['username']
        password = request.POST['password']
        user = authenticate(request, username=username, password=password)
        if user is not None:
            login(request, user)
            next_url = request.POST.get('next', '/')
            return redirect(next_url)
        else:
            messages.error(request, 'Invalid username or password.')
    return render(request, 'store/login.html')


def orders(request):
    \"\"\"User orders page.\"\"\" 
    if not request.user.is_authenticated:
        return redirect('login')
    
    orders = Order.objects.filter(user=request.user).order_by('-created_at')
    return render(request, 'store/orders.html', {'orders': orders})


def order_success(request, order_number):
    \"\"\"Order success page.\"\"\" 
    order = Order.objects.get(order_number=order_number, user=request.user)
    return render(request, 'store/order_success.html', {'order': order})


# REST API ViewSets
class CollectionViewSet(viewsets.ModelViewSet):
    queryset = Collection.objects.filter(is_active=True)
    serializer_class = serializers.CollectionSerializer
    permission_classes = [AllowAny]


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = serializers.CategorySerializer
    permission_classes = [AllowAny]


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.filter(is_available=True).select_related('category', 'collection').prefetch_related('images')
    serializer_class = serializers.ProductSerializer
    permission_classes = [AllowAny]

    @action(detail=False, methods=['get'])
    def featured(self, request):
        products = self.queryset.filter(is_featured=True)[:8]
        serializer = self.get_serializer(products, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def categories(self, request):
        categories = Category.objects.all()
        serializer = serializers.CategorySerializer(categories, many=True)
        return Response(serializer.data)


class CartViewSet(viewsets.ModelViewSet):
    serializer_class = serializers.CartSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Cart.objects.filter(user=self.request.user)

    def retrieve(self, request, *args, **kwargs):
        cart, created = Cart.objects.get_or_create(user=request.user)
        serializer = serializers.CartSerializer(cart)
        return Response(serializer.data)

    @action(detail=False, methods=['post'])
    def add(self, request):
        product_id = request.data.get('product_id')
        quantity = request.data.get('quantity', 1)
        if not product_id:
            return Response({'error': 'product_id required'}, status=status.HTTP_400_BAD_REQUEST)
        cart, created = Cart.objects.get_or_create(user=request.user)
        cart_item, created = CartItem.objects.get_or_create(
            cart=cart,
            product_id=product_id,
            defaults={'quantity': quantity}
        )
        if not created:
            cart_item.quantity += quantity
            cart_item.save()
        serializer = serializers.CartSerializer(cart)
        return Response(serializer.data)

    @action(detail=False, methods=['post'], url_path='remove')
    def remove(self, request):
        \"\"\"Remove item from cart\"\"\" 
        product_id = request.data.get('product_id')
        if not product_id:
            return Response({'error': 'product_id required'}, status=status.HTTP_400_BAD_REQUEST)
        cart = Cart.objects.filter(user=request.user).first()
        if cart:
            cart_item = cart.items.filter(product_id=product_id).first()
            if cart_item:
                cart_item.delete()
                serializer = serializers.CartSerializer(cart)
                return Response(serializer.data)
        return Response({'error': 'Item or cart not found'}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=False, methods=['post'], url_path='update-qty')
    def update_qty(self, request):
        \"\"\"Update item quantity\"\"\" 
        product_id = request.data.get('product_id')
        quantity = request.data.get('quantity')
        if not product_id or quantity is None:
            return Response({'error': 'product_id and quantity required'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            quantity = int(quantity)
            if quantity < 0:
                raise ValueError('Quantity cannot be negative')
        except ValueError:
            return Response({'error': 'Invalid quantity'}, status=status.HTTP_400_BAD_REQUEST)
        cart = Cart.objects.filter(user=self.request.user).first()
        if cart:
            cart_item, created = CartItem.objects.get_or_create(cart=cart, product_id=product_id)
            if quantity <= 0:
                cart_item.delete()
            else:
                cart_item.quantity = quantity
                cart_item.save()
            serializer = serializers.CartSerializer(cart)
            return Response(serializer.data)
        return Response({'error': 'Cart not found'}, status=status.HTTP_404_NOT_REQUEST)

    @action(detail=False, methods=['post'], url_path='checkout')
    def checkout(self, request):
        serializer = serializers.CheckoutSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        # Get or create cart (support guest checkout via session)
        session_key = request.session.session_key
        if not session_key:
            request.session.create()
            session_key = request.session.session_key

        cart, _ = Cart.objects.get_or_create(
            user=request.user if request.user.is_authenticated else None,
            session_key=session_key if not request.user.is_authenticated else None
        )

        # Get order items from frontend cart (passed in request or from backend cart)
        order_items_data = serializer.validated_data.get('order_items', [])
        if not order_items_data:
            # Fallback: use backend cart items
            order_items_data = [{
                'product': item.product_id,
                'quantity': item.quantity
            } for item in cart.items.all()]

        if not order_items_data:
            return Response({'error': 'No items in cart'}, status=status.HTTP_400_BAD_REQUEST)

        # Create order
        order_number = str(uuid.uuid4())[:8].upper()
        order = Order.objects.create(
            user=request.user if request.user.is_authenticated else None,
            order_number=order_number,
            mpesa_phone=serializer.validated_data['phone_number'],
            status='paid',  # Demo mode
            subtotal=cart.total_price or 0,
            total=cart.total_price or 0,
            notes=serializer.validated_data.get('notes', '')
        )

        # Create order items
        for item_data in order_items_data:
            product = Product.objects.get(id=item_data['product'])
            OrderItem.objects.create(
                order=order,
                product=product,
                quantity=item_data['quantity'],
                price=product.price,
                total=product.price * item_data['quantity']
            )

        # Clear cart
        cart.items.all().delete()

        # Return minimal order data for frontend
        return Response({
            'id': order.id,
            'order_number': order_number,
            'status': order.status
        })


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = serializers.OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user)

    @action(detail=False, methods=['get'], url_path='me')
    def me(self, request):
        orders = self.get_queryset().order_by('-created_at')
        serializer = self.get_serializer(orders, many=True)
        return Response(serializer.data)


class CustomerViewSet(viewsets.ModelViewSet):
    serializer_class = serializers.CustomerSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Customer.objects.filter(user=self.request.user)
