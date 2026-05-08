"""
Serializers for the Gadgetnest e-commerce store API.
"""
from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Collection, Category, Product, ProductImage, Cart, CartItem, Order, OrderItem, Customer


class ProductImageSerializer(serializers.ModelSerializer):
    """Serializer for ProductImage model."""
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ['id', 'image', 'image_url', 'is_primary', 'created_at']

    def get_image_url(self, obj):
        if obj.image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.image.url)
            return obj.image.url
        return None


class CategorySerializer(serializers.ModelSerializer):
    """Serializer for Category model."""
    product_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'description', 'image_url', 'product_count', 'created_at']

    def get_product_count(self, obj):
        return obj.products.count()


class CollectionSerializer(serializers.ModelSerializer):
    """Serializer for Collection model."""
    product_count = serializers.SerializerMethodField()

    class Meta:
        model = Collection
        fields = ['id', 'name', 'slug', 'description', 'image_url', 'product_count', 'is_active', 'created_at']

    def get_product_count(self, obj):
        return obj.products.count()


class ProductSerializer(serializers.ModelSerializer):
    """Serializer for Product model."""
    category_name = serializers.CharField(source='category.name', read_only=True)
    collection_name = serializers.CharField(source='collection.name', read_only=True)
    discount_percentage = serializers.IntegerField(read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'slug', 'description', 'price', 'original_price',
            'discount_percentage', 'category', 'category_name', 'collection',
            'collection_name', 'image_url', 'images', 'stock', 'is_available', 'is_featured',
            'created_at', 'updated_at'
        ]


class ProductListSerializer(serializers.ModelSerializer):
    """Serializer for Product list view."""
    category_name = serializers.CharField(source='category.name', read_only=True)
    discount_percentage = serializers.IntegerField(read_only=True)

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'slug', 'image_url', 'price', 'original_price',
            'discount_percentage', 'category_name', 'stock', 'is_available', 'is_featured'
        ]


class CartItemSerializer(serializers.ModelSerializer):
    """Serializer for CartItem model."""
    product = ProductListSerializer(read_only=True)
    total_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = CartItem
        fields = ['id', 'product', 'quantity', 'total_price', 'created_at']


class CartSerializer(serializers.ModelSerializer):
    """Serializer for Cart model."""
    items = CartItemSerializer(many=True, read_only=True)
    total_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    total_items = serializers.IntegerField(read_only=True)

    class Meta:
        model = Cart
        fields = ['id', 'user', 'session_key', 'items', 'total_price', 'total_items', 'created_at']


class CartItemCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating/updating CartItem."""
    
    class Meta:
        model = CartItem
        fields = ['product', 'quantity']


class OrderItemSerializer(serializers.ModelSerializer):
    """Serializer for OrderItem model."""
    product_name = serializers.CharField(source='product.name', read_only=True)

    class Meta:
        model = OrderItem
        fields = ['id', 'product', 'product_name', 'quantity', 'price', 'total']


class OrderSerializer(serializers.ModelSerializer):
    """Serializer for Order model."""
    items = OrderItemSerializer(many=True, read_only=True)
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)

    class Meta:
        model = Order
        fields = [
            'order_number', 'status', 'mpesa_phone', 'mpesa_checkout_request_id', 
            'mpesa_result_code', 'subtotal', 'tax', 'total', 'notes',
            'items', 'created_at', 'updated_at'
        ]


class UserSerializer(serializers.ModelSerializer):
    """Serializer for User model."""
    
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name']


class CheckoutSerializer(serializers.Serializer):
    """Serializer for checkout request validation."""
    phone_number = serializers.CharField(max_length=15)
    notes = serializers.CharField(max_length=500, required=False, allow_blank=True)
    order_items = serializers.ListField(
        child=serializers.DictField(
            child=serializers.CharField()
        ),
        required=False
    )

    def validate_phone_number(self, value):
        import re
        phone = re.sub(r'[^\d+]', '', value)
        if not re.match(r'^(2547|07)\d{8}$', phone):
            raise serializers.ValidationError('Invalid Kenyan phone number. Use 2547XXXXXXXX or 07XXXXXXXX.')
        return phone


class CustomerSerializer(serializers.ModelSerializer):
    """Serializer for Customer model."""
    user = UserSerializer(read_only=True)
    role = serializers.CharField(read_only=True)

    class Meta:
        model = Customer
        fields = ['id', 'user', 'role', 'phone', 'address', 'city', 'state', 'zip_code', 'country', 'created_at']
        read_only_fields = ['role', 'user']

    def create(self, validated_data):
        """Override create to auto-assign 'customer' role and prevent frontend override."""
        validated_data['role'] = 'customer'
        user_data = validated_data.pop('user', None)
        
        # Create User first if not provided
        if user_data:
            user = User.objects.create_user(**user_data)
        else:
            # Expect user_id from request context or raise error
            user_id = self.context['request'].data.get('user_id')
            if user_id:
                user = User.objects.get(id=user_id)
            else:
                raise serializers.ValidationError("User ID required for customer creation")
        
        validated_data['user'] = user
        return super().create(validated_data)
