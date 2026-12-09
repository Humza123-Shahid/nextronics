import threading
from django.db import transaction
from django.db.models.signals import pre_save
from django.dispatch import receiver
from .models import Product
from .tasks import send_back_in_stock_emails


def _dispatch_back_in_stock_emails(product_id: int) -> None:
    # Run in a daemon thread so HTTP/admin requests do not block on SMTP
    threading.Thread(
        target=send_back_in_stock_emails,
        args=(product_id,),
        daemon=True,
    ).start()


@receiver(pre_save, sender=Product)
def check_stock_replenishment(sender, instance, **kwargs):
    if not instance.pk:
        return  # New product being created

    try:
        previous = Product.objects.get(pk=instance.pk)
    except Product.DoesNotExist:
        return

    if previous.stock_quantity == 0 and instance.stock_quantity > 0:
        product_id = instance.pk
        transaction.on_commit(lambda: _dispatch_back_in_stock_emails(product_id))
