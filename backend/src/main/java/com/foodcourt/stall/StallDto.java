package com.foodcourt.stall;

import java.math.BigDecimal;
import java.util.List;

public record StallDto(
        Long id,
        String name,
        String description,
        String category,
        StallStatus status,
        String location,
        String emoji,
        String accentColor,
        int avgPrepMinutes,
        int maxCapacity,
        int activeQueueCount,
        int estimatedWaitMinutes,
        BigDecimal startingPrice,
        List<String> highlightItems,
        boolean hasVegOptions
) {
}
