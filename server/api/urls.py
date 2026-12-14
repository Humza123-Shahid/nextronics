# from server.api.views import ReturnRequestViewSet
from django.urls import path, include
from . import views
from rest_framework.routers import DefaultRouter
from .views import (
    UserViewSet,ProfileView,PasswordChangeView, AddressViewSet,ReturnRequestViewSet,OrderCancelView,OrderReturnRequestView, CategoryViewSet, BrandViewSet, ProductViewSet,
    ProductVariantViewSet,BundleViewSet,BundleItemViewSet, AttributeValueViewSet, InventoryViewSet, WarehouseViewSet,
    CartViewSet, CartItemViewSet, OrderViewSet, OrderItemViewSet, PaymentViewSet,
    ShippingMethodViewSet, ShipmentViewSet, NotificationViewSet,ContactViewSet, TestimonialViewSet,OrderDetailViewSet,
    SocialViewSet, PageVisitViewSet,ProductBundleView,CouponViewSet, login_view, signup_view,admin_check,preview_coupon,subscribe_back_in_stock,SpecialHighlightsView,AddToCartView,CompareAPIView,recently_viewed_products
)

router = DefaultRouter()
router.register(r'users', UserViewSet)
router.register(r'addresses', AddressViewSet)
router.register(r'categories', CategoryViewSet)
router.register(r'brands', BrandViewSet)
router.register(r'products', ProductViewSet)
router.register(r'product-variants', ProductVariantViewSet)
router.register(r'bundles', BundleViewSet)
router.register(r'bundle-items', BundleItemViewSet)
router.register(r'attribute-values', AttributeValueViewSet)
router.register(r'inventories', InventoryViewSet)
router.register(r'warehouses', WarehouseViewSet)
router.register(r'carts', CartViewSet)
router.register(r'cart-items', CartItemViewSet)
router.register(r'orders', OrderViewSet, basename='order')
router.register(r'order-items', OrderItemViewSet)
router.register(r'return-requests', ReturnRequestViewSet)
router.register(r'coupons', CouponViewSet)
router.register(r'order-details', OrderDetailViewSet, basename='order-detail')
router.register(r'payments', PaymentViewSet)
router.register(r'shipping-methods', ShippingMethodViewSet)
router.register(r'shipments', ShipmentViewSet)
router.register(r'testimonials', TestimonialViewSet)
router.register(r'socials', SocialViewSet)
router.register(r'notifications', NotificationViewSet)
router.register(r'page-visits', PageVisitViewSet)
router.register(r'contacts', ContactViewSet)

urlpatterns = [
    path("wishlist/", views.WishlistView.as_view()),
    path("wishlist/ids/", views.WishlistIdsView.as_view()),
    path("wishlist/toggle/", views.WishlistToggleView.as_view()),
    path("wishlist/clear/", views.WishlistClearView.as_view()),
    path("wishlist/items/", views.WishlistItemCreateView.as_view()),
    path("wishlist/items/<int:product_id>/", views.WishlistItemDeleteView.as_view()),
    path('auth/login/', login_view, name='auth-login'),
    path('auth/signup/', signup_view, name='auth-signup'),
    path('cart/add/', AddToCartView.as_view(), name='add-to-cart'),
    path('compare/', CompareAPIView.as_view(), name='compare-api'),
    path('admin/check/', admin_check),
    path('coupons/preview/', preview_coupon),
    path('products/special-highlights/', SpecialHighlightsView.as_view()),
    path('products/recently-viewed/', recently_viewed_products, name='recently-viewed'),
    path('products/<int:product_id>/bundles/', ProductBundleView.as_view(), name='product-bundles'),
    path('products/<int:product_id>/notify/', subscribe_back_in_stock, name='product-notify'),
    path('orders/<int:pk>/cancel/', views.OrderCancelView.as_view()),
    path('orders/<int:pk>/return-request/', views.OrderReturnRequestView.as_view()),
    path("profile/", ProfileView.as_view()),
    path("auth/password/change/", PasswordChangeView.as_view()),
    path('', include(router.urls)),
]
