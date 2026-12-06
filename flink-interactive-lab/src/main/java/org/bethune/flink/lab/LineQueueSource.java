package org.bethune.flink.lab;

import org.apache.flink.streaming.api.functions.source.SourceFunction;

/** 从 {@link Ingress} 读行，直到收到 {@link Ingress#POISON}。 */
public final class LineQueueSource implements SourceFunction<String> {
    private final String ingressId;
    private volatile boolean running = true;

    public LineQueueSource(String ingressId) {
        this.ingressId = ingressId;
    }

    @Override
    public void run(SourceContext<String> ctx) throws Exception {
        while (running) {
            String line = Ingress.poll(ingressId, 200);
            if (line == null) {
                continue;
            }
            if (Ingress.POISON.equals(line)) {
                break;
            }
            synchronized (ctx.getCheckpointLock()) {
                ctx.collect(line);
            }
        }
    }

    @Override
    public void cancel() {
        running = false;
        Ingress.offer(ingressId, Ingress.POISON);
    }
}
