package com.foodcourt.order;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

public record PlaceOrderRequest(
        @NotNull(message = "Stall ID is required")
        Long stallId,

        @NotBlank(message = "Customer name is required")
        @Size(max = 100, message = "Customer name must be under 100 characters")
        String customerName,

        @NotBlank(message = "Phone number is required")
        @Pattern(regexp = "^[0-9+\\-\\s]{8,16}$", message = "Enter a valid phone number")
        String customerPhone,

        @Size(max = 300, message = "Notes cannot exceed 300 characters")
        String notes,

        PaymentMethod paymentMethod,

        @Size(max = 80)
        String idempotencyKey,

        @NotEmpty(message = "Order must contain at least one item")
        @Valid
        List<OrderItemRequest> items
) {
}
