package org.bethune.flink.lab;

import org.apache.flink.api.common.functions.FlatMapFunction;
import org.apache.flink.api.common.functions.MapFunction;
import org.apache.flink.api.java.tuple.Tuple2;
import org.apache.flink.streaming.api.datastream.DataStream;
import org.apache.flink.streaming.api.environment.StreamExecutionEnvironment;
import org.apache.flink.streaming.api.graph.StreamGraph;
import org.apache.flink.util.Collector;

import java.io.Serializable;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 对应正文第 1 节的 Socket WordCount。
 * 输入改为内存集合，这样不需要外部 socket；执行仍然走本地 MiniCluster。
 * 运行前打印 getExecutionPlan() 的 StreamGraph JSON，以及 JobGraph 顶点数。
 */
public final class WordCountPlanDemo {
    private WordCountPlanDemo() {}

    public static void main(String[] args) throws Exception {
        boolean explain = false;
        List<String> lines = new ArrayList<>();
        for (String arg : args) {
            if ("--explain".equals(arg)) explain = true;
            else lines.add(arg);
        }
        if (lines.isEmpty()) lines = List.of("hello flink", "hello world");
        Result result = run(lines);
        System.out.println("=== StreamGraph / ExecutionPlan JSON ===");
        System.out.println(result.planJson());
        System.out.println("=== JobGraph ===");
        System.out.println(result.jobGraphSummary());
        System.out.println("=== 算子处理过程 ===");
        for (String line : result.trace()) {
            System.out.println(line);
        }
        System.out.println("=== 计数结果 ===");
        result.totals().forEach((word, count) -> System.out.println(word + "\t" + count));
        if (explain) explainWithGrok(result);
    }

    private static void explainWithGrok(Result result) {
        String key = System.getenv("XAI_API_KEY");
        if (key == null || key.isBlank()) {
            System.out.println("\n=== Grok explain ===");
            System.out.println("Set XAI_API_KEY to call https://api.x.ai/v1/chat/completions.");
            System.out.println("Local preview: operator chaining reduces JobVertices; parallelism controls ExecutionGraph subtasks.");
            return;
        }
        try {
            String body = "{\"model\":\"grok-3-mini\",\"messages\":[{\"role\":\"user\",\"content\":\"Explain this Flink WordCount ExecutionPlan in 8 bullets, focusing on StreamGraph to JobGraph chaining and parallelism. Plan: " + result.planJson().replace("\"", "\\\"") + "\"}]}";
            var client = java.net.http.HttpClient.newHttpClient();
            var req = java.net.http.HttpRequest.newBuilder()
                    .uri(java.net.URI.create("https://api.x.ai/v1/chat/completions"))
                    .header("Authorization", "Bearer " + key)
                    .header("Content-Type", "application/json")
                    .POST(java.net.http.HttpRequest.BodyPublishers.ofString(body))
                    .build();
            var resp = client.send(req, java.net.http.HttpResponse.BodyHandlers.ofString());
            System.out.println("\n=== Grok explain ===");
            System.out.println(resp.body());
        } catch (Exception e) {
            System.out.println("Grok call failed: " + e.getMessage());
            System.out.println("Equivalent: curl https://api.x.ai/v1/chat/completions -H \"Authorization: Bearer $XAI_API_KEY\" ...");
        }
    }

    public static Result run(List<String> lines) throws Exception {
        Path traceFile = Files.createTempFile("wordcount-plan-", ".log");
        FileTrace trace = new FileTrace(traceFile);
        StreamExecutionEnvironment env = LabEnvironment.create();

        DataStream<Tuple2<String, Integer>> counts = env.fromData(lines.toArray(String[]::new))
                .name("collection-source")
                .flatMap(new LineSplitter(trace))
                .name("tokenizer-flatMap")
                .keyBy(tuple -> tuple.f0)
                .sum(1)
                .name("wordcount-sum")
                .map(new CountTracer(trace))
                .name("count-trace");

        StreamGraph streamGraph = env.getStreamGraph(false);
        String planJson = streamGraph.getStreamingPlanAsJSON();
        int vertices = streamGraph.getJobGraph().getNumberOfVertices();
        String jobGraphSummary = "vertices=" + vertices;

        List<Tuple2<String, Integer>> collected = new ArrayList<>();
        try (var iterator = counts.executeAndCollect("wordcount-plan")) {
            while (iterator.hasNext()) {
                collected.add(iterator.next());
            }
        }

        Map<String, Integer> totals = new LinkedHashMap<>();
        for (Tuple2<String, Integer> tuple : collected) {
            totals.put(tuple.f0, tuple.f1);
        }
        List<String> traceLines = Files.readAllLines(traceFile);
        Files.deleteIfExists(traceFile);
        return new Result(planJson, jobGraphSummary, List.copyOf(traceLines), Map.copyOf(totals));
    }

    /** 与正文 LineSplitter 相同：小写、按非单词字符切开、丢掉空 token。 */
    public static final class LineSplitter implements FlatMapFunction<String, Tuple2<String, Integer>> {
        private final FileTrace trace;

        public LineSplitter(FileTrace trace) {
            this.trace = trace;
        }

        @Override
        public void flatMap(String value, Collector<Tuple2<String, Integer>> out) {
            trace.log("[collection-source] " + value);
            String[] tokens = value.toLowerCase().split("\\W+");
            for (String token : tokens) {
                if (token.length() > 0) {
                    trace.log("[tokenizer-flatMap] " + token + " -> (" + token + ",1)");
                    out.collect(Tuple2.of(token, 1));
                }
            }
        }
    }

    public static final class CountTracer
            implements MapFunction<Tuple2<String, Integer>, Tuple2<String, Integer>>, Serializable {
        private final FileTrace trace;

        public CountTracer(FileTrace trace) {
            this.trace = trace;
        }

        @Override
        public Tuple2<String, Integer> map(Tuple2<String, Integer> value) {
            trace.log("[wordcount-sum] " + value.f0 + " -> " + value.f1);
            return value;
        }
    }

    public record Result(String planJson, String jobGraphSummary, List<String> trace, Map<String, Integer> totals) {}
}
