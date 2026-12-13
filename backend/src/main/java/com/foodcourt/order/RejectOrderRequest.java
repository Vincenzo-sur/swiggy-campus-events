package com.foodcourt.order;

import jakarta.validation.constraints.Size;

public record RejectOrderRequest(
        @Size(max = 250, message = "Rejection reason cannot exceed 250 characters")
        String reason
) {
}
