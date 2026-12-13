package com.foodcourt.stall;

import com.foodcourt.menu.MenuItemDto;
import com.foodcourt.menu.MenuService;
import com.foodcourt.menu.UpdateItemAvailabilityRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/vendor")
public class VendorStallController {

    private final StallService stallService;
    private final MenuService menuService;

    public VendorStallController(StallService stallService, MenuService menuService) {
        this.stallService = stallService;
        this.menuService = menuService;
    }

    @PatchMapping("/stalls/{stallId}/status")
    public StallDto updateStallStatus(
            @PathVariable Long stallId,
            @Valid @RequestBody UpdateStallStatusRequest request
    ) {
        return stallService.updateStallStatus(stallId, request.status());
    }

    @PatchMapping("/stalls/{stallId}/capacity")
    public StallDto updateStallCapacity(
            @PathVariable Long stallId,
            @Valid @RequestBody UpdateStallCapacityRequest request
    ) {
        return stallService.updateStallCapacity(stallId, request.maxCapacity());
    }

    @PatchMapping("/menu-items/{itemId}/availability")
    public MenuItemDto updateItemAvailability(
            @PathVariable Long itemId,
            @Valid @RequestBody UpdateItemAvailabilityRequest request
    ) {
        return menuService.updateAvailability(itemId, request.available());
    }
}
