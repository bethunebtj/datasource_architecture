package org.bethune.flink.lab;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Locale;

/**
 * Explains a real Flink {@code getExecutionPlan()} JSON with the xAI Grok API.
 * Uses the JDK {@link HttpClient} only. No third-party SDK.
 *
 * <p>Environment:
 * <ul>
 *   <li>{@code XAI_API_KEY} — required for a live call. Missing key never throws.</li>
 *   <li>{@code XAI_BASE_URL} — optional, default {@code https://api.x.ai/v1}.</li>
 *   <li>{@code XAI_MODEL} — optional, default {@code grok-4}. Any compatible model works,
 *       including {@code grok-4.7} and {@code grok-3-mini}.</li>
 * </ul>
 */
public final class GrokPlanExplainer {
    public static final String DEFAULT_BASE_URL = "https://api.x.ai/v1";
    public static final String DEFAULT_MODEL = "grok-4";
    static final Duration TIMEOUT = Duration.ofSeconds(30);

    private GrokPlanExplainer() {}

    public record Config(String apiKey, String baseUrl, String model, String lang, boolean dryRun) {
        public static Config fromEnv(String lang, boolean dryRun) {
            String key = blankToNull(System.getenv("XAI_API_KEY"));
            String base = firstNonBlank(System.getenv("XAI_BASE_URL"), DEFAULT_BASE_URL);
            String model = firstNonBlank(System.getenv("XAI_MODEL"), DEFAULT_MODEL);
            return new Config(key, stripTrailingSlash(base), model, normalizeLang(lang), dryRun);
        }
    }

    public static String explain(String planJson, Config config) {
        String lang = normalizeLang(config.lang());
        if (config.dryRun()) {
            return box("Grok ExecutionPlan Analysis · dry-run", dryRunReport(planJson, config, lang));
        }
        if (config.apiKey() == null || config.apiKey().isBlank()) {
            return box("Grok ExecutionPlan Analysis", missingKeyBanner(lang) + "\n\n" + offlineAnalysis(planJson, lang));
        }
        try {
            String body = buildRequestBody(planJson, config.model(), lang);
            String raw = post(config, body);
            String content = parseChatCompletion(raw);
            return box("Grok ExecutionPlan Analysis · " + config.model(), content);
        } catch (ApiException e) {
            return box("Grok API", e.getMessage() + "\n\n" + offlineAnalysis(planJson, lang));
        }
    }

    public static String buildRequestBody(String planJson, String model, String lang) {
        String prompt = prompt(planJson, normalizeLang(lang));
        return "{\"model\":\"" + escape(model) + "\",\"temperature\":0.2,"
                + "\"messages\":[{\"role\":\"user\",\"content\":\"" + escape(prompt) + "\"}]}";
    }

    public static String parseChatCompletion(String responseBody) {
        if (responseBody == null || responseBody.isBlank()) {
            throw new ApiException("Empty response from xAI.");
        }
        int contentKey = responseBody.indexOf("\"content\"");
        if (contentKey < 0) {
            throw new ApiException("Response has no message content. Body: " + truncate(responseBody, 280));
        }
        int colon = responseBody.indexOf(':', contentKey);
        int quote = responseBody.indexOf('"', colon + 1);
        if (quote < 0) {
            throw new ApiException("Could not read message content.");
        }
        StringBuilder out = new StringBuilder();
        for (int i = quote + 1; i < responseBody.length(); i++) {
            char c = responseBody.charAt(i);
            if (c == '\\' && i + 1 < responseBody.length()) {
                char n = responseBody.charAt(++i);
                out.append(switch (n) {
                    case 'n' -> '\n';
                    case 't' -> '\t';
                    case 'r' -> '\r';
                    case '"' -> '"';
                    case '\\' -> '\\';
                    default -> n;
                });
                continue;
            }
            if (c == '"') break;
            out.append(c);
        }
        return out.toString().strip();
    }

    public static String offlineAnalysis(String planJson, String lang) {
        boolean zh = "zh".equals(normalizeLang(lang));
        String json = planJson == null ? "" : planJson;
        boolean hash = json.contains("HASH");
        boolean forward = json.contains("FORWARD");
        boolean chain = json.contains("tokenizer-flatMap") && json.contains("wordcount-sum");
        if (zh) {
            return """
                    ① 算子链合并
                    %s
                    ② 数据分区与 Shuffle
                    %s
                    ③ 源码切入点
                    StreamExecutionEnvironment.getExecutionPlan()
                      → StreamGraphGenerator.generate()
                      → StreamingJobGraphGenerator.createJobGraph()
                      → ExecutionGraph（1.20 由 DefaultScheduler 调度）
                    """.formatted(
                    chain ? "计划里同时有 tokenizer-flatMap 和 wordcount-sum。keyBy 是链的边界，前后可以各自合并。" : "按节点名看哪些算子被收进同一个 JobVertex。",
                    (forward ? "存在 FORWARD 边：同并行度、无 key 边界时不 shuffle。" : "未见 FORWARD。")
                            + (hash ? " 存在 HASH 边：keyBy 之后按 key 哈希分发，这是 WordCount 的网络边界。" : " 未见 HASH。")
            );
        }
        return """
                1. Operator chaining
                %s
                2. Partitioning and shuffle
                %s
                3. Source entry points
                StreamExecutionEnvironment.getExecutionPlan()
                  → StreamGraphGenerator.generate()
                  → StreamingJobGraphGenerator.createJobGraph()
                  → ExecutionGraph (scheduled by DefaultScheduler on 1.20)
                """.formatted(
                chain ? "Plan names tokenizer-flatMap and wordcount-sum. keyBy is the chain break; neighbors may still chain." : "Read node names to see which operators collapsed into one JobVertex.",
                (forward ? "FORWARD edges: same parallelism, no key boundary, no shuffle." : "No FORWARD edge found.")
                        + (hash ? " HASH edges: keyBy hashes the key. That is the WordCount network boundary." : " No HASH edge found.")
        );
    }

    public static String missingKeyBanner(String lang) {
        if ("zh".equals(normalizeLang(lang))) {
            return """
                    未设置 XAI_API_KEY，已回退到本地离线解析。
                    设置方法：
                      export XAI_API_KEY="xai-..."
                      export XAI_MODEL="grok-4"          # 可换成 grok-4.7 / grok-3-mini
                      export XAI_BASE_URL="https://api.x.ai/v1"
                    """;
        }
        return """
                XAI_API_KEY is not set. Falling back to the local plan parser.
                Set it with:
                  export XAI_API_KEY="xai-..."
                  export XAI_MODEL="grok-4"          # or grok-4.7 / grok-3-mini
                  export XAI_BASE_URL="https://api.x.ai/v1"
                """;
    }

    static String dryRunReport(String planJson, Config config, String lang) {
        String body = buildRequestBody(planJson, config.model(), lang);
        return """
                DRY-RUN · no network call
                endpoint : %s/chat/completions
                model    : %s
                lang     : %s
                payload  : %d chars, model field present=%s
                ---
                %s
                """.formatted(
                config.baseUrl(),
                config.model(),
                lang,
                body.length(),
                body.contains("\"model\":\"" + escape(config.model()) + "\""),
                offlineAnalysis(planJson, lang)
        );
    }

    static String prompt(String planJson, String lang) {
        String language = "zh".equals(lang) ? "Chinese" : "English";
        return "You are a Flink internals tutor. Analyze this ExecutionPlan JSON "
                + "(StreamGraph from getStreamingPlanAsJSON). Reply in " + language + ". "
                + "Use exactly three short sections: "
                + "(1) Operator chaining, (2) Partitioning and shuffle bottlenecks, FORWARD vs HASH, "
                + "(3) Apache Flink source entry points. Be concise.\nPlan:\n" + planJson;
    }

    static String post(Config config, String body) {
        try {
            HttpClient client = HttpClient.newBuilder().connectTimeout(TIMEOUT).build();
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(config.baseUrl() + "/chat/completions"))
                    .timeout(TIMEOUT)
                    .header("Authorization", "Bearer " + config.apiKey())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            int status = response.statusCode();
            if (status == 401) {
                throw new ApiException("401 Unauthorized. Check XAI_API_KEY.");
            }
            if (status == 429) {
                throw new ApiException("429 Rate limited. Retry later, or set XAI_MODEL=grok-3-mini.");
            }
            if (status < 200 || status >= 300) {
                throw new ApiException("HTTP " + status + ". " + truncate(response.body(), 240));
            }
            return response.body();
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw new ApiException("Network error calling " + config.baseUrl() + ": " + e.getMessage());
        }
    }

    public static String escape(String value) {
        if (value == null) return "";
        StringBuilder out = new StringBuilder(value.length() + 16);
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            switch (c) {
                case '"' -> out.append("\\\"");
                case '\\' -> out.append("\\\\");
                case '\n' -> out.append("\\n");
                case '\r' -> out.append("\\r");
                case '\t' -> out.append("\\t");
                default -> {
                    if (c < 0x20) out.append(String.format("\\u%04x", (int) c));
                    else out.append(c);
                }
            }
        }
        return out.toString();
    }

    static String box(String title, String body) {
        String header = "╭─ " + title + " ─╮";
        String footer = "╰" + "─".repeat(Math.max(8, header.length() - 2)) + "╯";
        return header + "\n" + body.strip() + "\n" + footer;
    }

    static String normalizeLang(String lang) {
        if (lang == null) return "en";
        String v = lang.trim().toLowerCase(Locale.ROOT);
        return v.startsWith("zh") ? "zh" : "en";
    }

    private static String firstNonBlank(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value.trim();
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static String stripTrailingSlash(String value) {
        return value.endsWith("/") ? value.substring(0, value.length() - 1) : value;
    }

    private static String truncate(String value, int max) {
        if (value == null) return "";
        return value.length() <= max ? value : value.substring(0, max) + "...";
    }

    static final class ApiException extends RuntimeException {
        ApiException(String message) { super(message); }
    }
}
