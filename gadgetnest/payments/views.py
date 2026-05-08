import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
from .mpesa import stk_push
from .models import MpesaPayment


@require_POST
def initiate_payment(request):
    """Initiate STK Push from checkout page."""
    data = json.loads(request.body)
    phone = data.get("phone_number")  # e.g. "2547XXXXXXXX"
    amount = data.get("amount")
    order_id = data.get("order_id")

    # Normalize phone: strip leading 0 or +254
    phone = phone.strip()
    if phone.startswith("0"):
        phone = "254" + phone[1:]
    elif phone.startswith("+"):
        phone = phone[1:]

    result = stk_push(phone, amount, order_id)

    if result.get("ResponseCode") == "0":
        # Save pending payment
        MpesaPayment.objects.create(
            order_id=order_id,
            phone_number=phone,
            amount=amount,
            checkout_request_id=result.get("CheckoutRequestID"),
            merchant_request_id=result.get("MerchantRequestID"),
        )
        return JsonResponse({"success": True, "message": "STK Push sent. Check your phone."})
    
    return JsonResponse({"success": False, "message": result.get("errorMessage", "Failed to send STK Push.")}, status=400)


@csrf_exempt  # Safaricom posts to this — no CSRF token
def mpesa_callback(request):
    """Handle M-Pesa payment callback."""
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    data = json.loads(request.body)
    callback = data.get("Body", {}).get("stkCallback", {})

    checkout_request_id = callback.get("CheckoutRequestID")
    result_code = callback.get("ResultCode")
    result_desc = callback.get("ResultDesc")

    try:
        payment = MpesaPayment.objects.get(checkout_request_id=checkout_request_id)

        if result_code == 0:
            # Payment successful — extract metadata
            items = callback.get("CallbackMetadata", {}).get("Item", [])
            meta = {item["Name"]: item.get("Value") for item in items}

            payment.status = "completed"
            payment.mpesa_receipt_number = meta.get("MpesaReceiptNumber", "")
            payment.result_desc = result_desc

            # TODO: Mark your order as paid here
            # Order.objects.filter(id=payment.order_id).update(status='paid')

        else:
            payment.status = "failed"
            payment.result_desc = result_desc

        payment.save()

    except MpesaPayment.DoesNotExist:
        pass  # Log this in production

    return JsonResponse({"ResultCode": 0, "ResultDesc": "Accepted"})

