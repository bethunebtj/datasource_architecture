export type Snippet = {
  id: string
  className: string
  method: string
  flinkUrl: string
  code: string
}

const F = 'https://github.com/apache/flink/blob/release-1.20'

export const snippets: Record<string, Snippet> = {
  source: {
    id: 'source',
    className: 'StreamExecutionEnvironment',
    method: 'fromData / addSource',
    flinkUrl: `${F}/flink-streaming-java/src/main/java/org/apache/flink/streaming/api/environment/StreamExecutionEnvironment.java`,
    code: `// 客户端只是声明 Transformation，真正执行发生在 execute()
DataStream<String> text = env.fromData(lines);
text.flatMap(new LineSplitter())   // 注册 StreamFlatMap
    .keyBy(t -> t.f0)
    .sum(1)
    .print();
env.execute("wordcount");`,
  },
  flatmap: {
    id: 'flatmap',
    className: 'StreamFlatMap',
    method: 'processElement',
    flinkUrl: `${F}/flink-streaming-java/src/main/java/org/apache/flink/streaming/api/operators/StreamFlatMap.java`,
    code: `// 用户函数被包进 StreamFlatMap，逐条调用 flatMap
public void processElement(StreamRecord<IN> element) {
  collector.setTimestamp(element);
  userFunction.flatMap(element.getValue(), collector);
}`,
  },
  keyby: {
    id: 'keyby',
    className: 'KeyGroupStreamPartitioner',
    method: 'selectChannel',
    flinkUrl: `${F}/flink-runtime/src/main/java/org/apache/flink/runtime/plugable/SerializationDelegate.java`,
    code: `// keyBy 不是普通算子，它改的是下游边的分区策略
// HASH 分区按 key 的哈希落到固定 subtask
int selectChannel(T record) {
  return Math.floorMod(keySelector.getKey(record).hashCode(), numberOfChannels);
}`,
  },
  sum: {
    id: 'sum',
    className: 'StreamGroupedReduce / Aggregation',
    method: 'reduce',
    flinkUrl: `${F}/flink-streaming-java/src/main/java/org/apache/flink/streaming/api/operators/StreamGroupedReduceOperator.java`,
    code: `// sum 是带 KeyedState 的聚合，每个 key 一份累加器
Integer next = state.value() == null ? 0 : state.value();
next += incoming;
state.update(next);
out.collect(next);`,
  },
  chain: {
    id: 'chain',
    className: 'StreamingJobGraphGenerator',
    method: 'createChain',
    flinkUrl: `${F}/flink-streaming-java/src/main/java/org/apache/flink/streaming/api/graph/StreamingJobGraphGenerator.java`,
    code: `// 同并行度、FORWARD、策略允许时，多个算子合成一个 JobVertex
// 关闭 chaining 后，每个算子独立占一个 task 线程并走网络
if (isChainable(upstream, downstream)) {
  chain.add(downstream); // 合并，省一次序列化
} else {
  newJobVertex(downstream);
}`,
  },
  watermark: {
    id: 'watermark',
    className: 'BoundedOutOfOrdernessWatermarks',
    method: 'onEvent / onPeriodicEmit',
    flinkUrl: `${F}/flink-core/src/main/java/org/apache/flink/api/common/eventtime/WatermarkStrategy.java`,
    code: `// watermark = 已见最大事件时间 - 允许乱序
void onEvent(Event e, long ts, WatermarkOutput out) {
  maxTs = Math.max(maxTs, ts);
  out.emitWatermark(new Watermark(maxTs - outOfOrderness));
}`,
  },
  window: {
    id: 'window',
    className: 'WindowOperator',
    method: 'processElement / onEventTime',
    flinkUrl: `${F}/flink-streaming-java/src/main/java/org/apache/flink/streaming/runtime/operators/windowing/WindowOperator.java`,
    code: `// 事件时间 < 当前水位，且窗口已关闭 -> 侧输出
if (timestamp + allowedLateness <= currentWatermark()) {
  sideOutput(lateTag, element);
  return;
}
assignWindow(element);
if (watermark >= window.maxTimestamp()) fire(window);`,
  },
  state: {
    id: 'state',
    className: 'KeyedProcessFunction / ValueState',
    method: 'processElement',
    flinkUrl: `${F}/flink-streaming-java/src/main/java/org/apache/flink/streaming/api/functions/KeyedProcessFunction.java`,
    code: `// 每个 key 一份 ValueState，存在对应 subtask 的状态后端里
ValueState<Integer> acc = getRuntimeContext()
    .getState(new ValueStateDescriptor<>("acc", Types.INT));
int next = (acc.value() == null ? 0 : acc.value()) + delta;
acc.update(next);`,
  },
  barrier: {
    id: 'barrier',
    className: 'CheckpointCoordinator / AbstractStreamOperator',
    method: 'triggerCheckpoint / snapshotState',
    flinkUrl: `${F}/flink-runtime/src/main/java/org/apache/flink/runtime/checkpoint/CheckpointCoordinator.java`,
    code: `// barrier 从 source 注入，沿数据流对齐
// 每个算子对齐后做异步快照，再把 barrier 往下游发
void processBarrier(CheckpointBarrier barrier) {
  snapshotStateAsync(barrier.getId());
  output.emitBarrier(barrier);
}`,
  },
}

export function snippetFor(nodeId: string): Snippet {
  if (nodeId.includes('source') || nodeId === 'user') return snippets.source
  if (nodeId.includes('flat')) return snippets.flatmap
  if (nodeId.includes('key')) return snippets.keyby
  if (nodeId.includes('sum') || nodeId.includes('agg')) return snippets.sum
  if (nodeId.includes('chain') || nodeId.includes('job')) return snippets.chain
  if (nodeId.includes('wm') || nodeId.includes('water')) return snippets.watermark
  if (nodeId.includes('window')) return snippets.window
  if (nodeId.includes('state') || nodeId.includes('sub')) return snippets.state
  if (nodeId.includes('barrier') || nodeId.includes('ckpt')) return snippets.barrier
  return snippets.source
}
