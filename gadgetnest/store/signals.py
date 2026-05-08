from django.db.models.signals import post_save
from django.dispatch import receiver
from django.contrib.auth.models import User
from .models import Customer


@receiver(post_save, sender=User)
def create_store_customer(sender, instance, created, **kwargs):
    """Automatically create Customer record for every new User with role='customer'."""
    if created:
        Customer.objects.create(
            user=instance,
            role='customer'
        )


@receiver(post_save, sender=User)
def save_store_customer(sender, instance, **kwargs):
    """Update Customer if already exists."""
    try:
        customer = instance.customer
        customer.save()
    except Customer.DoesNotExist:
        pass

