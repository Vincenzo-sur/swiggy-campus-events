package com.foodcourt.stall;

import jakarta.validation.constraints.NotNull;

public record UpdateStallStatusRequest(
        @NotNull(message = "Stall status is required")
        StallStatus status
) {
}
