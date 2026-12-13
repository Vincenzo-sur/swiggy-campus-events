package com.foodcourt.stall;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record UpdateStallCapacityRequest(
        @Min(value = 1, message = "Capacity limit must be at least 1")
        @Max(value = 100, message = "Capacity limit cannot exceed 100")
        int maxCapacity
) {
}
