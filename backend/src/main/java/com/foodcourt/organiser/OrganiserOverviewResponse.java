package com.foodcourt.organiser;

import com.foodcourt.order.OrderResponse;
import java.math.BigDecimal;
import java.util.List;

public record OrganiserOverviewResponse(
        long totalOrders,
        long activeOrders,
        long readyOrders,
        long completedOrders,
        long cancelledOrders,
        double fulfilmentRatePct,
        BigDecimal totalGmv,
        double upiPrepaySharePct,
        double avgEstimatedWaitMinutes,
        List<StallPerformanceDto> stallMetrics,
        List<BottleneckAlertDto> bottlenecks,
        List<OrderResponse> recentOrders
) {
}
