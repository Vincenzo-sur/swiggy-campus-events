package com.foodcourt.qrticket;

import com.foodcourt.order.OrderResponse;

public record PickupVerificationResponse(
        boolean valid,
        String code,
        String message,
        OrderResponse order
) {
}
