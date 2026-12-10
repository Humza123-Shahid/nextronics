# services.py

from decimal import Decimal
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import F
from django.utils import timezone
from .models import Bundle,Coupon,Order, ReturnRequest

def get_variant_price(variant):
    """Resolves variant price using your price_override fallback logic."""
    return variant.price_override if variant.price_override is not None else variant.product.price

def get_cart_summary(cart):
    cart_items = list(cart.items.select_related('product_variant__product').all())
    cart_map = {item.product_variant_id: item.quantity for item in cart_items}

    subtotal = sum(
        get_variant_price(item.product_variant) * item.quantity
        for item in cart_items
    )
    total_discount = Decimal('0.00')
    applied_bundles = []

    active_bundles = Bundle.objects.filter(
        is_active=True,
        primary_variant_id__in=cart_map.keys()
    ).select_related('primary_variant__product').prefetch_related('items__product_variant__product')

    for bundle in active_bundles:
        required_variants = {bundle.primary_variant_id: 1}
        for b_item in bundle.items.all():
            required_variants[b_item.product_variant_id] = (
                required_variants.get(b_item.product_variant_id, 0) + b_item.quantity
            )

        # Calculate how many full bundle sets exist in the cart
        bundle_sets = min(
            cart_map.get(vid, 0) // req_qty
            for vid, req_qty in required_variants.items()
        )

        if bundle_sets > 0:
            single_bundle_total = get_variant_price(bundle.primary_variant) + sum(
                get_variant_price(b_item.product_variant) * b_item.quantity
                for b_item in bundle.items.all()
            )

            if bundle.discount_type == 'PERCENTAGE':
                single_discount = single_bundle_total * (bundle.discount_value / Decimal('100'))
            else:
                single_discount = min(bundle.discount_value, single_bundle_total)

            bundle_discount = single_discount * bundle_sets
            total_discount += bundle_discount

            applied_bundles.append({
                'bundle_id': bundle.id,
                'name': bundle.name,
                'sets_applied': bundle_sets,
                'saved': float(round(bundle_discount, 2)),
            })

    final_total = subtotal - total_discount

    return {
        'subtotal': float(round(subtotal, 2)),
        'discount': float(round(total_discount, 2)),
        'final_total': float(round(final_total, 2)),
        'applied_bundles': applied_bundles,
    }

def calculate_per_variant_discounts(cart_items):
    """
    Distributes each applied bundle's discount proportionally across its member variants
    so OrderItem.subtotal sums cleanly to (Order.subtotal - Order.discount_total).
    """
    cart_map = {item.product_variant_id: item.quantity for item in cart_items}
    variant_discounts = {item.product_variant_id: Decimal('0.00') for item in cart_items}

    active_bundles = Bundle.objects.filter(
        is_active=True,
        primary_variant_id__in=cart_map.keys()
    ).select_related('primary_variant__product').prefetch_related('items__product_variant__product')

    for bundle in active_bundles:
        required_variants = {bundle.primary_variant_id: 1}
        for b_item in bundle.items.all():
            required_variants[b_item.product_variant_id] = (
                required_variants.get(b_item.product_variant_id, 0) + b_item.quantity
            )

        bundle_sets = min(
            cart_map.get(vid, 0) // req_qty
            for vid, req_qty in required_variants.items()
        )

        if bundle_sets > 0:
            bundle_variant_totals = {
                bundle.primary_variant_id: get_variant_price(bundle.primary_variant) * bundle_sets
            }
            for b_item in bundle.items.all():
                vid = b_item.product_variant_id
                bundle_variant_totals[vid] = bundle_variant_totals.get(vid, Decimal('0.00')) + (
                    get_variant_price(b_item.product_variant) * b_item.quantity * bundle_sets
                )

            bundle_total_value = sum(bundle_variant_totals.values())
            if bundle.discount_type == 'PERCENTAGE':
                total_bundle_discount = bundle_total_value * (bundle.discount_value / Decimal('100'))
            else:
                total_bundle_discount = min(bundle.discount_value * bundle_sets, bundle_total_value)

            for vid, val in bundle_variant_totals.items():
                share = (val / bundle_total_value) * total_bundle_discount
                variant_discounts[vid] += round(share, 2)

    return variant_discounts


def validate_coupon(code: str, subtotal: Decimal, lock_row: bool = False) -> tuple[Coupon, Decimal]:
    now = timezone.now()
    qs = Coupon.objects.all()
    if lock_row:
        qs = qs.select_for_update()

    try:
        coupon = qs.get(code__iexact=code.strip())
    except Coupon.DoesNotExist:
        raise ValidationError("Invalid promo code.")

    if not coupon.is_active:
        raise ValidationError("This promo code is no longer active.")
    if coupon.valid_from > now:
        raise ValidationError("This promo code is not active yet.")
    if coupon.expiry_date < now:
        raise ValidationError("This promo code has expired.")
    if coupon.usage_limit is not None and coupon.used_count >= coupon.usage_limit:
        raise ValidationError("This promo code has reached its usage limit.")
    if subtotal < coupon.min_order_amount:
        raise ValidationError(
            f"Minimum order amount of {coupon.min_order_amount} is required."
        )

    discount_amount = coupon.calculate_discount(subtotal)
    return coupon, discount_amount


def cancel_order(
    *,
    order_id: int,
    user=None,
    guest_session_key: str | None = None,
    reason: str = "",
) -> Order:
    with transaction.atomic():
        base_qs = Order.objects.select_for_update().prefetch_related("items__product").filter(id=order_id)

        if user is not None and getattr(user, "is_authenticated", False):
            order = base_qs.filter(user=user).first()
        elif guest_session_key:
            order = base_qs.filter(user__isnull=True, cart__session_key=guest_session_key).first()
        else:
            raise ValidationError("Authentication or guest session key is required.")

        if not order:
            raise ValidationError("Order not found.")

        # Match the exact value stored in Order.status (e.g. "pending" or "PENDING")
        if str(order.status).lower() != "pending":
            raise ValidationError(
                f"Orders can only be cancelled while pending (current status: {order.status})."
            )

        # Restore inventory atomically
        for item in order.items.all():
            type(item.product).objects.filter(id=item.product_id).update(
                stock_quantity=F("stock_quantity") + item.quantity
            )

        order.status = "cancelled"
        order.cancelled_at = timezone.now()
        order.cancellation_reason = reason
        order.save(update_fields=["status", "cancelled_at", "cancellation_reason", "updated_at"])

        return order


def create_return_request(
    *,
    order_id: int,
    user=None,
    guest_session_key: str | None = None,
    reason: str,
    details: str = "",
) -> ReturnRequest:
    with transaction.atomic():
        base_qs = Order.objects.select_for_update().filter(id=order_id)

        if user is not None and getattr(user, "is_authenticated", False):
            order = base_qs.filter(user=user).first()
        elif guest_session_key:
            order = base_qs.filter(user__isnull=True, cart__session_key=guest_session_key).first()
        else:
            raise ValidationError("Authentication or guest session key is required.")

        if not order:
            raise ValidationError("Order not found.")

        if str(order.status).lower() != "delivered":
            raise ValidationError(
                f"Return requests are only allowed for delivered orders (current status: {order.status})."
            )

        if hasattr(order, "return_request"):
            raise ValidationError("A return request already exists for this order.")

        refund_amount = getattr(order, "grand_total", None)
        if refund_amount is None:
            refund_amount = getattr(order, "total_amount", Decimal("0.00"))

        return_req = ReturnRequest.objects.create(
            order=order,
            reason=reason,
            details=details,
            refund_amount=refund_amount,
        )
        return return_req