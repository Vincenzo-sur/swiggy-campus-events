package com.foodcourt;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class FoodCourtPresentationSyncIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void vendorControlsCounterFallbackAndOrganiserOverviewWork() throws Exception {
        MvcResult stallsRes = mockMvc.perform(get("/api/stalls"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode stalls = objectMapper.readTree(stallsRes.getResponse().getContentAsString());
        long stallId = stalls.get(2).get("id").asLong(); // Dakshin Express

        MvcResult menuRes = mockMvc.perform(get("/api/stalls/" + stallId + "/menu"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode items = objectMapper.readTree(menuRes.getResponse().getContentAsString()).get("items");
        JsonNode item = items.get(0);
        for (JsonNode candidate : items) {
            if (candidate.get("customizationGroups").size() > 0) {
                item = candidate;
                break;
            }
        }
        long itemId = item.get("id").asLong();
        String customizationsJson = "{}";
        if (item.get("customizationGroups").size() > 0) {
            String groupName = item.get("customizationGroups").get(0).get("name").asText();
            String optionLabel = item.get("customizationGroups").get(0).get("options").get(0).get("label").asText();
            customizationsJson = "{\"" + groupName + "\":[\"" + optionLabel + "\"]}";
        }

        // 1. Place UPI pre-pay order and reject it from Vendor Portal
        String upiOrderPayload = """
                {
                  "stallId": %d,
                  "customerName": "Rohan Kulkarni",
                  "customerPhone": "9822001122",
                  "paymentMethod": "UPI_PREPAY",
                  "idempotencyKey": "sync-reject-001",
                  "items": [{ "menuItemId": %d, "quantity": 1, "customizations": %s }]
                }
                """.formatted(stallId, itemId, customizationsJson);

        MvcResult rejectPlaceRes = mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(upiOrderPayload))
                .andExpect(status().isCreated())
                .andReturn();
        long rejectOrderId = objectMapper.readTree(rejectPlaceRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/vendor/orders/" + rejectOrderId + "/reject")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Batter finished\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderStatus").value("CANCELLED"))
                .andExpect(jsonPath("$.paymentStatus").value("REFUNDED"))
                .andExpect(jsonPath("$.rejectionReason").value("Batter finished"));

        // 2. Place Counter Fallback order -> READY -> Verify QR collects payment & marks PAID + COLLECTED
        String counterOrderPayload = """
                {
                  "stallId": %d,
                  "customerName": "Meera Iyer",
                  "customerPhone": "9822003344",
                  "paymentMethod": "COUNTER_FALLBACK",
                  "idempotencyKey": "sync-counter-001",
                  "items": [{ "menuItemId": %d, "quantity": 1, "customizations": %s }]
                }
                """.formatted(stallId, itemId, customizationsJson);

        MvcResult counterRes = mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(counterOrderPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.paymentStatus").value("COUNTER_DUE"))
                .andReturn();
        JsonNode counterJson = objectMapper.readTree(counterRes.getResponse().getContentAsString());
        long counterOrderId = counterJson.get("id").asLong();
        String qrPayload = counterJson.get("qrTicket").get("qrPayload").asText();

        mockMvc.perform(patch("/api/vendor/orders/" + counterOrderId + "/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PREPARING\"}"))
                .andExpect(status().isOk());

        // Set capacity limit to 1 while 1 order is active -> blocks second order!
        mockMvc.perform(patch("/api/vendor/stalls/" + stallId + "/capacity")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"maxCapacity\":1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.maxCapacity").value(1));

        String blockedPayload = """
                {
                  "stallId": %d,
                  "customerName": "Devika Rao",
                  "customerPhone": "9822005566",
                  "paymentMethod": "UPI_PREPAY",
                  "idempotencyKey": "sync-blocked-001",
                  "items": [{ "menuItemId": %d, "quantity": 1, "customizations": %s }]
                }
                """.formatted(stallId, itemId, customizationsJson);

        mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(blockedPayload))
                .andExpect(status().isBadRequest());

        // Restore capacity, mark READY, verify QR collects payment -> PAID + COLLECTED
        mockMvc.perform(patch("/api/vendor/stalls/" + stallId + "/capacity")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"maxCapacity\":15}"))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/vendor/orders/" + counterOrderId + "/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"READY\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/vendor/stalls/" + stallId + "/pickup/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of("qrInput", qrPayload))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.order.orderStatus").value("COLLECTED"))
                .andExpect(jsonPath("$.order.paymentStatus").value("PAID"));

        // 3. Organiser overview reports live metrics and stall breakdown
        mockMvc.perform(get("/api/organiser/overview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalOrders", greaterThanOrEqualTo(2)))
                .andExpect(jsonPath("$.stallMetrics", hasSize(greaterThanOrEqualTo(5))));
    }
}
