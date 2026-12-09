import logging
from django.conf import settings
from django.core.mail import send_mail
from django.db import close_old_connections
from .models import BackInStockSubscription, Product

logger = logging.getLogger(__name__)


def send_back_in_stock_emails(product_id):
    # Ensure a fresh DB connection inside the background thread
    close_old_connections()
    try:
        product = Product.objects.get(id=product_id)
    except Product.DoesNotExist:
        return

    subscriptions = BackInStockSubscription.objects.filter(
        product=product, notified=False
    )

    for sub in subscriptions:
        try:
            send_mail(
                subject=f"{product.name} is back in stock!",
                message=(
                    f"Good news! {product.name} is available again. "
                    "Order now before it sells out."
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[sub.email],
                fail_silently=False,
            )
            sub.notified = True
            sub.save(update_fields=["notified"])
        except Exception as exc:
            logger.exception(
                "Failed to send back-in-stock email to %s for product %s: %s",
                sub.email,
                product_id,
                exc,
            )
    close_old_connections()