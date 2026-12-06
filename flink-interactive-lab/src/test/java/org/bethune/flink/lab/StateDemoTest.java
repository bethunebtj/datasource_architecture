package org.bethune.flink.lab;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;

import org.apache.flink.streaming.api.datastream.DataStream;
import org.apache.flink.streaming.api.environment.StreamExecutionEnvironment;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class StateDemoTest {

    @Test
    @Timeout(value = 180, unit = TimeUnit.SECONDS)
    void keyedStateUpdatesAndAlerts() throws Exception {
        List<String> lines = StateDemo.runCommands(StateDemo.presetCommands());

        assertEquals(4, lines.size(), lines::toString);
        assertTrue(lines.get(0).startsWith("STATE key=cart value=4 bar="), lines.get(0));
        assertTrue(lines.get(0).contains("####"), lines.get(0));
        assertTrue(lines.get(1).startsWith("STATE key=cart value=8"), lines.get(1));
        assertTrue(lines.get(2).startsWith("ALERT key=cart value=11"), lines.get(2));
        assertTrue(lines.get(2).contains("###########"), lines.get(2));
        assertTrue(lines.get(3).startsWith("STATE key=user value=2"), lines.get(3));
    }

    @Test
    @Timeout(value = 180, unit = TimeUnit.SECONDS)
    void interactiveIngressReachesKeyedState() throws Exception {
        String ingressId = Ingress.open();
        try {
            StreamExecutionEnvironment env = LabEnvironment.create();
            DataStream<String> printed = StateDemo.pipeline(
                    env.addSource(new LineQueueSource(ingressId)).name("stdin-source"),
                    FileTrace.stdoutOnly());
            Ingress.offer(ingressId, "put cart 6");
            Ingress.offer(ingressId, "put cart 5");
            Ingress.offer(ingressId, Ingress.POISON);

            List<String> lines = new ArrayList<>();
            try (var iterator = printed.executeAndCollect("state-ingress")) {
                while (iterator.hasNext()) {
                    lines.add(iterator.next());
                }
            }
            assertEquals(2, lines.size(), lines::toString);
            assertTrue(lines.get(0).startsWith("STATE key=cart value=6"), lines.get(0));
            assertTrue(lines.get(1).startsWith("ALERT key=cart value=11"), lines.get(1));
        } finally {
            Ingress.close(ingressId);
        }
    }

    @Test
    void parsesPutCommand() {
        StateDemo.Delta delta = StateDemo.Delta.parse("put cart 4");
        assertEquals("cart", delta.key);
        assertEquals(4, delta.delta);
    }
}
