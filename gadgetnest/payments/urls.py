from django.urls import path
from . import views

urlpatterns = [
    path("initiate/", views.initiate_payment, name="initiate_payment"),
    path("mpesa/callback/", views.mpesa_callback, name="mpesa_callback"),
]
