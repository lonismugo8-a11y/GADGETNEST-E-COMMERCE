from django.apps import AppConfig
from django.db.models.signals import post_save


class StoreConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'store'
    verbose_name = 'Gadgetnest Store'

    def ready(self):
        import store.signals  # Import signals
