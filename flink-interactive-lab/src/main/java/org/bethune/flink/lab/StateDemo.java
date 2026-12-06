package org.bethune.flink.lab;

import org.apache.flink.api.common.state.ValueState;
import org.apache.flink.api.common.state.ValueStateDescriptor;
import org.apache.flink.api.common.typeinfo.Types;
import org.apache.flink.configuration.Configuration;
import org.apache.flink.streaming.api.datastream.DataStream;
import org.apache.flink.streaming.api.environment.StreamExecutionEnvironment;
import org.apache.flink.streaming.api.functions.KeyedProcessFunction;
import org.apache.flink.util.Collector;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.Serializable;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

/**
 * 按 key 累加 ValueState。达到阈值就告警。
 * 命令: put <key> <delta> ，PRESET ，QUIT。
 */
public final class StateDemo {
    public static final int ALERT_THRESHOLD = 10;

    private StateDemo() {}

    public static void main(String[] args) throws Exception {
        String ingressId = Ingress.open();
        StreamExecutionEnvironment env = LabEnvironment.create();
        DataStream<String> printed = pipeline(
                env.addSource(new LineQueueSource(ingressId)).name("stdin-source"),
                FileTrace.stdoutOnly());
        printed.print().name("state-sink");

        Thread job = new Thread(() -> {
            try {
                env.execute("state-demo");
            } catch (Exception e) {
                e.printStackTrace(System.out);
            }
        }, "state-demo");
        job.setDaemon(true);
        job.start();

        System.out.println("命令: put <key> <delta>");
        System.out.println("或输入 PRESET 跑一组预设更新，QUIT 结束。阈值 " + ALERT_THRESHOLD + "。");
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
                for (String command : presetCommands()) {
                    Ingress.offer(ingressId, command);
                }
                continue;
            }
            try {
                Delta.parse(trimmed);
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

    public static List<String> presetCommands() {
        return List.of("put cart 4", "put cart 4", "put cart 3", "put user 2");
    }

    public static List<String> runCommands(List<String> commands) throws Exception {
        Path traceFile = Files.createTempFile("state-demo-", ".log");
        FileTrace trace = new FileTrace(traceFile);
        StreamExecutionEnvironment env = LabEnvironment.create();
        DataStream<String> printed = pipeline(env.fromData(commands.toArray(String[]::new)).name("command-source"), trace);
        List<String> collected = new ArrayList<>();
        try (var iterator = printed.executeAndCollect("state-demo")) {
            while (iterator.hasNext()) {
                collected.add(iterator.next());
            }
        }
        Files.deleteIfExists(traceFile);
        return collected;
    }

    static DataStream<String> pipeline(DataStream<String> lines, FileTrace trace) {
        return lines
                .map(Delta::parse)
                .name("parse-command")
                .keyBy(delta -> delta.key)
                .process(new Accumulator(trace))
                .name("keyed-state");
    }

    public static String bar(int value) {
        int width = Math.max(0, Math.min(value, 30));
        return "#".repeat(width);
    }

    public static final class Delta implements Serializable {
        public String key;
        public int delta;

        public Delta() {}

        public Delta(String key, int delta) {
            this.key = key;
            this.delta = delta;
        }

        public static Delta parse(String line) {
            String[] parts = line.trim().split("\\s+");
            if (parts.length == 3 && parts[0].equalsIgnoreCase("put")) {
                try {
                    return new Delta(parts[1], Integer.parseInt(parts[2]));
                } catch (NumberFormatException ex) {
                    throw new IllegalArgumentException("delta 必须是整数: " + line);
                }
            }
            throw new IllegalArgumentException("格式应为 put <key> <delta> ，收到: " + line);
        }
    }

    public static final class Accumulator extends KeyedProcessFunction<String, Delta, String> {
        private final FileTrace trace;
        private transient ValueState<Integer> acc;

        public Accumulator(FileTrace trace) {
            this.trace = trace;
        }

        @Override
        public void open(Configuration parameters) {
            acc = getRuntimeContext().getState(new ValueStateDescriptor<>("acc", Types.INT));
        }

        @Override
        public void processElement(Delta value, Context ctx, Collector<String> out) throws Exception {
            Integer current = acc.value();
            int next = (current == null ? 0 : current) + value.delta;
            acc.update(next);
            boolean alert = next >= ALERT_THRESHOLD;
            String line = (alert ? "ALERT" : "STATE")
                    + " key=" + value.key
                    + " value=" + next
                    + " bar=" + bar(next);
            trace.log(line);
            out.collect(line);
        }
    }
}
