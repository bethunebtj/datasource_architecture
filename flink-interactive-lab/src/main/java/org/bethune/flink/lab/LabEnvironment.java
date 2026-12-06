package org.bethune.flink.lab;

import org.apache.flink.configuration.Configuration;
import org.apache.flink.configuration.CoreOptions;
import org.apache.flink.configuration.RestOptions;
import org.apache.flink.streaming.api.environment.StreamExecutionEnvironment;

/** 本地 MiniCluster。不连接任何外部集群。 */
public final class LabEnvironment {
    private LabEnvironment() {}

    public static StreamExecutionEnvironment create() {
        Configuration cfg = new Configuration();
        cfg.set(RestOptions.PORT, 0);
        cfg.setString(RestOptions.BIND_PORT, "0");
        cfg.set(CoreOptions.CLASSLOADER_RESOLVE_ORDER, "parent-first");
        cfg.set(CoreOptions.CHECK_LEAKED_CLASSLOADER, false);
        StreamExecutionEnvironment env = StreamExecutionEnvironment.getExecutionEnvironment(cfg);
        env.setParallelism(1);
        return env;
    }
}
