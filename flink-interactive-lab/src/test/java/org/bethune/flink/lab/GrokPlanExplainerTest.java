package org.bethune.flink.lab;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GrokPlanExplainerTest {

    @Test
    void escapesJsonAndBuildsOpenAiBody() {
        String plan = "{\"nodes\":[{\"id\":\"a\"}]}\nHASH";
        String body = GrokPlanExplainer.buildRequestBody(plan, "grok-4", "en");

        assertTrue(body.contains("\"model\":\"grok-4\""));
        assertTrue(body.contains("\\\"nodes\\\""));
        assertFalse(body.contains("\n"));
        assertTrue(body.contains("Operator chaining"));
    }

    @Test
    void parsesChatCompletionContent() {
        String raw = "{\"choices\":[{\"message\":{\"content\":\"hello\\nworld\"}}]}";
        assertEquals("hello\nworld", GrokPlanExplainer.parseChatCompletion(raw));
    }

    @Test
    void rejectsEmptyCompletion() {
        assertThrows(GrokPlanExplainer.ApiException.class, () -> GrokPlanExplainer.parseChatCompletion("{}"));
    }

    @Test
    void dryRunPrintsPayloadSummaryWithoutCallingNetwork() {
        var config = new GrokPlanExplainer.Config(null, "https://api.x.ai/v1", "grok-4", "en", true);
        String out = GrokPlanExplainer.explain("{\"nodes\":[],\"ship_strategy\":\"HASH\"}", config);

        assertTrue(out.contains("dry-run"));
        assertTrue(out.contains("https://api.x.ai/v1/chat/completions"));
        assertTrue(out.contains("grok-4"));
        assertTrue(out.contains("HASH"));
        assertFalse(out.contains("XAI_API_KEY is not set"));
    }

    @Test
    void missingKeyFallsBackInsteadOfThrowing() {
        var config = new GrokPlanExplainer.Config("  ", "https://api.x.ai/v1", "grok-4", "zh", false);
        String out = GrokPlanExplainer.explain("{\"nodes\":[{\"name\":\"tokenizer-flatMap\"}]}", config);

        assertTrue(out.contains("XAI_API_KEY"));
        assertTrue(out.contains("算子链"));
        assertTrue(out.startsWith("╭─"));
    }
}
