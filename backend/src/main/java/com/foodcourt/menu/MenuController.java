package com.foodcourt.menu;

import com.foodcourt.stall.StallDto;
import com.foodcourt.stall.StallService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stalls/{stallId}/menu")
public class MenuController {

    private final StallService stallService;
    private final MenuService menuService;

    public MenuController(StallService stallService, MenuService menuService) {
        this.stallService = stallService;
        this.menuService = menuService;
    }

    @GetMapping
    public StallMenuResponse getStallMenu(@PathVariable Long stallId) {
        StallDto stall = stallService.getStall(stallId);
        List<MenuItemDto> items = menuService.getMenuForStall(stallId);
        return new StallMenuResponse(stall, items);
    }
}
