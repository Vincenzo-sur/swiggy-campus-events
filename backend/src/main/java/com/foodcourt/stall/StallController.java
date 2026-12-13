package com.foodcourt.stall;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stalls")
public class StallController {

    private final StallService stallService;

    public StallController(StallService stallService) {
        this.stallService = stallService;
    }

    @GetMapping
    public List<StallDto> listStalls() {
        return stallService.getAllStalls();
    }

    @GetMapping("/{stallId}")
    public StallDto getStall(@PathVariable Long stallId) {
        return stallService.getStall(stallId);
    }
}
