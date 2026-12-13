package com.foodcourt.menu;

import java.math.BigDecimal;
import java.util.List;

public record MenuItemDto(
        Long id,
        Long stallId,
        String name,
        String description,
        String category,
        BigDecimal price,
        boolean available,
        boolean veg,
        int prepMinutes,
        List<CustomizationGroupDto> customizationGroups
) {
}
