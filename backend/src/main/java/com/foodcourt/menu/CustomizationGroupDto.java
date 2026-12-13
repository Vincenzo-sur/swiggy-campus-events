package com.foodcourt.menu;

import java.util.List;

public record CustomizationGroupDto(
        String name,
        boolean required,
        boolean multiSelect,
        List<CustomizationOptionDto> options
) {
}
