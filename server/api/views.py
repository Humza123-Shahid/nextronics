import re
from django.db.models import Q, F
from django.db.models import Prefetch
from rest_framework.generics import ListAPIView
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError
from .permissions import IsAdminUserCustom
from .permissions import IsAdminUserStrict
from django.db.models import Q
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework import viewsets, status, permissions, filters, mixins
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .models import User,Profile,ReturnRequest,BackInStockSubscription, Bundle,BundleItem,Coupon, Address, Category,WishlistItem,Wishlist, Brand, Product, ProductVariant, AttributeValue, Inventory, Warehouse, Cart, CartItem, Order, OrderItem, Payment, ShippingMethod, Shipment, Notification, Testimonial, Social,PageVisit
from .serializers import UserSerializer,ProfileSerializer,PasswordChangeSerializer,ReturnRequestSerializer,ReturnRequestCreateSerializer,CouponSerializer,ContactCreateSerializer,WishlistItemSerializer,WishlistSerializer,OrderDetailSerializer, AddressSerializer, CategorySerializer, BrandSerializer, ProductSerializer, ProductVariantSerializer, AttributeValueSerializer, InventorySerializer, WarehouseSerializer, CartSerializer, CartItemSerializer, OrderSerializer, OrderItemSerializer, PaymentSerializer, ShippingMethodSerializer, ShipmentSerializer, NotificationSerializer, TestimonialSerializer, SocialSerializer,PageVisitSerializer,BundleItemSerializer,BundleSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework.exceptions import ValidationError as DRFValidationError
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework.authentication import SessionAuthentication
import uuid
from decimal import Decimal
from .services import get_variant_price
from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone
from rest_framework import generics,status
from rest_framework.decorators import action
from .models import Contact
from .models import Product
# from products.models import Product  # <-- change to your app's path
from django.db.models import Case, When
from .services import validate_coupon,cancel_order, create_return_request
from .serializers import ProductCardSerializer


MIN_ITEMS = 2
MAX_ITEMS = 4
CURRENCY = getattr(settings, 'COMPARE_CURRENCY', '$')

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None  # Disables DRF pagination for this viewset

class ProfileView(generics.RetrieveUpdateAPIView):
    queryset = Profile.objects.all()
    serializer_class = ProfileSerializer
    authentication_classes = [JWTAuthentication]
    # permission_classes = [IsAuthenticated, IsAdminUserCustom]
    permission_classes = [IsAuthenticated]
    pagination_class = None  # Disables DRF pagination for this viewset

    def get_object(self):
        return self.request.user.profile

class AddressViewSet(viewsets.ModelViewSet):
    queryset = Address.objects.all()
    serializer_class = AddressSerializer
    authentication_classes = [JWTAuthentication]
    #permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None

    def get_permissions(self):
            """
            Instantiates and returns the list of permissions that this view requires.
            """
            # If the request is a read action (list or retrieve), make it public (AllowAny)
            if self.action in ['create']:
                permission_classes = [AllowAny]
            elif self.action in ['list','retrieve','update','destroy','set_default']:
                permission_classes = [IsAuthenticated]
            else:
                # Otherwise, enforce your custom admin/staff check
                permission_classes = [IsAuthenticated, IsAdminUserCustom]
            
            return [permission() for permission in permission_classes]

    def get_queryset(self):                       # never expose other users' rows
        return Address.objects.filter(user=self.request.user).order_by("-created_at")

    @transaction.atomic
    def perform_create(self, serializer):
        first = not self.get_queryset().exists()
        addr = serializer.save(user=self.request.user)
        # first address becomes default automatically
        # if first or addr.is_default_shipping:
        if addr.is_default_shipping:
            self._set_default(addr, "shipping")
        # if first or addr.is_default_billing:
        if addr.is_default_billing:
            self._set_default(addr, "billing")

    def _set_default(self, addr, kind):
        field = f"is_default_{kind}"
        self.get_queryset().exclude(pk=addr.pk).filter(**{field: True}).update(**{field: False})
        Address.objects.filter(pk=addr.pk).update(**{field: True})

    @action(detail=True, methods=["post"], url_path="set-default")
    @transaction.atomic
    def set_default(self, request, pk=None):
        addr = self.get_object()
        kind = request.data.get("type")           # "shipping" | "billing"
        if kind not in ("shipping", "billing"):
            return Response({"detail": "type must be shipping or billing"}, status=400)
        self._set_default(addr, kind)
        return Response(self.get_serializer(self.get_object()).data)

    
class PasswordChangeView(generics.GenericAPIView):
    queryset = User.objects.all()
    serializer_class = PasswordChangeSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def post(self, request):
        s = self.get_serializer(data=request.data)
        s.is_valid(raise_exception=True)
        request.user.set_password(s.validated_data["new_password"])
        request.user.save()
        # Session auth: update_session_auth_hash(request, request.user)
        # JWT: blacklist outstanding refresh tokens (simplejwt token_blacklist)
        return Response(status=status.HTTP_204_NO_CONTENT)

class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    authentication_classes = [JWTAuthentication]
    #permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None
    def get_permissions(self):
        """
        Instantiates and returns the list of permissions that this view requires.
        """
        # If the request is a read action (list or retrieve), make it public (AllowAny)
        if self.action in ['list', 'retrieve']:
            permission_classes = [AllowAny]
        else:
            # Otherwise, enforce your custom admin/staff check
            permission_classes = [IsAuthenticated, IsAdminUserCustom]
        
        return [permission() for permission in permission_classes]
    
    

class BrandViewSet(viewsets.ModelViewSet):
    queryset = Brand.objects.all()
    serializer_class = BrandSerializer
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    authentication_classes = [JWTAuthentication]
    #permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None
    def get_permissions(self):
        """
        Instantiates and returns the list of permissions that this view requires.
        """
        # If the request is a read action (list or retrieve), make it public (AllowAny)
        if self.action in ['list', 'retrieve']:
            permission_classes = [AllowAny]
        else:
            # Otherwise, enforce your custom admin/staff check
            permission_classes = [IsAuthenticated, IsAdminUserCustom]
        
        return [permission() for permission in permission_classes]
        
class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    authentication_classes = [JWTAuthentication]
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "name",
        "slug",
        "sku",
        "short_description",
        "description",
        "category__name",
        "brand__name",
    ]
    #permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None
    def get_permissions(self):
        """
        Instantiates and returns the list of permissions that this view requires.
        """
        # If the request is a read action (list or retrieve), make it public (AllowAny)
        if self.action in ['list', 'retrieve']:
            permission_classes = [AllowAny]
        else:
            # Otherwise, enforce your custom admin/staff check
            permission_classes = [IsAuthenticated, IsAdminUserCustom]
        
        return [permission() for permission in permission_classes]


class SpecialHighlightsView(ListAPIView):
    serializer_class = ProductSerializer
    pagination_class = None

    def get_queryset(self):
        limit = min(int(self.request.query_params.get('limit', 8)), 24)
        return (
            Product.objects
            .filter(
                status='active', is_active=True,
                compare_at_price__gt=F('price'),
                rating__gte=4.0,
            )
            .select_related('category')
            .order_by('-sales_count')[:limit]
        )

class ProductVariantViewSet(viewsets.ModelViewSet):
    queryset = ProductVariant.objects.all()
    serializer_class = ProductVariantSerializer
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    authentication_classes = [JWTAuthentication]
    #permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None
    def get_permissions(self):
        """
        Instantiates and returns the list of permissions that this view requires.
        """
        # If the request is a read action (list or retrieve), make it public (AllowAny)
        if self.action in ['list', 'retrieve']:
            permission_classes = [AllowAny]
        else:
            # Otherwise, enforce your custom admin/staff check
            permission_classes = [IsAuthenticated, IsAdminUserCustom]
        
        return [permission() for permission in permission_classes]


class BundleViewSet(viewsets.ModelViewSet):
    queryset = Bundle.objects.all()
    serializer_class = BundleSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None


class CouponViewSet(viewsets.ModelViewSet):
    queryset = Coupon.objects.all()
    serializer_class = CouponSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None

class BundleItemViewSet(viewsets.ModelViewSet):
    queryset = BundleItem.objects.all()
    serializer_class = BundleItemSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None


class AttributeValueViewSet(viewsets.ModelViewSet):
    queryset = AttributeValue.objects.all()
    serializer_class = AttributeValueSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None

class InventoryViewSet(viewsets.ModelViewSet):
    queryset = Inventory.objects.all()
    serializer_class = InventorySerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None

class WarehouseViewSet(viewsets.ModelViewSet):
    queryset = Warehouse.objects.all()
    serializer_class = WarehouseSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None

# class CartViewSet(viewsets.ModelViewSet):
#     queryset = Cart.objects.all()
#     serializer_class = CartSerializer
#     authentication_classes = [JWTAuthentication]
#     permission_classes = [IsAuthenticated, IsAdminUserCustom]
#     pagination_class = None

# class CartViewSet(viewsets.ModelViewSet):
#     queryset = Cart.objects.all()
#     serializer_class = CartSerializer
#     authentication_classes = [JWTAuthentication]
#     permission_classes = [IsAuthenticated]
#     pagination_class = None

#     def get_queryset(self):
#         user = self.request.user
#         if user.is_staff or user.is_superuser:
#             return Cart.objects.all()
#         return Cart.objects.filter(user=user)

#        # Override list to return a single active object for normal users
#     def list(self, request, *args, **kwargs):
#         user = request.user
#         if user.is_staff or user.is_superuser:
#             return super().list(request, *args, **kwargs)
            
#         # Get or automatically create the user's active cart
#         cart, created = Cart.objects.get_or_create(user=user)
#         serializer = self.get_serializer(cart)
#         return Response(serializer.data)

#     def perform_create(self, serializer):
#         user = self.request.user
        
#         # Check if the logged-in user is an administrator
#         if user.is_staff or user.is_superuser:
#             # Look for a specific user ID provided in the request body payload
#             target_user_id = self.request.data.get('user')
            
#             if target_user_id:
#                 # Save the cart using the ID provided by the admin
#                 serializer.save(user_id=target_user_id)
#             else:
#                 # If the admin didn't specify a user, fallback to the admin themselves
#                 serializer.save(user=user)
#         else:
#             # Enforce safety for regular customers: always bind to their own account
#             serializer.save(user=user)


class CartViewSet(viewsets.ModelViewSet):
    queryset = Cart.objects.all()
    serializer_class = CartSerializer
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    authentication_classes = [JWTAuthentication] # Sessions are handled manually now
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def _get_guest_session_key(self):
        """Helper to extract the guest key from headers"""
        # Django converts 'X-Guest-Session-Key' to 'HTTP_X_GUEST_SESSION_KEY'
        return self.request.META.get('HTTP_X_GUEST_SESSION_KEY')

    def _is_admin_panel(self):
        """Helper to detect if request originated from the Admin Panel"""
        return self.request.META.get('HTTP_X_CLIENT_TYPE') == 'admin'

    def get_queryset(self):
        user = self.request.user
        print("usercart:",user)
        if user.is_authenticated and (user.is_staff or user.is_superuser) and self._is_admin_panel():
            return Cart.objects.all()
            
        if user.is_authenticated:
            return Cart.objects.filter(user=user)
            
        # For guests, filter using the header key
        session_key = self._get_guest_session_key()
        if not session_key:
            return Cart.objects.none()
        return Cart.objects.filter(session_key=session_key)

    # def list(self, request, *args, **kwargs):
    #     user = request.user
        
    #     if user.is_authenticated and (user.is_staff or user.is_superuser):
    #         return super().list(request, *args, **kwargs)
            
    #     if user.is_authenticated:
    #         # cart, created = Cart.objects.get_or_create(user=user)
    #         cart= Cart.objects.get(user=user)
    #     else:
    #         session_key = self._get_guest_session_key()
            
    #         # If frontend hasn't generated a key yet, make one here
    #         if not session_key:
    #             session_key = str(uuid.uuid4())
                
    #         # cart, created = Cart.objects.get_or_create(session_key=session_key)
    #         cart= Cart.objects.get(session_key=session_key)
            
    #     serializer = self.get_serializer(cart)
    #     response_data = serializer.data
        
    #     # If a brand new guest key was made, send it back so frontend can save it
    #     if not user.is_authenticated:
    #         response_data['guest_session_key'] = cart.session_key
            
    #     return Response(response_data)
    def list(self, request, *args, **kwargs):
        user = request.user

        if user.is_authenticated and (user.is_staff or user.is_superuser) and self._is_admin_panel():
            return super().list(request, *args, **kwargs)

        if user.is_authenticated:
            cart = Cart.objects.filter(user=user).order_by('-updated_at').first()
            if not cart:
                cart = Cart.objects.create(user=user)
        else:
            session_key = self._get_guest_session_key()
            if not session_key:
                session_key = str(uuid.uuid4())

            cart = Cart.objects.filter(session_key=session_key).order_by('-updated_at').first()
            if not cart:
                cart = Cart.objects.create(session_key=session_key)

        serializer = self.get_serializer(cart)
        response_data = serializer.data

        if not user.is_authenticated:
            response_data['guest_session_key'] = cart.session_key

        return Response(response_data)


    def perform_create(self, serializer):
        user = self.request.user
        
        if user.is_authenticated:
            if user.is_staff or user.is_superuser:
                target_user_id = self.request.data.get('user')
                if target_user_id:
                    serializer.save(user_id=target_user_id)
                else:
                    serializer.save(user=user)
            else:
                serializer.save(user=user)
        else:
            session_key = self._get_guest_session_key() or str(uuid.uuid4())
            serializer.save(session_key=session_key)

# class CartItemViewSet(viewsets.ModelViewSet):
#     queryset = CartItem.objects.all()
#     serializer_class = CartItemSerializer
#     authentication_classes = [JWTAuthentication]
#     permission_classes = [IsAuthenticated, IsAdminUserCustom]
#     pagination_class = None

# class CartItemViewSet(viewsets.ModelViewSet):
#     queryset = CartItem.objects.all()
#     serializer_class = CartItemSerializer
#     authentication_classes = [JWTAuthentication]
#     # Allow any authenticated customer to modify their cart items
#     permission_classes = [IsAuthenticated]
#     pagination_class = None

#     def get_queryset(self):
#         """
#         Filter items so a user can only view/modify items inside their own cart.
#         """
#         user = self.request.user
#         if user.is_staff or user.is_superuser:
#             return CartItem.objects.all()
#         return CartItem.objects.filter(cart__user=user)
        


class CartItemViewSet(viewsets.ModelViewSet):
    queryset = CartItem.objects.all()
    serializer_class = CartItemSerializer
    # Keep JWT but let DRF fall back to Session/Anonymous if no token is provided
    authentication_classes = [JWTAuthentication]
    # Allow anyone (guests and logged-in users) to access the endpoint
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def _is_admin_panel(self):
        # print("cart",self.request.path )
        # return 'admin/' in self.request.path
         return self.request.META.get('HTTP_X_CLIENT_TYPE') == 'admin'

    def get_queryset(self):
        """
        Filter items so a user/guest can only view/modify items inside their own cart.
        """
        user = self.request.user

        # 1. Staff and Superusers see everything
        if user and (user.is_staff or user.is_superuser) and self._is_admin_panel():
            return CartItem.objects.all()
        
        # 2. Authenticated users see their user-bound cart
        if user and user.is_authenticated:
            return CartItem.objects.filter(cart__user=user)
        
        # 3. Guests see their cart based on a unique session key header or session
        guest_session_key = self.request.META.get('HTTP_X_GUEST_SESSION_KEY') or self.request.session.get('cart_id')
        if guest_session_key:
            # Change 'cart__session_key' to match whatever field name holds the string key on your Cart model
            return CartItem.objects.filter(cart__session_key=guest_session_key)
            
        return CartItem.objects.none()


class ProductBundleView(APIView):
    def get(self, request, product_id):
        bundle = (
            Bundle.objects.filter(
                is_active=True,
                primary_variant__product_id=product_id
            )
            .prefetch_related('items__product_variant__product')
            .first()
        )

        if not bundle:
            return Response(None, status=status.HTTP_200_OK)

        items_data = []
        for item in bundle.items.all():
            variant = item.product_variant
            items_data.append({
                'id': variant.id,
                # 'name': f"{variant.product.name} ({variant.name})",
                'name': f"{variant.product.name}",
                'price': float(get_variant_price(variant)),
                # 'image': variant.image.url if getattr(variant, 'image', None) else '',
                'image': (
                    request.build_absolute_uri(variant.image.url)
                    if variant.image and getattr(variant.image, 'url', None)
                    else ''
                ),          
                'quantity': item.quantity,
            })

        return Response({
            'id': bundle.id,
            'name': bundle.name,
            'discount_type': bundle.discount_type,
            'discount_value': float(bundle.discount_value),
            'items': items_data,
        }, status=status.HTTP_200_OK)

class AddToCartView(APIView):
    def post(self, request):
        product_variant_id = request.data.get('product_variant_id')
        quantity = int(request.data.get('quantity', 1))
        session_key = request.data.get('session_key') # Passed from Next.js for guest users

        if not product_variant_id:
            return Response({"error": "product_variant_id is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            variant = ProductVariant.objects.get(id=product_variant_id, is_active=True)
        except ProductVariant.DoesNotExist:
            return Response({"error": "Product variant not found or inactive."}, status=status.HTTP_404_NOT_FOUND)

        
        product = Product.objects.get(id=variant.product_id)
        

        # Validate stock
        # if variant.stock_quantity < quantity:
        #     return Response({"error": "Insufficient stock available."}, status=status.HTTP_400_BAD_REQUEST)

        # Retrieve or create cart for Authenticated vs Guest user
        if request.user.is_authenticated:
            cart, _ = Cart.objects.get_or_create(user=request.user)
        elif session_key:
            cart, _ = Cart.objects.get_or_create(session_key=session_key, user=None)
        else:
            return Response({"error": "Authentication or session_key required."}, status=status.HTTP_400_BAD_REQUEST)

        # Prevent duplicates: get_or_create or increment quantity if item already exists
        cart_item, created = CartItem.objects.get_or_create(
            cart=cart,
            product_variant=variant,
            defaults={'quantity': quantity}
        )

        if not created:
            # Item already exists in cart, update quantity
            new_quantity = cart_item.quantity + quantity
            # if variant.stock_quantity < new_quantity:
            #     return Response({"error": "Cannot add more. Insufficient stock."}, status=status.HTTP_400_BAD_REQUEST)
            if product.stock_quantity < new_quantity:
                  return Response({"error": "Cannot add more. Insufficient stock."}, status=status.HTTP_400_BAD_REQUEST)
            cart_item.quantity = new_quantity
            cart_item.save()

        serializer = CartSerializer(cart)
        return Response(serializer.data, status=status.HTTP_200_OK)



def get_wishlist(self,request, create=True):
    """
    Return this visitor's Wishlist. Every row stores:
      - user        -> set when logged in, otherwise NULL
      - session_key -> the current session key
    Guest and user wishlists stay separate (no merging).
    """
    
    #session = request.session
    user = self.request.user if self.request.user.is_authenticated else None
    print("usernew",user)
    session_key = request.data.get('session_key')
    if not session_key:
        session_key = self.request.META.get('HTTP_X_GUEST_SESSION_KEY')
    print("usernew",user)
    #print("session",session.session_key)
    # if not session.session_key:
    #     print('hereinsession')
    #     if not create:
    #         return Wishlist.objects.filter(user=user).first() if user else None
    #     session.create()
    # key = session.session_key
    if not session_key:
        print('hereinsession')
        if not create:
            return Wishlist.objects.filter(user=user).first() if user else None
        #session.create()
    key = session_key
    if user:
        wl = Wishlist.objects.filter(user=user).first()
        if wl is None:
            return Wishlist.objects.create(user=user, session_key=key) if create else None
        if wl.session_key != key:  # session rotates on login/logout
            wl.session_key = key
            wl.save(update_fields=["session_key", "updated_at"])
        return wl

    wl = Wishlist.objects.filter(user__isnull=True, session_key=key).first()
    print("wishlist",wl)
    if wl is None and create:
        wl = Wishlist.objects.create(session_key=key)
    return wl


def serialize(request, wishlist):
    if wishlist is None:
        return {"id": None, "items": [], "count": 0, "updated_at": None}
    wishlist = (
        Wishlist.objects.filter(pk=wishlist.pk)
        .prefetch_related(
            Prefetch(
                "items",
                queryset=WishlistItem.objects.select_related("product", "product__category"),
            )
        )
        .get()
    )
    return WishlistSerializer(wishlist, context={"request": request}).data


# ---------- views ----------

class WishlistView(APIView):
    """GET /api/wishlist/  ->  current wishlist with items"""
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(serialize(request, get_wishlist(self,request, create=False)))


class WishlistItemCreateView(APIView):
    """POST /api/wishlist/items/  {"product_id": 1}  ->  adds (idempotent)"""
    permission_classes = [AllowAny]

    def post(self, request):
        wl = get_wishlist(self,request)
        ser = WishlistItemSerializer(data=request.data, context={"request": request})
        ser.is_valid(raise_exception=True)
        _, created = WishlistItem.objects.get_or_create(
            wishlist=wl, product=ser.validated_data["product"]
        )
        return Response(
            serialize(request, wl),
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class WishlistItemDeleteView(APIView):
    """DELETE /api/wishlist/items/<product_id>/"""
    permission_classes = [AllowAny]

    def delete(self, request, product_id):
        wl = get_wishlist(self,request, create=False)
        if wl:
            WishlistItem.objects.filter(wishlist=wl, product_id=product_id).delete()
        return Response(serialize(request, wl))


class WishlistToggleView(APIView):
    """POST /api/wishlist/toggle/  {"product_id": 1}  ->  {"added": bool, "count": n}"""
    permission_classes = [AllowAny]
    print('herebeforepost')
    def post(self, request):
        print('hereinpost')
        wl = get_wishlist(self,request)
        ser = WishlistItemSerializer(data=request.data, context={"request": request})
        print('serliazer:',ser)
        ser.is_valid(raise_exception=True)
        product = ser.validated_data["product"]
        print('product:',product)
        item, created = WishlistItem.objects.get_or_create(wishlist=wl, product=product)
        if not created:
            item.delete()
        return Response({"added": created, "count": wl.items.count()})


class WishlistIdsView(APIView):
    """GET /api/wishlist/ids/ -> {"product_ids": [..]}  (for heart buttons on listings)"""
    permission_classes = [AllowAny]

    def get(self, request):
        wl = get_wishlist(self,request, create=False)
        ids = list(wl.items.values_list("product_id", flat=True)) if wl else []
        return Response({"product_ids": ids})


class WishlistClearView(APIView):
    """DELETE /api/wishlist/clear/"""
    permission_classes = [AllowAny]

    def delete(self, request):
        wl = get_wishlist(self,request, create=False)
        if wl:
            wl.items.all().delete()
        return Response(serialize(request, wl))



class OrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.all()
    #queryset = Order.objects.all().select_related('shipping_address', 'billing_address')
    serializer_class = OrderSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [permissions.AllowAny]
    #permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None


    def _is_admin_panel(self):
        # print(self.request.path )
        # return 'admin/' in self.request.path
         return self.request.META.get('HTTP_X_CLIENT_TYPE') == 'admin'    

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        user = self.request.user
        ctx['is_admin_panel'] = bool(
            user and user.is_authenticated and user.is_staff and self._is_admin_panel()
        )
        return ctx
   
    def perform_create(self, serializer):
        user = self.request.user
        guest_session_key = self.request.META.get('HTTP_X_GUEST_SESSION_KEY')
        
        cart = None
        order_user = None

        # 1. Authenticated User (JWT token provided in Authorization header)
        if user and user.is_authenticated:
            order_user = user
            cart = Cart.objects.filter(user=user).first()
            if not cart and guest_session_key:
                cart = Cart.objects.filter(session_key=guest_session_key).first()

        # 2. Guest User (X-Guest-Session-Key header provided)
        elif guest_session_key:
            order_user = None
            cart = Cart.objects.filter(session_key=guest_session_key).first()

        if not cart:
            raise ValidationError({"detail": "No active cart found for this session or user."})

        # Fallback to account email if logged-in user didn't send one in payload
        email = serializer.validated_data.get('email') or (order_user.email if order_user else None)

        # serializer.save() merges all validated payload fields with user, cart, and email
        serializer.save(
            user=order_user,
            cart=cart,
            email=email
        )

    def get_queryset(self):
        user = self.request.user
        #print("user",user)
        guest_session_key = (
            self.request.META.get('HTTP_X_GUEST_SESSION_KEY') 
            or self.request.session.get('order_id')
        )
        print("isauth",user.is_authenticated)
        print("user:",user)
        if user and (user.is_staff or user.is_superuser) and self._is_admin_panel():
            
            return Order.objects.all().order_by('-placed_at')

        if user and user.is_authenticated:
            query = Q(user=user)
            # Also allow viewing an order tied to their active guest session
            #below code get authenticated user orders alongside guest users orders
            #then in get_object filter orders by order_number,previously order number alongside user some does not existed
            # but for guest user all order are returned so order number will match everytime 
            #comment below 2 lines if to restrict order access to specific user
            if guest_session_key:
                query |= Q(user__isnull=True, cart__session_key=guest_session_key)
            return Order.objects.filter(query).order_by('-placed_at')

        if guest_session_key:
            return Order.objects.filter(
                user__isnull=True,
                cart__session_key=guest_session_key
            ).order_by('-placed_at')

        return Order.objects.none()

    
    def get_object(self):
        """
        Safely looks up an order by either its primary key (id) 
        or its human-readable order number without causing type crashes.
        """
        

        queryset = self.filter_queryset(self.get_queryset())
        print(queryset)
        lookup_url_kwarg = self.lookup_url_kwarg or self.lookup_field
        lookup_value = self.kwargs[lookup_url_kwarg]

        # --- CASE A: Your Model's ID is an Integer ---
        # Only query the ID field if the incoming string is completely numeric
        if lookup_value.isdigit():
            filter_kwargs = Q(id=int(lookup_value)) | Q(order_number=lookup_value)
        else:
            # If it contains letters, it's strictly an order number lookup
            filter_kwargs = Q(order_number=lookup_value)

        # --- CASE B: Alternative (Uncomment below instead if your Model ID is a UUID) ---
        # try:
        #     # Test if lookup_value is a valid UUID format
        #     uuid.UUID(str(lookup_value))
        #     filter_kwargs = Q(id=lookup_value) | Q(order_number=lookup_value)
        # except ValueError:
        #     # Not a valid UUID format, so treat it strictly as an order number string
        #     filter_kwargs = Q(order_number=lookup_value)

        obj = get_object_or_404(queryset, filter_kwargs)
        self.check_object_permissions(self.request, obj)
        return obj
        

    # def get_queryset(self):
    #     user = self.request.user
    #     qs = Order.objects.select_related('shipping_address', 'billing_address')

    #     # Staff: see everything (drop the path check, or keep it if you need it)
    #     if self._is_admin_user() and self._is_admin_panel():
    #         return qs.order_by('-placed_at')

    #     if user and user.is_authenticated:
    #         return qs.filter(user=user).order_by('-placed_at')

    #     guest_key = (
    #         self.request.META.get('HTTP_X_GUEST_SESSION_KEY')
    #         or self.request.session.get('guest_session_key')
    #     )
    #     if guest_key:
    #         return qs.filter(user__isnull=True, cart__session_key=guest_key).order_by('-placed_at')

    #     return qs.none()

    # def get_permissions(self):
    #     """
    #     Instantiates and returns the list of permissions that this view requires.
    #     """
    #     # If the request is a read action (list or retrieve), make it public (AllowAny)
    #     if self.action in ['list', 'retrieve','create']:
    #         permission_classes = [AllowAny]
    #     else:
    #         # Otherwise, enforce your custom admin/staff check
    #         permission_classes = [IsAuthenticated, IsAdminUserCustom]
        
    #     return [permission() for permission in permission_classes]



    



class OrderItemViewSet(viewsets.ModelViewSet):
    queryset = OrderItem.objects.all()
    serializer_class = OrderItemSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None

class OrderDetailViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.all()
    serializer_class = OrderDetailSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [permissions.AllowAny]
    #permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None

    def _is_admin_panel(self):
        # return 'admin/' in self.request.path
        return self.request.META.get('HTTP_X_CLIENT_TYPE') == 'admin'
    def get_queryset(self):
        user = self.request.user
        #print("user",user)
        guest_session_key = (
            self.request.META.get('HTTP_X_GUEST_SESSION_KEY') 
            or self.request.session.get('order_id')
        )
        #print("isauth",user.is_authenticated)
        if user and (user.is_staff or user.is_superuser) and self._is_admin_panel():
            return Order.objects.all().order_by('-placed_at')

        if user and user.is_authenticated:
            query = Q(user=user)
            # Also allow viewing an order tied to their active guest session
            #below code get authenticated user orders alongside guest users orders
            #then in get_object filter orders by order_number,previously order number alongside user some does not existed
            # but for guest user all order are returned so order number will match everytime 
            #comment below 2 lines if to restrict order access to specific user
            if guest_session_key:
                query |= Q(user__isnull=True, cart__session_key=guest_session_key)
            return Order.objects.filter(query).order_by('-placed_at')

        if guest_session_key:
            return Order.objects.filter(
                user__isnull=True,
                cart__session_key=guest_session_key
            ).order_by('-placed_at')

        return Order.objects.none()

class PaymentViewSet(viewsets.ModelViewSet):
    queryset = Payment.objects.all()
    serializer_class = PaymentSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None

class ShippingMethodViewSet(viewsets.ModelViewSet):
    queryset = ShippingMethod.objects.all()
    serializer_class = ShippingMethodSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None

class ShipmentViewSet(viewsets.ModelViewSet):
    queryset = Shipment.objects.all()
    serializer_class = ShipmentSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None

class TestimonialViewSet(viewsets.ModelViewSet):
    queryset = Testimonial.objects.all()
    serializer_class = TestimonialSerializer
    authentication_classes = [JWTAuthentication]

    #permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None  # Disables DRF pagination for this viewset
    def get_permissions(self):
        """
        Instantiates and returns the list of permissions that this view requires.
        """
        # If the request is a read action (list or retrieve), make it public (AllowAny)
        if self.action in ['list', 'retrieve']:
            permission_classes = [AllowAny]
        else:
            # Otherwise, enforce your custom admin/staff check
            permission_classes = [IsAuthenticated, IsAdminUserCustom]
        
        return [permission() for permission in permission_classes]

class SocialViewSet(viewsets.ModelViewSet):
    queryset = Social.objects.all()
    serializer_class = SocialSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None

class NotificationViewSet(viewsets.ModelViewSet):
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    authentication_classes = [JWTAuthentication]
    #permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None
    def get_permissions(self):
        """
        Instantiates and returns the list of permissions that this view requires.
        """
        # If the request is a read action (list or retrieve), make it public (AllowAny)
        if self.action in ['list', 'retrieve','create','partial_update','update']:
            permission_classes = [AllowAny]
        else:
            # Otherwise, enforce your custom admin/staff check
            permission_classes = [IsAuthenticated, IsAdminUserCustom]
        
        return [permission() for permission in permission_classes]


def build_contact_email(contact: Contact) -> tuple[str, str]:
    submitted_at = timezone.localtime(contact.created_at).strftime("%Y-%m-%d %H:%M:%S %Z")
    subject = f"[New Contact #{contact.pk}] {contact.subject} — {contact.name}"
    body = (
        "A new contact message has been submitted.\n"
        "----------------------------------------\n"
        f"ID:        #{contact.pk}\n"
        f"Name:      {contact.name}\n"
        f"Email:     {contact.email}\n"
        f"Status:    {contact.get_status_display()}\n"
        f"Submitted: {submitted_at}\n"
        f"Subject:   {contact.subject}\n"
        "----------------------------------------\n\n"
        "Message:\n"
        f"{contact.message}\n"
    )
    return subject, body


class ContactViewSet(viewsets.ModelViewSet):
    queryset = Contact.objects.all()
    serializer_class = ContactCreateSerializer
    authentication_classes = [JWTAuthentication]
    pagination_class = None


    def get_permissions(self):
        # Allow anyone to submit the contact form (POST)
        if self.action == "create":
            permission_classes = [AllowAny]
        # Restrict viewing contacts (GET) to admin users only
        else:
            # Otherwise, enforce your custom admin/staff check
            permission_classes = [IsAuthenticated, IsAdminUserCustom]
        
        return [permission() for permission in permission_classes]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        contact = serializer.save()

        subject, body = build_contact_email(contact)
        try:
            send_mail(
                subject=subject,
                message=body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[settings.SUPPORT_EMAIL],
                fail_silently=False,
            )
            email_sent = True
            email_error = None
        except Exception as e:
            email_sent = False
            email_error = str(e)

        data = serializer.data
        data["email_sent"] = email_sent
        data["email_error"] = email_error
        return Response(data, status=status.HTTP_201_CREATED)




class PageVisitViewSet(viewsets.ModelViewSet):
    queryset = PageVisit.objects.all()
    serializer_class = PageVisitSerializer
    # authentication_classes = [JWTAuthentication]
    # permission_classes = [IsAuthenticated, IsAdminUserCustom]
    # pagination_class = None
    def perform_create(self, serializer):
        # 1. Get the User-Agent string from request headers
        user_agent = self.request.META.get('HTTP_USER_AGENT', '').lower()
        
        # 2. Match the string against common mobile and tablet patterns
        if re.search(r'(tablet|ipad|playbook|silk)|(android(?!.*mobile))', user_agent):
            detected_device = 'Tablet'
        elif re.search(r'(mobile|iphone|ipod|blackberry|android|kindle|opera mini|opera mobi)', user_agent):
            detected_device = 'Mobile'
        else:
            detected_device = 'Desktop' if user_agent else 'Unknown'

        # 3. Extract client IP address
        x_forwarded_for = self.request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0].strip()
        else:
            ip = self.request.META.get('REMOTE_ADDR')

        # 4. Associate authenticated user if available
        user = self.request.user if self.request.user.is_authenticated else None

        # 5. Save the data to the database
        serializer.save(
            device_type=detected_device,
            ip_address=ip,
            user=user
        )


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    """Authenticate user or admin, supporting both email/username and hashed/plain passwords."""
    data = request.data or {}
    identifier = str(data.get('username') or data.get('email') or '').strip()
    password = str(data.get('password') or '').strip()
    role = str(data.get('role') or '').lower()  # 'admin' or 'user'

    if not identifier or not password:
        return Response({'detail': 'Please provide both username/email and password.'}, status=status.HTTP_400_BAD_REQUEST)

    user = User.objects.filter(Q(username__iexact=identifier) | Q(email__iexact=identifier)).first()
    if not user:
        return Response({'detail': 'Invalid username/email or password.'}, status=status.HTTP_401_UNAUTHORIZED)

    # Check password (support Django PBKDF2 hash or legacy plain string)
    password_valid = user.check_password(password) or (user.password == password)
    if not password_valid:
        return Response({'detail': 'Invalid username/email or password.'}, status=status.HTTP_401_UNAUTHORIZED)

    if not user.is_active:
        return Response({'detail': 'This account is currently disabled. Please contact support.'}, status=status.HTTP_403_FORBIDDEN)

    is_admin = bool(user.is_staff or user.is_superuser)

    # If the user specifically attempted to log into the Admin portal:
    if role == 'admin' and not is_admin:
        return Response({'detail': 'Access denied: This account does not possess administrator credentials.'}, status=status.HTTP_403_FORBIDDEN)

       # 1. Generate JWT tokens for the authenticated user
    refresh = RefreshToken.for_user(user)
    
    # Optional: Embed custom user attributes directly into the access token payload
    refresh['is_staff'] = user.is_staff
    refresh['is_superuser'] = user.is_superuser


    return Response({
        'success': True,
        'message': 'Login successful',
        'tokens': {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        },
        'user': {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'phone_number': user.phone_number,
            'is_staff': user.is_staff,
            'is_superuser': user.is_superuser,
            'is_seller': user.is_seller,
            'is_verified': user.is_verified,
        },
        'isAdmin': is_admin,
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([AllowAny])
def signup_view(request):
    """Register a new customer user (admin accounts are managed securely)."""
    data = request.data or {}
    username = str(data.get('username') or '').strip()
    email = str(data.get('email') or '').strip().lower()
    password = str(data.get('password') or '').strip()
    first_name = str(data.get('first_name') or '').strip()
    last_name = str(data.get('last_name') or '').strip()
    phone_number = str(data.get('phone_number') or '').strip()

    if not username:
        return Response({'detail': 'Username is required.'}, status=status.HTTP_400_BAD_REQUEST)
    if not email:
        return Response({'detail': 'Email is required.'}, status=status.HTTP_400_BAD_REQUEST)
    if not password or len(password) < 5:
        return Response({'detail': 'Password must be at least 5 characters.'}, status=status.HTTP_400_BAD_REQUEST)

    if User.objects.filter(username__iexact=username).exists():
        return Response({'detail': 'This username is already taken. Please choose another.'}, status=status.HTTP_400_BAD_REQUEST)

    if User.objects.filter(email__iexact=email).exists():
        return Response({'detail': 'An account with this email address already exists.'}, status=status.HTTP_400_BAD_REQUEST)
     
    with transaction.atomic():
        user = User(
            username=username,
            email=email,
            first_name=first_name,
            last_name=last_name,
            phone_number=phone_number,
            is_staff=False,
            is_superuser=False,
            is_active=True,
        )
        user.set_password(password)
        user.save()
        Profile.objects.update_or_create(
                user=user,
                defaults={'phone': phone_number}
            )
    # 2. Generate JWT tokens immediately upon registration
    refresh = RefreshToken.for_user(user)
    refresh['is_staff'] = user.is_staff
    refresh['is_superuser'] = user.is_superuser

    return Response({
        'success': True,
        'message': 'Account created successfully',
        'tokens': {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        },
        'user': {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'phone_number': user.phone_number,
            'is_staff': user.is_staff,
            'is_superuser': user.is_superuser,
            'is_seller': user.is_seller,
            'is_verified': user.is_verified,
        },
        'isAdmin': False,
    }, status=status.HTTP_201_CREATED)



@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAdminUserStrict])
def admin_check(request):
    return Response({'isAdmin': True, 'username': request.user.username})



# ---------- formatting helpers ----------
def _money(value):
    return f'{CURRENCY}{value:,.2f}'


def _fmt(value):
    if value in (None, '', [], {}):
        return None
    if isinstance(value, bool):
        return 'Yes' if value else 'No'
    if isinstance(value, (list, tuple)):
        return ', '.join(str(v) for v in value)
    return str(value)


def _fmt_dimensions(d):
    if isinstance(d, dict) and all(k in d for k in ('l', 'w', 'h')):
        return f"{d['l']} × {d['w']} × {d['h']} cm"
    return _fmt(d)


def _label(key):
    return str(key).replace('_', ' ').strip().capitalize()


def _row(label, values, best=None):
    return {
        'label': label,
        'values': values,
        'differs': len(set(values)) > 1,
        'best': best or [],
    }


def build_sections(products):
    prices = [p.price for p in products]
    lowest = min(prices)
    rated = [p.rating if p.rating_count else Decimal('0') for p in products]
    top = max(rated)

    overview = [
        _row('Price', [_money(p.price) for p in products],
             best=[i for i, v in enumerate(prices) if v == lowest]),
        _row('Brand', [p.brand.name if p.brand else None for p in products]),
        _row('Category', [p.category.name if p.category else None for p in products]),
        _row('Rating',
             [f'{p.rating} ({p.rating_count})' if p.rating_count else None for p in products],
             best=[i for i, v in enumerate(rated) if top > 0 and v == top]),
        _row('Availability',
             ['In stock' if p.stock_quantity > 0 else 'Out of stock' for p in products]),
        _row('SKU', [p.sku for p in products]),
    ]

    physical = [
        _row('Weight', [f'{p.weight_kg} kg' if p.weight_kg else None for p in products]),
        _row('Dimensions', [_fmt_dimensions(p.dimensions) for p in products]),
    ]
    physical = [r for r in physical if any(r['values'])]

    keys = []
    for p in products:
        if isinstance(p.attributes, dict):
            for k in p.attributes:
                if k not in keys:
                    keys.append(k)
    specs = [
        _row(_label(k), [
            _fmt(p.attributes.get(k)) if isinstance(p.attributes, dict) else None
            for p in products
        ])
        for k in keys
    ]

    sections = [
        {'title': 'Overview', 'rows': overview},
        {'title': 'Physical', 'rows': physical},
        {'title': 'Specifications', 'rows': specs},
    ]
    return [s for s in sections if s['rows']]


def _parse_ids(raw):
    ids = []
    for part in (raw or '').split(','):
        part = part.strip()
        if not part:
            continue
        if not part.isdigit():
            raise ValueError('ids must be a comma-separated list of numbers.')
        if int(part) not in ids:
            ids.append(int(part))
    return ids


# ---------- API ----------
class CompareAPIView(APIView):
    """GET /api/compare/?ids=12,15,18  ->  products + comparison matrix."""
    authentication_classes = []
    permission_classes = []

    def get(self, request):
        try:
            ids = _parse_ids(request.query_params.get('ids'))
        except ValueError as e:
            return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)

        if len(ids) > MAX_ITEMS:
            return Response({'detail': f'You can compare up to {MAX_ITEMS} products.'},
                            status=status.HTTP_400_BAD_REQUEST)

        found = (Product.objects
                 .filter(pk__in=ids, is_active=True, status='active')
                 .select_related('brand', 'category')
                 .in_bulk())
        products = [found[i] for i in ids if i in found]  # keep requested order

        columns = [{
            'id': p.pk,
            'name': p.name,
            'slug': p.slug,
            'image': request.build_absolute_uri(p.image.url) if p.image else None,
            'price_display': _money(p.price),
            'compare_at_display': (
                _money(p.compare_at_price)
                if p.compare_at_price and p.compare_at_price > p.price else None
            ),
        } for p in products]

        return Response({
            'products': columns,
            'sections': build_sections(products) if len(products) >= MIN_ITEMS else [],
            'min_items': MIN_ITEMS,
            'max_items': MAX_ITEMS,
        })



@api_view(['GET'])
def recently_viewed_products(request):
    ids_param = request.query_params.get('ids', '')
    if not ids_param:
        return Response([])

    # Parse and sanitize integer IDs
    try:
        product_ids = [int(pid) for pid in ids_param.split(',') if pid.strip().isdigit()]
    except ValueError:
        return Response([], status=400)

    if not product_ids:
        return Response([])

    # Preserve the exact order from localStorage
    preserved_order = Case(*[When(pk=pk, then=pos) for pos, pk in enumerate(product_ids)])
    
    products = (
        Product.objects.filter(id__in=product_ids, is_active=True)
        .order_by(preserved_order)
    )

    serializer = ProductCardSerializer(products, many=True, context={'request': request})
    return Response(serializer.data)


@api_view(["POST"])
def preview_coupon(request):
    """Read-only endpoint for real-time cart preview."""
    code = request.data.get("code", "")
    try:
        subtotal = Decimal(str(request.data.get("subtotal", "0")))
    except Exception:
        return Response({"error": "Invalid subtotal."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        coupon, discount = validate_coupon(code=code, subtotal=subtotal, lock_row=False)
    except ValidationError as e:
        return Response({"error": e.message}, status=status.HTTP_400_BAD_REQUEST)

    return Response({
        "code": coupon.code,
        "discount_type": coupon.discount_type,
        "discount_amount": str(discount),
        "new_total": str(subtotal - discount),
    })


@api_view(["POST"])
def subscribe_back_in_stock(request, product_id):
    email = request.data.get("email")
    if not email:
        return Response({"error": "Email is required."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        product = Product.objects.get(id=product_id)
    except Product.DoesNotExist:
        return Response({"error": "Product not found."}, status=status.HTTP_404_NOT_FOUND)

    if product.stock_quantity > 0:
        return Response({"error": "Product is currently in stock."}, status=status.HTTP_400_BAD_REQUEST)

    BackInStockSubscription.objects.get_or_create(
        product=product, email=email, notified=False
    )
    return Response({"message": "Subscribed successfully."}, status=status.HTTP_201_CREATED)



class OrderCancelView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [AllowAny]

    def post(self, request, pk: int):
        reason = request.data.get("reason", "")
        guest_session_key = (
            request.META.get("HTTP_X_GUEST_SESSION_KEY")
            or request.data.get("session_key")
            or request.session.get("order_id")
        )
        user = request.user if request.user and request.user.is_authenticated else None

        try:
            order = cancel_order(
                order_id=pk,
                user=user,
                guest_session_key=guest_session_key,
                reason=reason,
            )
        except DjangoValidationError as exc:
            raise DRFValidationError({"detail": exc.messages})

        return Response(
            OrderSerializer(order, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )

class ReturnRequestViewSet(viewsets.ModelViewSet):
    queryset = ReturnRequest.objects.all()
    serializer_class = ReturnRequestSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, IsAdminUserCustom]
    pagination_class = None


class OrderReturnRequestView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [AllowAny]

    def post(self, request, pk: int):
        serializer = ReturnRequestCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        guest_session_key = (
            request.META.get("HTTP_X_GUEST_SESSION_KEY")
            or request.data.get("session_key")
            or request.session.get("order_id")
        )
        user = request.user if request.user and request.user.is_authenticated else None

        try:
            return_req = create_return_request(
                order_id=pk,
                user=user,
                guest_session_key=guest_session_key,
                reason=serializer.validated_data["reason"],
                details=serializer.validated_data.get("details", ""),
            )
        except DjangoValidationError as exc:
            raise DRFValidationError({"detail": exc.messages})

        return Response(
            ReturnRequestSerializer(return_req, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )