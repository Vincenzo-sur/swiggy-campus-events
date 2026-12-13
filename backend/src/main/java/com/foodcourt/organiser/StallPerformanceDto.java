package com.foodcourt.organiser;

import com.foodcourt.stall.StallStatus;
import java.math.BigDecimal;

public record StallPerformanceDto(
        Long stallId,
        String name,
        String emoji,
        String category,
        StallStatus status,
        int activeQueueCount,
        int maxCapacity,
        int capacityPct,
        int estimatedWaitMinutes,
        long totalOrders,
        long completedOrders,
        long cancelledOrders,
        BigDecimal gmv,
        boolean bottleneck
) {
}
