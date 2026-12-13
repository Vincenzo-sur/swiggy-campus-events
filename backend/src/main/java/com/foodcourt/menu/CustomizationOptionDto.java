package com.foodcourt.menu;

import java.math.BigDecimal;
import java.util.List;

public record CustomizationOptionDto(
        String label,
        BigDecimal priceDelta
) {
}
