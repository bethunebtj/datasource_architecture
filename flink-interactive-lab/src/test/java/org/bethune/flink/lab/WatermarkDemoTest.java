package org.bethune.flink.lab;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;

import java.util.List;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertTrue;

class WatermarkDemoTest {

    @Test
    @Timeout(value = 180, unit = TimeUnit.SECONDS)
    void presetStreamFiresWindowAndCapturesLateEvent() throws Exception {
        List<String> log = WatermarkDemo.runEvents(WatermarkDemo.presetEvents());
        String joined = String.join("\n", log);

        assertTrue(joined.contains("EVENT key=a eventTime=4000"), joined);
        assertTrue(joined.contains("WATERMARK maxEventTime=8000 watermark=3000"), joined);
        assertTrue(joined.contains("WATERMARK maxEventTime=16000 watermark=11000"), joined);
        assertTrue(joined.contains("WINDOW key=a window=[0,10000) count=3"), joined);
        assertTrue(joined.contains("LATE key=a eventTime=2000 value=1"), joined);
        assertTrue(joined.contains("WINDOW key=a window=[10000,20000) count=2"), joined);
    }
}
