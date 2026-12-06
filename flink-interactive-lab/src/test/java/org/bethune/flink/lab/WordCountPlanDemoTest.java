package org.bethune.flink.lab;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;

import java.util.List;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class WordCountPlanDemoTest {

    @Test
    @Timeout(value = 180, unit = TimeUnit.SECONDS)
    void printsPlanAndCountsWords() throws Exception {
        WordCountPlanDemo.Result result = WordCountPlanDemo.run(List.of("hello flink", "hello world"));

        assertTrue(result.planJson().contains("\"nodes\""), result.planJson());
        assertTrue(result.planJson().contains("tokenizer-flatMap"), result.planJson());
        assertTrue(result.planJson().contains("wordcount-sum"), result.planJson());
        assertTrue(result.jobGraphSummary().startsWith("vertices="), result.jobGraphSummary());
        int vertices = Integer.parseInt(result.jobGraphSummary().substring("vertices=".length()));
        assertTrue(vertices >= 1);

        assertEquals(2, result.totals().get("hello"));
        assertEquals(1, result.totals().get("flink"));
        assertEquals(1, result.totals().get("world"));

        assertTrue(result.trace().stream().anyMatch(line -> line.contains("[tokenizer-flatMap] hello -> (hello,1)")));
        assertTrue(result.trace().stream().anyMatch(line -> line.contains("[wordcount-sum] hello -> 2")));
        assertTrue(result.trace().stream().anyMatch(line -> line.contains("[wordcount-sum] flink -> 1")));
    }
}
