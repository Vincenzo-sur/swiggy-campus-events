package com.foodcourt.order;

import com.foodcourt.qrticket.QrTicket;
import com.foodcourt.qrticket.QrTicketDto;
import com.foodcourt.qrticket.QrTicketRepository;
import com.foodcourt.queue.QueueService;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class OrderMapper {

    private final QueueService queueService;
    private final QrTicketRepository qrTicketRepository;

    public OrderMapper(QueueService queueService, QrTicketRepository qrTicketRepository) {
        this.queueService = queueService;
        this.qrTicketRepository = qrTicketRepository;
    }

    public OrderResponse toResponse(Order order) {
        QrTicket ticket = qrTicketRepository.findByOrderId(order.getId()).orElse(null);
        return toResponse(order, ticket);
    }

    public OrderResponse toResponse(Order order, QrTicket ticket) {
        int position = queueService.getCurrentPositionAhead(order.getStall().getId(), order.getId());
        List<OrderItemResponse> itemResponses = order.getItems().stream()
                .map(i -> new OrderItemResponse(
                        i.getId(),
                        i.getMenuItem().getId(),
                        i.getItemNameSnapshot(),
                        i.getUnitPriceSnapshot(),
                        i.getQuantity(),
                        i.getCustomizationsSummary(),
                        i.getDietaryNotes(),
                        i.getLineTotal()
                ))
                .toList();

        QrTicketDto ticketDto = ticket == null ? null : toTicketDto(order.getOrderCode(), ticket);

        return new OrderResponse(
                order.getId(),
                order.getOrderCode(),
                order.getStall().getId(),
                order.getStall().getName(),
                order.getStall().getEmoji(),
                order.getStall().getAccentColor(),
                order.getStall().getLocation(),
                order.getCustomer().getName(),
                order.getCustomer().getPhone(),
                order.getTotalAmount(),
                order.getOrderStatus(),
                order.getPaymentStatus(),
                order.getPaymentMethod(),
                order.getQueueNumber(),
                position,
                order.getEstimatedWaitMinutes(),
                order.getNotes(),
                order.getRejectionReason(),
                order.getCreatedAt(),
                order.getAcceptedAt(),
                order.getPreparingAt(),
                order.getReadyAt(),
                order.getCollectedAt(),
                ticketDto,
                itemResponses
        );
    }

    public static QrTicketDto toTicketDto(String orderCode, QrTicket ticket) {
        String payload = "SWIGGYEVENTS:v1:" + orderCode + ":" + ticket.getUniqueToken();
        return new QrTicketDto(
                ticket.getUniqueToken(),
                payload,
                ticket.getStatus(),
                ticket.getVerifiedAt()
        );
    }
}
