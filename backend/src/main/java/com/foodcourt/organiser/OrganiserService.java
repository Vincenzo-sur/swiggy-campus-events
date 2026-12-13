package com.foodcourt.organiser;

import com.foodcourt.order.Order;
import com.foodcourt.order.OrderMapper;
import com.foodcourt.order.OrderRepository;
import com.foodcourt.order.OrderResponse;
import com.foodcourt.order.OrderStatus;
import com.foodcourt.order.PaymentMethod;
import com.foodcourt.qrticket.QrTicket;
import com.foodcourt.qrticket.QrTicketRepository;
import com.foodcourt.stall.StallDto;
import com.foodcourt.stall.StallService;
import com.foodcourt.stall.StallStatus;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrganiserService {

    private final StallService stallService;
    private final OrderRepository orderRepository;
    private final QrTicketRepository qrTicketRepository;
    private final OrderMapper orderMapper;

    public OrganiserService(
            StallService stallService,
            OrderRepository orderRepository,
            QrTicketRepository qrTicketRepository,
            OrderMapper orderMapper
    ) {
        this.stallService = stallService;
        this.orderRepository = orderRepository;
        this.qrTicketRepository = qrTicketRepository;
        this.orderMapper = orderMapper;
    }

    @Transactional(readOnly = true)
    public OrganiserOverviewResponse getOverview() {
        List<StallDto> stalls = stallService.getAllStalls();
        List<Order> allOrders = orderRepository.findAllByOrderByCreatedAtDesc();

        long totalOrders = allOrders.size();
        long activeOrders = allOrders.stream()
                .filter(o -> o.getOrderStatus() == OrderStatus.PLACED
                        || o.getOrderStatus() == OrderStatus.ACCEPTED
                        || o.getOrderStatus() == OrderStatus.PREPARING)
                .count();
        long readyOrders = allOrders.stream()
                .filter(o -> o.getOrderStatus() == OrderStatus.READY)
                .count();
        long completedOrders = allOrders.stream()
                .filter(o -> o.getOrderStatus() == OrderStatus.COLLECTED)
                .count();
        long cancelledOrders = allOrders.stream()
                .filter(o -> o.getOrderStatus() == OrderStatus.CANCELLED)
                .count();

        long resolved = completedOrders + cancelledOrders;
        double fulfilmentRatePct = resolved == 0
                ? (totalOrders == 0 ? 100.0 : 100.0)
                : Math.round((completedOrders * 1000.0) / resolved) / 10.0;

        BigDecimal totalGmv = allOrders.stream()
                .filter(o -> o.getOrderStatus() != OrderStatus.CANCELLED)
                .map(Order::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long upiCount = allOrders.stream()
                .filter(o -> o.getPaymentMethod() == PaymentMethod.UPI_PREPAY)
                .count();
        double upiPrepaySharePct = totalOrders == 0
                ? 100.0
                : Math.round((upiCount * 1000.0) / totalOrders) / 10.0;

        double avgWait = stalls.stream()
                .filter(s -> s.status() != StallStatus.CLOSED && s.status() != StallStatus.PAUSED)
                .mapToInt(StallDto::estimatedWaitMinutes)
                .average()
                .orElse(0.0);
        double avgEstimatedWaitMinutes = Math.round(avgWait * 10.0) / 10.0;

        Map<Long, List<Order>> ordersByStall = allOrders.stream()
                .collect(Collectors.groupingBy(o -> o.getStall().getId()));

        List<StallPerformanceDto> stallMetrics = new ArrayList<>();
        List<BottleneckAlertDto> bottlenecks = new ArrayList<>();

        for (StallDto stall : stalls) {
            List<Order> stallOrders = ordersByStall.getOrDefault(stall.id(), List.of());
            long sTotal = stallOrders.size();
            long sCompleted = stallOrders.stream().filter(o -> o.getOrderStatus() == OrderStatus.COLLECTED).count();
            long sCancelled = stallOrders.stream().filter(o -> o.getOrderStatus() == OrderStatus.CANCELLED).count();
            BigDecimal sGmv = stallOrders.stream()
                    .filter(o -> o.getOrderStatus() != OrderStatus.CANCELLED)
                    .map(Order::getTotalAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            int capacityPct = stall.maxCapacity() > 0
                    ? Math.min(100, (int) Math.round((stall.activeQueueCount() * 100.0) / stall.maxCapacity()))
                    : 0;

            boolean isBottleneck = false;
            if (stall.status() == StallStatus.PAUSED) {
                isBottleneck = true;
                bottlenecks.add(new BottleneckAlertDto(
                        stall.id(),
                        stall.name(),
                        stall.emoji(),
                        "HIGH",
                        "New order intake is PAUSED while clearing existing queue (" + stall.activeQueueCount() + " active)."
                ));
            } else if (capacityPct >= 80) {
                isBottleneck = true;
                bottlenecks.add(new BottleneckAlertDto(
                        stall.id(),
                        stall.name(),
                        stall.emoji(),
                        "HIGH",
                        "Near kitchen capacity limit (" + stall.activeQueueCount() + "/" + stall.maxCapacity() + " active orders)."
                ));
            } else if (stall.status() == StallStatus.BUSY || stall.estimatedWaitMinutes() >= 15) {
                isBottleneck = true;
                bottlenecks.add(new BottleneckAlertDto(
                        stall.id(),
                        stall.name(),
                        stall.emoji(),
                        "MEDIUM",
                        "Elevated wait time (~" + stall.estimatedWaitMinutes() + " min) — monitor kitchen throughput."
                ));
            }

            stallMetrics.add(new StallPerformanceDto(
                    stall.id(),
                    stall.name(),
                    stall.emoji(),
                    stall.category(),
                    stall.status(),
                    stall.activeQueueCount(),
                    stall.maxCapacity(),
                    capacityPct,
                    stall.estimatedWaitMinutes(),
                    sTotal,
                    sCompleted,
                    sCancelled,
                    sGmv,
                    isBottleneck
            ));
        }

        List<Order> recentSlice = allOrders.stream().limit(15).toList();
        Map<Long, QrTicket> ticketsByOrderId = qrTicketRepository
                .findByOrderIdIn(recentSlice.stream().map(Order::getId).toList())
                .stream()
                .collect(Collectors.toMap(t -> t.getOrder().getId(), t -> t));

        List<OrderResponse> recentOrders = recentSlice.stream()
                .map(o -> orderMapper.toResponse(o, ticketsByOrderId.get(o.getId())))
                .toList();

        return new OrganiserOverviewResponse(
                totalOrders,
                activeOrders,
                readyOrders,
                completedOrders,
                cancelledOrders,
                fulfilmentRatePct,
                totalGmv,
                upiPrepaySharePct,
                avgEstimatedWaitMinutes,
                stallMetrics,
                bottlenecks,
                recentOrders
        );
    }
}
