export type LabId = 'graph-evolution' | 'watermark' | 'state-checkpoint'

export type Chapter = {
  id: string
  titleZh: string
  titleEn: string
  anchor: string
  lab: LabId
  badgeZh: string
  badgeEn: string
}

const MD = 'https://github.com/bethunebtj/datasource_architecture/blob/master/%E8%BF%BD%E6%BA%90%E7%B4%A2%E9%AA%A5%EF%BC%9A%E9%80%8F%E8%BF%87%E6%BA%90%E7%A0%81%E7%9C%8B%E6%87%82Flink%E6%A0%B8%E5%BF%83%E6%A1%86%E6%9E%B6%E7%9A%84%E6%89%A7%E8%A1%8C%E6%B5%81%E7%A8%8B.md'

export function chapterUrl(anchor: string): string {
  return `${MD}#${anchor}`
}

export const chapters: Chapter[] = [
  {
    id: 'wordcount',
    titleZh: '1.从 ~~Hello,World~~ WordCount开始',
    titleEn: '1. WordCount and the client pipeline',
    anchor: '1从-helloworld-wordcount开始',
    lab: 'graph-evolution',
    badgeZh: '实验 1',
    badgeEn: 'Lab 1',
  },
  {
    id: 'env',
    titleZh: '1.1 flink执行环境',
    titleEn: '1.1 StreamExecutionEnvironment',
    anchor: '11-flink执行环境',
    lab: 'graph-evolution',
    badgeZh: '实验 1',
    badgeEn: 'Lab 1',
  },
  {
    id: 'operator',
    titleZh: '1.2 算子（Operator）的注册（声明）',
    titleEn: '1.2 Operator registration',
    anchor: '12-算子operator的注册声明',
    lab: 'graph-evolution',
    badgeZh: '实验 1',
    badgeEn: 'Lab 1',
  },
  {
    id: 'graphs',
    titleZh: '2.理解flink的图结构',
    titleEn: '2. Flink graph layers',
    anchor: '2理解flink的图结构',
    lab: 'graph-evolution',
    badgeZh: '实验 1',
    badgeEn: 'Lab 1',
  },
  {
    id: 'streamgraph',
    titleZh: '2.2 StreamGraph的生成',
    titleEn: '2.2 Building the StreamGraph',
    anchor: '22-streamgraph的生成',
    lab: 'graph-evolution',
    badgeZh: '实验 1',
    badgeEn: 'Lab 1',
  },
  {
    id: 'jobgraph',
    titleZh: '2.3 JobGraph的生成',
    titleEn: '2.3 Building the JobGraph',
    anchor: '23-jobgraph的生成',
    lab: 'graph-evolution',
    badgeZh: '实验 1',
    badgeEn: 'Lab 1',
  },
  {
    id: 'chain',
    titleZh: '2.3.2 operator chain的逻辑',
    titleEn: '2.3.2 Operator chaining',
    anchor: '232-operator-chain的逻辑',
    lab: 'graph-evolution',
    badgeZh: '实验 1',
    badgeEn: 'Lab 1',
  },
  {
    id: 'execgraph',
    titleZh: '2.4 ExecutionGraph的生成',
    titleEn: '2.4 Building the ExecutionGraph',
    anchor: '24-executiongraph的生成',
    lab: 'graph-evolution',
    badgeZh: '实验 1',
    badgeEn: 'Lab 1',
  },
  {
    id: 'schedule',
    titleZh: '3. 任务的调度与执行',
    titleEn: '3. Scheduling and execution',
    anchor: '3-任务的调度与执行',
    lab: 'state-checkpoint',
    badgeZh: '实验 3',
    badgeEn: 'Lab 3',
  },
  {
    id: 'taskmanager',
    titleZh: '3.3 TaskManager执行task',
    titleEn: '3.3 TaskManager runs a Task',
    anchor: '33-taskmanager执行task',
    lab: 'state-checkpoint',
    badgeZh: '实验 3',
    badgeEn: 'Lab 3',
  },
  {
    id: 'streamtask',
    titleZh: '3.4 StreamTask与StreamOperator',
    titleEn: '3.4 StreamTask and StreamOperator',
    anchor: '34-streamtask与streamoperator',
    lab: 'watermark',
    badgeZh: '实验 2',
    badgeEn: 'Lab 2',
  },
  {
    id: 'source-time',
    titleZh: '4.1 数据源的逻辑——StreamSource与时间模型',
    titleEn: '4.1 StreamSource and the time model',
    anchor: '41-数据源的逻辑streamsource与时间模型',
    lab: 'watermark',
    badgeZh: '实验 2',
    badgeEn: 'Lab 2',
  },
  {
    id: 'eventtime',
    titleZh: '7.1 EventTime时间模型',
    titleEn: '7.1 Event time',
    anchor: '71-eventtime时间模型',
    lab: 'watermark',
    badgeZh: '实验 2',
    badgeEn: 'Lab 2',
  },
  {
    id: 'checkpoint',
    titleZh: '5.2 checkpoint的生命周期',
    titleEn: '5.2 Checkpoint lifecycle',
    anchor: '52-checkpoint的生命周期',
    lab: 'state-checkpoint',
    badgeZh: '实验 3',
    badgeEn: 'Lab 3',
  },
  {
    id: 'state',
    titleZh: '5.3 承载checkpoint数据的抽象：State & StateBackend',
    titleEn: '5.3 State and StateBackend',
    anchor: '53-承载checkpoint数据的抽象state-statebackend',
    lab: 'state-checkpoint',
    badgeZh: '实验 3',
    badgeEn: 'Lab 3',
  },
]

export const labMeta: Record<LabId, { hash: string; titleZh: string; titleEn: string }> = {
  'graph-evolution': { hash: '#/lab/graph-evolution', titleZh: '四层执行图演进', titleEn: 'Graph evolution' },
  watermark: { hash: '#/lab/watermark', titleZh: 'Watermark 与窗口', titleEn: 'Watermark & windows' },
  'state-checkpoint': { hash: '#/lab/state-checkpoint', titleZh: 'KeyedState 与 Checkpoint', titleEn: 'KeyedState & checkpoint' },
}
