package org.bethune.flink.lab;

import java.util.UUID;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

/**
 * 交互式 Demo 的进程内输入通道。
 * 算子只保存 id；parent-first 类加载下，Task 线程与 main 看到同一条队列。
 */
public final class Ingress {
    public static final String POISON = "__END__";

    private static final ConcurrentHashMap<String, LinkedBlockingQueue<String>> QUEUES =
            new ConcurrentHashMap<>();

    private Ingress() {}

    public static String open() {
        String id = UUID.randomUUID().toString();
        QUEUES.put(id, new LinkedBlockingQueue<>());
        return id;
    }

    public static void offer(String id, String line) {
        queue(id).offer(line);
    }

    public static String poll(String id, long timeoutMs) throws InterruptedException {
        BlockingQueue<String> queue = QUEUES.get(id);
        if (queue == null) {
            throw new IllegalStateException("找不到输入通道 " + id + "（类加载器可能不是 parent-first）");
        }
        return queue.poll(timeoutMs, TimeUnit.MILLISECONDS);
    }

    public static void close(String id) {
        QUEUES.remove(id);
    }

    private static LinkedBlockingQueue<String> queue(String id) {
        LinkedBlockingQueue<String> queue = QUEUES.get(id);
        if (queue == null) {
            throw new IllegalStateException("找不到输入通道 " + id);
        }
        return queue;
    }
}
