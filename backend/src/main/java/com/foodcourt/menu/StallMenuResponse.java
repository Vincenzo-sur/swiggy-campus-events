package com.foodcourt.menu;

import com.foodcourt.stall.StallDto;
import java.util.List;

public record StallMenuResponse(
        StallDto stall,
        List<MenuItemDto> items
) {
}
