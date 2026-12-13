package com.foodcourt.order;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;

public record OrderItemRequest(
        @NotNull(message = "Menu item ID is required")
        Long menuItemId,

        @Min(value = 1, message = "Quantity must be at least 1")
        @Max(value = 20, message = "Maximum 20 units per line item")
        int quantity,

        Map<String, List<String>> customizations,

        @Size(max = 200, message = "Dietary notes cannot exceed 200 characters")
        String dietaryNotes
) {
}
