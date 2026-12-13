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
class FoodCourtPhase1IntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullPhase1CustomerToVendorFlowWorks() throws Exception {
        // 1. Discover stalls
        MvcResult stallsResult = mockMvc.perform(get("/api/stalls"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(5))))
                .andReturn();

        JsonNode stalls = objectMapper.readTree(stallsResult.getResponse().getContentAsString());
        long wokStallId = -1;
        for (JsonNode stall : stalls) {
            if ("Wok & Roll".equals(stall.get("name").asText())) {
                wokStallId = stall.get("id").asLong();
                break;
            }
        }

        // 2. Fetch menu for Wok & Roll
        MvcResult menuResult = mockMvc.perform(get("/api/stalls/" + wokStallId + "/menu"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stall.name").value("Wok & Roll"))
                .andExpect(jsonPath("$.items", hasSize(greaterThanOrEqualTo(4))))
                .andReturn();

        JsonNode menuJson = objectMapper.readTree(menuResult.getResponse().getContentAsString());
        long paneerRollId = menuJson.get("items").get(0).get("id").asLong();
        String selectedSpice = menuJson.get("items").get(0)
                .get("customizationGroups").get(0)
                .get("options").get(0)
                .get("label").asText();
        String groupName = menuJson.get("items").get(0)
                .get("customizationGroups").get(0)
                .get("name").asText();

        // 3. Place order with idempotency key
        String orderPayload = """
                {
                  "stallId": %d,
                  "customerName": "Aarav Sharma",
                  "customerPhone": "9876543210",
                  "notes": "Less oil please",
                  "idempotencyKey": "test-idem-key-001",
                  "items": [
                    {
                      "menuItemId": %d,
                      "quantity": 1,
                      "customizations": {
                        "%s": ["%s"]
                      }
                    }
                  ]
                }
                """.formatted(wokStallId, paneerRollId, groupName, selectedSpice);

        MvcResult placeResult = mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.orderStatus").value("PLACED"))
                .andExpect(jsonPath("$.paymentStatus").value("SIMULATED_PAID"))
                .andExpect(jsonPath("$.queueNumber").value(101))
                .andReturn();

        JsonNode placedOrder = objectMapper.readTree(placeResult.getResponse().getContentAsString());
        long orderId = placedOrder.get("id").asLong();

        // 4. Duplicate submission with same idempotencyKey returns the exact same order
        mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(orderId))
                .andExpect(jsonPath("$.queueNumber").value(101));

        // 5. Invalid jump PLACED -> READY is rejected
        mockMvc.perform(patch("/api/vendor/orders/" + orderId + "/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"READY\"}"))
                .andExpect(status().isBadRequest());

        // 6. Vendor views stall orders and marks PREPARING -> READY
        mockMvc.perform(get("/api/vendor/stalls/" + wokStallId + "/orders"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(orderId));

        mockMvc.perform(patch("/api/vendor/orders/" + orderId + "/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PREPARING\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderStatus").value("PREPARING"));

        mockMvc.perform(patch("/api/vendor/orders/" + orderId + "/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"READY\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderStatus").value("READY"));

        // 7. Customer polls order and sees READY status
        mockMvc.perform(get("/api/orders/" + orderId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderStatus").value("READY"))
                .andExpect(jsonPath("$.queueNumber").value(101));
    }
}
