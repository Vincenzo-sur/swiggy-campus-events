package com.foodcourt.organiser;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/organiser")
public class OrganiserController {

    private final OrganiserService organiserService;

    public OrganiserController(OrganiserService organiserService) {
        this.organiserService = organiserService;
    }

    @GetMapping("/overview")
    public OrganiserOverviewResponse getOverview() {
        return organiserService.getOverview();
    }
}
