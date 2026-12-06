package org.bethune.flink.lab;

import org.apache.flink.api.common.eventtime.Watermark;
import org.apache.flink.api.common.eventtime.WatermarkGenerator;
import org.apache.flink.api.common.eventtime.WatermarkGeneratorSupplier;
import org.apache.flink.api.common.eventtime.WatermarkOutput;
import org.apache.flink.api.common.eventtime.WatermarkStrategy;
import org.apache.flink.streaming.api.datastream.DataStream;
import org.apache.flink.streaming.api.datastream.SingleOutputStreamOperator;
import org.apache.flink.streaming.api.environment.StreamExecutionEnvironment;
import org.apache.flink.streaming.api.functions.windowing.ProcessWindowFunction;
import org.apache.flink.streaming.api.windowing.assigners.TumblingEventTimeWindows;
import org.apache.flink.streaming.api.windowing.windows.TimeWindow;
import org.apache.flink.util.Collector;
import org.apache.flink.util.OutputTag;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.Serializable;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

/**
 * 乱序事件、Watermark、滚动窗口、迟到侧输出。
 * 允许乱序 5 秒：watermark = 已见最大事件时间 - 5000。
 * 窗口长度 10 秒。水位超过窗口后才到的数据进入侧输出。
 */
public final class WatermarkDemo {
    public static final long OUT_OF_ORDERNESS_MS = 5_000L;
    public static final long WINDOW_MS = 10_000L;
    public static final OutputTag<Event> LATE = new OutputTag<Event>("late-events") {};

    private WatermarkDemo() {}

    public static void main(String[] args) throws Exception {
        String ingressId = Ingress.open();
        StreamExecutionEnvironment env = LabEnvironment.create();
        DataStream<String> printed = pipeline(env.addSource(new LineQueueSource(ingressId)).name("stdin-source")
                .map(Event::parse)
                .name("parse-event"), FileTrace.stdoutOnly());

        Thread job = new Thread(() -> {
            try {
                env.execute("watermark-demo");
            } catch (Exception e) {
                e.printStackTrace(System.out);
            }
        }, "watermark-demo");
        job.setDaemon(true);
        job.start();

        System.out.println("输入: <key>,<eventTimeMs>,<value>");
        System.out.println("或输入 PRESET 发送预设乱序流，QUIT 结束。");
        System.out.println("规则: watermark = maxEventTime - " + OUT_OF_ORDERNESS_MS
                + "，滚动窗口 " + WINDOW_MS + "ms，迟到数据进侧输出。");
        BufferedReader reader = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
        String line;
        while ((line = reader.readLine()) != null) {
            String trimmed = line.trim();
            if (trimmed.isEmpty()) {
                continue;
            }
            if (trimmed.equalsIgnoreCase("QUIT")) {
                break;
            }
            if (trimmed.equalsIgnoreCase("PRESET")) {
                for (Event event : presetEvents()) {
                    Ingress.offer(ingressId, event.format());
                }
                continue;
            }
            try {
                Event.parse(trimmed);
            } catch (IllegalArgumentException ex) {
                System.out.println(ex.getMessage());
                continue;
            }
            Ingress.offer(ingressId, trimmed);
        }
        Ingress.offer(ingressId, Ingress.POISON);
        job.join(20_000);
        Ingress.close(ingressId);
    }

    public static List<Event> presetEvents() {
        return List.of(
                new Event("a", 1_000, 1),
                new Event("a", 8_000, 1),
                new Event("a", 4_000, 1),
                new Event("a", 13_000, 1),
                new Event("a", 16_000, 1),
                new Event("a", 2_000, 1));
    }

    public static List<String> runEvents(List<Event> events) throws Exception {
        Path traceFile = Files.createTempFile("watermark-demo-", ".log");
        FileTrace trace = new FileTrace(traceFile);
        StreamExecutionEnvironment env = LabEnvironment.create();
        String[] lines = events.stream().map(Event::format).toArray(String[]::new);
        DataStream<String> printed = pipeline(
                env.fromData(lines).name("preset-source").map(Event::parse).name("parse-event"),
                trace);
        try (var iterator = printed.executeAndCollect("watermark-demo")) {
            while (iterator.hasNext()) {
                iterator.next();
            }
        }
        List<String> logged = Files.readAllLines(traceFile);
        Files.deleteIfExists(traceFile);
        return logged;
    }

    static DataStream<String> pipeline(DataStream<Event> events, FileTrace trace) {
        WatermarkStrategy<Event> strategy = WatermarkStrategy
                .<Event>forGenerator(ctx -> new PunctuatedOutOfOrderness(trace))
                .withTimestampAssigner((event, recordTimestamp) -> event.eventTimeMs);

        SingleOutputStreamOperator<String> windows = events
                .assignTimestampsAndWatermarks(strategy)
                .name("watermark-assigner")
                .keyBy(event -> event.key)
                .window(TumblingEventTimeWindows.of(Duration.ofMillis(WINDOW_MS)))
                .sideOutputLateData(LATE)
                .process(new FireWindow(trace))
                .name("tumbling-window");

        DataStream<String> late = windows.getSideOutput(LATE)
                .map(new LateTracer(trace))
                .name("late-side-output");
        return windows.union(late);
    }

    public static final class Event implements Serializable {
        public String key;
        public long eventTimeMs;
        public int value;

        public Event() {}

        public Event(String key, long eventTimeMs, int value) {
            this.key = key;
            this.eventTimeMs = eventTimeMs;
            this.value = value;
        }

        public String format() {
            return key + "," + eventTimeMs + "," + value;
        }

        public static Event parse(String line) {
            String[] parts = line.trim().split(",");
            if (parts.length != 3) {
                throw new IllegalArgumentException("格式应为 key,eventTimeMs,value ，收到: " + line);
            }
            try {
                return new Event(parts[0].trim(), Long.parseLong(parts[1].trim()), Integer.parseInt(parts[2].trim()));
            } catch (NumberFormatException ex) {
                throw new IllegalArgumentException("时间和数值必须是整数: " + line);
            }
        }
    }

    public static final class PunctuatedOutOfOrderness implements WatermarkGenerator<Event>, Serializable {
        private final FileTrace trace;
        private long maxEventTime = Long.MIN_VALUE;

        public PunctuatedOutOfOrderness(WatermarkGeneratorSupplier.Context context) {
            this(FileTrace.stdoutOnly());
        }

        public PunctuatedOutOfOrderness(FileTrace trace) {
            this.trace = trace;
        }

        @Override
        public void onEvent(Event event, long eventTimestamp, WatermarkOutput output) {
            trace.log("EVENT key=" + event.key + " eventTime=" + event.eventTimeMs + " value=" + event.value);
            maxEventTime = Math.max(maxEventTime, eventTimestamp);
            long watermark = maxEventTime - OUT_OF_ORDERNESS_MS;
            trace.log("WATERMARK maxEventTime=" + maxEventTime + " watermark=" + watermark);
            output.emitWatermark(new Watermark(watermark));
        }

        @Override
        public void onPeriodicEmit(WatermarkOutput output) {}
    }

    public static final class FireWindow extends ProcessWindowFunction<Event, String, String, TimeWindow> {
        private final FileTrace trace;

        public FireWindow(FileTrace trace) {
            this.trace = trace;
        }

        @Override
        public void process(String key, Context context, Iterable<Event> elements, Collector<String> out) {
            int count = 0;
            for (Event ignored : elements) {
                count++;
            }
            String line = "WINDOW key=" + key
                    + " window=[" + context.window().getStart() + "," + context.window().getEnd() + ")"
                    + " count=" + count;
            trace.log(line);
            out.collect(line);
        }
    }

    public static final class LateTracer implements org.apache.flink.api.common.functions.MapFunction<Event, String>, Serializable {
        private final FileTrace trace;

        public LateTracer(FileTrace trace) {
            this.trace = trace;
        }

        @Override
        public String map(Event event) {
            String line = "LATE key=" + event.key + " eventTime=" + event.eventTimeMs + " value=" + event.value;
            trace.log(line);
            return line;
        }
    }
}
