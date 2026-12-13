package com.foodcourt.order;

import java.math.BigDecimal;

public record OrderItemResponse(
        Long id,
        Long menuItemId,
        String name,
        BigDecimal unitPrice,
        int quantity,
        String customizationsSummary,
        String dietaryNotes,
        BigDecimal lineTotal
) {
}
