package com.foodcourt.menu;

import jakarta.validation.constraints.NotNull;

public record UpdateItemAvailabilityRequest(
        @NotNull(message = "Availability flag is required")
        Boolean available
) {
}
