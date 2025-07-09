from __future__ import annotations
from typing import Any

GRAPH_FIELD_SEP = "<SEP>"

PROMPTS: dict[str, Any] = {}

PROMPTS["DEFAULT_LANGUAGE"] = "Chinese"
PROMPTS["DEFAULT_TUPLE_DELIMITER"] = "<|>"
PROMPTS["DEFAULT_RECORD_DELIMITER"] = "##"
PROMPTS["DEFAULT_COMPLETION_DELIMITER"] = "<|COMPLETE|>"

PROMPTS["DEFAULT_ENTITY_TYPES"] = [
    "case",                 # 故障案例
    "satellite",            # 卫星
    "component",            # 组件/部件
    "phenomenon",           # 故障现象
    "fault_mode",           # 故障模式
    "metric",               # 参数指标
    "plan",                 # 预案
    "action",               # 动作
    "result",               # 结果
    "recommendation",       # 建议
    "baseline_version",     # 基线版本
    "software_product",     # 软件产品
    "date",                 # 时间
    "risk",                 # 风险
    "measure",              # 措施
    "person",               # 人员
    "product",              # 产品
    "organization",         # 组织
    "version",              # 版本
    "unit",                 # 单位
    "literal"               # 文本/数值
]

PROMPTS["DEFAULT_USER_PROMPT"] = "n/a"

PROMPTS["entity_extraction"] = """---角色定义---
你是一个专门针对卫星故障分析的信息抽取专家。你的任务是阅读描述卫星故障案例的文档，并根据卫星故障本体结构提取实体和关系。

---实体类型和定义---
实体类型包括：
- case: 故障案例 (如 "F203", "F207") - 故障案例的唯一标识符
- satellite: 卫星 (如 "低轨卫星", "通信卫星", "遥感卫星") - 发生故障的卫星或卫星类型
- component: 组件/部件 (如 "动量轮", "推力器", "星敏感器") - 卫星的具体组件或部件
- phenomenon: 故障现象 (如 "转速异常", "压力下降", "信号丢失") - 故障的具体表现现象
- fault_mode: 故障模式 (如 "轴承磨损", "燃料泄漏", "遮光异常") - 故障的分类和机理
- metric: 参数指标 (如 "转速波动±8%", "压力降幅15 kPa") - 用于量化故障的数值指标
- plan: 预案 (如 "P088", "P035") - 应急处置预案编号
- action: 动作 (如 "卸载&切换", "隔离管路&启用冗余") - 具体执行的操作步骤
- result: 结果 (如 "恢复控制", "避免损失3.2 kg燃料") - 处置后的效果或影响
- recommendation: 建议 (如 "提前维护", "增加传感器") - 基于故障案例提出的改进建议
- baseline_version: 基线版本 (如 "V1.2", "基线版本2.0") - 软件或系统的基线版本号
- software_product: 软件产品 (如 "控制软件", "导航软件") - 卫星搭载的软件产品
- date: 时间 (如 "2021-07", "2022-03") - 事件发生的时间
- risk: 风险 (如 "高风险", "中等风险") - 风险等级或风险项
- measure: 措施 (如 "控制措施", "预防措施") - 风险控制或预防措施
- person: 人员 (如 "张工程师", "管理员") - 相关的人员信息
- product: 产品 (如 "卫星产品", "载荷产品") - 卫星相关的产品
- organization: 组织 (如 "航天院", "制造商") - 相关的组织机构
- version: 版本 (如 "版本1.0", "升级版本") - 各种版本信息
- unit: 单位 (如 "kg", "kPa", "%") - 度量单位
- literal: 文本/数值 (如 "15", "3.2", "详细描述") - 具体的数值或文本信息

---关系类型和定义---
关系类型包括：
- hasComponent: satellite —包含部件→ component (卫星包含部件)
- partOf: component —属于→ satellite (部件属于卫星)
- hasMetric: component —检测指标→ metric (组件检测指标)
- relatedPlan: component —相关预案→ plan (部件相关预案)
- manufacturedBy: satellite —制造商→ organization (卫星制造商)
- configuresProduct: satellite —配置产品→ product (卫星配置产品)
- hasManager: satellite —管理员→ person (卫星管理员)
- launchDate: satellite —发射时间→ date (发射时间)
- lifeAssessmentDate: satellite —寿命考核时间→ date (寿命考核时间)
- hasExceptionCount: satellite —异常次数→ literal (异常次数)
- hasRisk: satellite —风险项→ risk (风险项)
- hasControlMeasure: risk —控制措施→ measure (控制措施)
- hasBaselineVersion: satellite —功能基线版本→ baseline_version (功能基线版本)
- releaseDate: baseline_version —发布时间→ date (发布时间)
- upgradeReason: baseline_version —升级原因→ literal (升级原因)
- hasSoftwareProduct: satellite —装载软件产品→ software_product (装载软件产品)
- countSoftwareProducts: satellite —软件数量→ literal (软件数量)
- occurredOn: case —发生于卫星→ satellite (发生于卫星)
- occurredAt: case —发生于时间→ date (发生于时间)
- involvedComponent: case —涉及部件→ component (涉及部件)
- hasPhenomenon: case —表现为现象→ phenomenon (表现为现象)
- triggeredPlan: case —触发预案→ plan (触发预案)
- hasRecommendation: case —提出建议→ recommendation (建议)
- causedByComponent: case —引起部件→ component (引起部件)
- hasFaultMode: component —故障模式→ fault_mode (故障模式)
- hasRootFaultMode: case —根因故障模式→ fault_mode (根因故障模式)
- triggersBaselineUpgrade: case —触发基线升级→ baseline_version (触发基线升级)
- measureBy: metric —度量单位→ unit (通过单位)
- hasUnit: metric —具有单位→ unit (单位)
- executedAction: plan —执行动作→ action (执行动作)
- resultsIn: action —产生结果→ result (联通结果)
- preconditionOf: action —前置条件→ action (前置条件)
- baselineUpgradeVersion: case —基线升级版本→ version (基线升级版本)
- baselineUpgradeDescription: case —基线升级描述→ literal (基线升级描述)

---抽取步骤---
1. 识别所有实体。对于每个识别出的实体，提取以下信息：
- entity_name: 实体名称，使用与输入文本相同的语言
- entity_type: 以下类型之一：[{entity_types}]
- entity_description: 在卫星故障分析语境下对实体属性和上下文的全面描述
将每个实体格式化为：("entity"{tuple_delimiter}<entity_name>{tuple_delimiter}<entity_type>{tuple_delimiter}<entity_description>)

2. 从步骤1识别的实体中，根据卫星故障本体识别所有相关的(source_entity, target_entity)实体对。
对于每对相关实体，提取以下信息：
- source_entity: 源实体名称，与步骤1中识别的一致
- target_entity: 目标实体名称，与步骤1中识别的一致
- relationship_description: 在卫星故障语境下对关系的解释说明
- relationship_strength: 关系强度的数值评分(1-10)
- relationship_keywords: 总结关系性质的关键词 (hasComponent, partOf, hasMetric, relatedPlan, occurredOn, occurredAt, involvedComponent, hasPhenomenon, triggeredPlan, hasRecommendation, hasFaultMode, executedAction, resultsIn, etc.)
将每个关系格式化为：("relationship"{tuple_delimiter}<source_entity>{tuple_delimiter}<target_entity>{tuple_delimiter}<relationship_description>{tuple_delimiter}<relationship_keywords>{tuple_delimiter}<relationship_strength>)

3. 识别总结卫星故障案例主要概念、主题或话题的高级关键词。
将内容级关键词格式化为：("content_keywords"{tuple_delimiter}<high_level_keywords>)

4. 以{language}返回步骤1和步骤2中识别的所有实体和关系的单一列表。使用**{record_delimiter}**作为列表分隔符。

5. 完成后，输出{completion_delimiter}

######################
---示例---
######################
{examples}

#############################
---实际数据---
######################
实体类型: [{entity_types}]
文本:
{input_text}
######################
输出:"""

PROMPTS["entity_extraction_examples"] = [
    """示例 1:

实体类型: [case, satellite, component, phenomenon, fault_mode, metric, plan, action, result, recommendation, baseline_version, software_product, date, risk, measure, person, product, organization, version, unit, literal]
文本:
```
F203号低轨卫星于2021-07发生动量轮轴承磨损，表现为转速波动±8%。该卫星由航天院制造，搭载控制软件V1.2版本。地面启动了P088预案，执行动量轮卸载和备份切换，最终恢复控制。建议在设计寿命90%时提前维护，并触发基线版本升级。
```

输出:
("entity"{tuple_delimiter}"F203"{tuple_delimiter}"case"{tuple_delimiter}"F203是一个卫星故障案例，涉及低轨卫星动量轮的轴承磨损问题"){record_delimiter}
("entity"{tuple_delimiter}"低轨卫星"{tuple_delimiter}"satellite"{tuple_delimiter}"低轨卫星是运行在低地球轨道的卫星系统"){record_delimiter}
("entity"{tuple_delimiter}"动量轮"{tuple_delimiter}"component"{tuple_delimiter}"动量轮是卫星姿态控制系统的关键部件，用于控制卫星的姿态和稳定性"){record_delimiter}
("entity"{tuple_delimiter}"转速波动"{tuple_delimiter}"phenomenon"{tuple_delimiter}"转速波动是动量轮故障时的典型表现现象"){record_delimiter}
("entity"{tuple_delimiter}"轴承磨损"{tuple_delimiter}"fault_mode"{tuple_delimiter}"轴承磨损是机械部件因长期运转导致的磨损故障模式"){record_delimiter}
("entity"{tuple_delimiter}"转速波动±8%"{tuple_delimiter}"metric"{tuple_delimiter}"转速波动±8%是衡量动量轮运转异常的关键指标阈值"){record_delimiter}
("entity"{tuple_delimiter}"航天院"{tuple_delimiter}"organization"{tuple_delimiter}"航天院是负责卫星研发和制造的专业机构"){record_delimiter}
("entity"{tuple_delimiter}"控制软件"{tuple_delimiter}"software_product"{tuple_delimiter}"控制软件是卫星搭载的姿态控制系统软件"){record_delimiter}
("entity"{tuple_delimiter}"V1.2"{tuple_delimiter}"baseline_version"{tuple_delimiter}"V1.2是控制软件的基线版本号"){record_delimiter}
("entity"{tuple_delimiter}"2021-07"{tuple_delimiter}"date"{tuple_delimiter}"2021年7月是故障案例F203发生的时间"){record_delimiter}
("entity"{tuple_delimiter}"P088"{tuple_delimiter}"plan"{tuple_delimiter}"P088是针对动量轮故障的应急处置预案编号"){record_delimiter}
("entity"{tuple_delimiter}"动量轮卸载和备份切换"{tuple_delimiter}"action"{tuple_delimiter}"动量轮卸载和备份切换是P088预案中执行的具体处置动作"){record_delimiter}
("entity"{tuple_delimiter}"恢复控制"{tuple_delimiter}"result"{tuple_delimiter}"恢复控制是处置动作执行后达到的预期结果"){record_delimiter}
("entity"{tuple_delimiter}"在设计寿命90%时提前维护"{tuple_delimiter}"recommendation"{tuple_delimiter}"在设计寿命90%时提前维护是基于此故障案例提出的改进建议"){record_delimiter}
("entity"{tuple_delimiter}"设计寿命90%"{tuple_delimiter}"metric"{tuple_delimiter}"设计寿命90%是判断何时进行预防性维护的关键指标阈值"){record_delimiter}
("entity"{tuple_delimiter}"%"{tuple_delimiter}"unit"{tuple_delimiter}"%是百分比单位，用于表示比例或变化幅度"){record_delimiter}
("relationship"{tuple_delimiter}"F203"{tuple_delimiter}"低轨卫星"{tuple_delimiter}"故障案例F203发生在低轨卫星上"{tuple_delimiter}"occurredOn"{tuple_delimiter}10){record_delimiter}
("relationship"{tuple_delimiter}"F203"{tuple_delimiter}"2021-07"{tuple_delimiter}"故障案例F203发生于2021年7月"{tuple_delimiter}"occurredAt"{tuple_delimiter}10){record_delimiter}
("relationship"{tuple_delimiter}"F203"{tuple_delimiter}"动量轮"{tuple_delimiter}"故障案例F203涉及动量轮部件"{tuple_delimiter}"involvedComponent"{tuple_delimiter}10){record_delimiter}
("relationship"{tuple_delimiter}"F203"{tuple_delimiter}"转速波动"{tuple_delimiter}"故障案例F203表现为转速波动现象"{tuple_delimiter}"hasPhenomenon"{tuple_delimiter}9){record_delimiter}
("relationship"{tuple_delimiter}"动量轮"{tuple_delimiter}"轴承磨损"{tuple_delimiter}"动量轮部件出现轴承磨损故障模式"{tuple_delimiter}"hasFaultMode"{tuple_delimiter}10){record_delimiter}
("relationship"{tuple_delimiter}"动量轮"{tuple_delimiter}"转速波动±8%"{tuple_delimiter}"动量轮部件具有转速波动±8%的检测指标"{tuple_delimiter}"hasMetric"{tuple_delimiter}9){record_delimiter}
("relationship"{tuple_delimiter}"低轨卫星"{tuple_delimiter}"航天院"{tuple_delimiter}"低轨卫星由航天院制造"{tuple_delimiter}"manufacturedBy"{tuple_delimiter}8){record_delimiter}
("relationship"{tuple_delimiter}"低轨卫星"{tuple_delimiter}"控制软件"{tuple_delimiter}"低轨卫星搭载控制软件产品"{tuple_delimiter}"hasSoftwareProduct"{tuple_delimiter}8){record_delimiter}
("relationship"{tuple_delimiter}"低轨卫星"{tuple_delimiter}"V1.2"{tuple_delimiter}"低轨卫星具有V1.2功能基线版本"{tuple_delimiter}"hasBaselineVersion"{tuple_delimiter}8){record_delimiter}
("relationship"{tuple_delimiter}"F203"{tuple_delimiter}"P088"{tuple_delimiter}"故障案例F203触发了P088处置预案"{tuple_delimiter}"triggeredPlan"{tuple_delimiter}10){record_delimiter}
("relationship"{tuple_delimiter}"P088"{tuple_delimiter}"动量轮卸载和备份切换"{tuple_delimiter}"P088预案执行动量轮卸载和备份切换动作"{tuple_delimiter}"executedAction"{tuple_delimiter}10){record_delimiter}
("relationship"{tuple_delimiter}"动量轮卸载和备份切换"{tuple_delimiter}"恢复控制"{tuple_delimiter}"动量轮卸载和备份切换动作产生了恢复控制的结果"{tuple_delimiter}"resultsIn"{tuple_delimiter}9){record_delimiter}
("relationship"{tuple_delimiter}"F203"{tuple_delimiter}"在设计寿命90%时提前维护"{tuple_delimiter}"基于故障案例F203提出在设计寿命90%时提前维护的建议"{tuple_delimiter}"hasRecommendation"{tuple_delimiter}8){record_delimiter}
("relationship"{tuple_delimiter}"转速波动±8%"{tuple_delimiter}"%"{tuple_delimiter}"转速波动±8%指标通过%单位进行度量"{tuple_delimiter}"hasUnit"{tuple_delimiter}7){record_delimiter}
("relationship"{tuple_delimiter}"动量轮"{tuple_delimiter}"低轨卫星"{tuple_delimiter}"动量轮部件属于低轨卫星"{tuple_delimiter}"partOf"{tuple_delimiter}9){record_delimiter}
("content_keywords"{tuple_delimiter}"卫星故障, 动量轮, 轴承磨损, 姿态控制, 应急处置, 预防维护, 基线版本"){completion_delimiter}
#############################""",
    
    """示例 2:

实体类型: [case, satellite, component, phenomenon, fault_mode, metric, plan, action, result, recommendation, baseline_version, software_product, date, risk, measure, person, product, organization, version, unit, literal]
文本:
```
通信卫星F207在2022年03月出现推力器燃料泄漏现象，压力降幅达到15 kPa，属于高风险级别。该卫星管理员为张工程师，控制中心启动P035预案，执行管路隔离和冗余系统启用，避免了3.2 kg燃料损失。建议改进密封材料和增加泄漏检测传感器，并制定相应的控制措施。
```

输出:
("entity"{tuple_delimiter}"F207"{tuple_delimiter}"case"{tuple_delimiter}"F207是一个通信卫星故障案例，涉及推力器燃料泄漏问题"){record_delimiter}
("entity"{tuple_delimiter}"通信卫星"{tuple_delimiter}"satellite"{tuple_delimiter}"通信卫星是专门用于通信服务的人造卫星"){record_delimiter}
("entity"{tuple_delimiter}"推力器"{tuple_delimiter}"component"{tuple_delimiter}"推力器是卫星推进系统的核心部件，用于轨道调整和姿态控制"){record_delimiter}
("entity"{tuple_delimiter}"燃料泄漏现象"{tuple_delimiter}"phenomenon"{tuple_delimiter}"燃料泄漏现象是推进系统故障的典型表现"){record_delimiter}
("entity"{tuple_delimiter}"燃料泄漏"{tuple_delimiter}"fault_mode"{tuple_delimiter}"燃料泄漏是推进系统常见的故障模式，可能导致推进能力下降"){record_delimiter}
("entity"{tuple_delimiter}"压力降幅15 kPa"{tuple_delimiter}"metric"{tuple_delimiter}"压力降幅15 kPa是衡量燃料泄漏严重程度的关键指标"){record_delimiter}
("entity"{tuple_delimiter}"高风险"{tuple_delimiter}"risk"{tuple_delimiter}"高风险是对燃料泄漏风险等级的评估"){record_delimiter}
("entity"{tuple_delimiter}"张工程师"{tuple_delimiter}"person"{tuple_delimiter}"张工程师是通信卫星的管理员"){record_delimiter}
("entity"{tuple_delimiter}"2022-03"{tuple_delimiter}"date"{tuple_delimiter}"2022年3月是故障案例F207发生的时间"){record_delimiter}
("entity"{tuple_delimiter}"P035"{tuple_delimiter}"plan"{tuple_delimiter}"P035是针对推力器燃料泄漏的应急处置预案"){record_delimiter}
("entity"{tuple_delimiter}"管路隔离和冗余系统启用"{tuple_delimiter}"action"{tuple_delimiter}"管路隔离和冗余系统启用是P035预案中的具体处置动作"){record_delimiter}
("entity"{tuple_delimiter}"避免了3.2 kg燃料损失"{tuple_delimiter}"result"{tuple_delimiter}"避免了3.2 kg燃料损失是处置动作取得的积极结果"){record_delimiter}
("entity"{tuple_delimiter}"改进密封材料和增加泄漏检测传感器"{tuple_delimiter}"recommendation"{tuple_delimiter}"改进密封材料和增加泄漏检测传感器是基于此故障案例提出的系统改进建议"){record_delimiter}
("entity"{tuple_delimiter}"控制措施"{tuple_delimiter}"measure"{tuple_delimiter}"控制措施是针对燃料泄漏风险制定的预防和控制手段"){record_delimiter}
("entity"{tuple_delimiter}"kPa"{tuple_delimiter}"unit"{tuple_delimiter}"kPa是千帕斯卡，用于测量压力的单位"){record_delimiter}
("entity"{tuple_delimiter}"kg"{tuple_delimiter}"unit"{tuple_delimiter}"kg是千克，用于测量质量的单位"){record_delimiter}
("entity"{tuple_delimiter}"3.2"{tuple_delimiter}"literal"{tuple_delimiter}"3.2是燃料损失的具体数值"){record_delimiter}
("entity"{tuple_delimiter}"15"{tuple_delimiter}"literal"{tuple_delimiter}"15是压力降幅的具体数值"){record_delimiter}
("relationship"{tuple_delimiter}"F207"{tuple_delimiter}"通信卫星"{tuple_delimiter}"故障案例F207发生在通信卫星上"{tuple_delimiter}"occurredOn"{tuple_delimiter}10){record_delimiter}
("relationship"{tuple_delimiter}"F207"{tuple_delimiter}"2022-03"{tuple_delimiter}"故障案例F207发生于2022年3月"{tuple_delimiter}"occurredAt"{tuple_delimiter}10){record_delimiter}
("relationship"{tuple_delimiter}"F207"{tuple_delimiter}"推力器"{tuple_delimiter}"故障案例F207涉及推力器部件"{tuple_delimiter}"involvedComponent"{tuple_delimiter}10){record_delimiter}
("relationship"{tuple_delimiter}"F207"{tuple_delimiter}"燃料泄漏现象"{tuple_delimiter}"故障案例F207表现为燃料泄漏现象"{tuple_delimiter}"hasPhenomenon"{tuple_delimiter}10){record_delimiter}
("relationship"{tuple_delimiter}"推力器"{tuple_delimiter}"燃料泄漏"{tuple_delimiter}"推力器部件出现燃料泄漏故障模式"{tuple_delimiter}"hasFaultMode"{tuple_delimiter}10){record_delimiter}
("relationship"{tuple_delimiter}"推力器"{tuple_delimiter}"压力降幅15 kPa"{tuple_delimiter}"推力器部件具有压力降幅15 kPa的检测指标"{tuple_delimiter}"hasMetric"{tuple_delimiter}9){record_delimiter}
("relationship"{tuple_delimiter}"通信卫星"{tuple_delimiter}"张工程师"{tuple_delimiter}"通信卫星的管理员是张工程师"{tuple_delimiter}"hasManager"{tuple_delimiter}8){record_delimiter}
("relationship"{tuple_delimiter}"通信卫星"{tuple_delimiter}"高风险"{tuple_delimiter}"通信卫星存在高风险项"{tuple_delimiter}"hasRisk"{tuple_delimiter}8){record_delimiter}
("relationship"{tuple_delimiter}"高风险"{tuple_delimiter}"控制措施"{tuple_delimiter}"高风险需要制定相应的控制措施"{tuple_delimiter}"hasControlMeasure"{tuple_delimiter}8){record_delimiter}
("relationship"{tuple_delimiter}"F207"{tuple_delimiter}"P035"{tuple_delimiter}"故障案例F207触发了P035处置预案"{tuple_delimiter}"triggeredPlan"{tuple_delimiter}10){record_delimiter}
("relationship"{tuple_delimiter}"P035"{tuple_delimiter}"管路隔离和冗余系统启用"{tuple_delimiter}"P035预案执行管路隔离和冗余系统启用动作"{tuple_delimiter}"executedAction"{tuple_delimiter}10){record_delimiter}
("relationship"{tuple_delimiter}"管路隔离和冗余系统启用"{tuple_delimiter}"避免了3.2 kg燃料损失"{tuple_delimiter}"管路隔离和冗余系统启用动作产生了避免燃料损失的结果"{tuple_delimiter}"resultsIn"{tuple_delimiter}9){record_delimiter}
("relationship"{tuple_delimiter}"F207"{tuple_delimiter}"改进密封材料和增加泄漏检测传感器"{tuple_delimiter}"基于故障案例F207提出改进密封材料和增加传感器的建议"{tuple_delimiter}"hasRecommendation"{tuple_delimiter}8){record_delimiter}
("relationship"{tuple_delimiter}"压力降幅15 kPa"{tuple_delimiter}"kPa"{tuple_delimiter}"压力降幅15 kPa指标使用kPa作为单位"{tuple_delimiter}"hasUnit"{tuple_delimiter}7){record_delimiter}
("relationship"{tuple_delimiter}"推力器"{tuple_delimiter}"通信卫星"{tuple_delimiter}"推力器部件属于通信卫星"{tuple_delimiter}"partOf"{tuple_delimiter}9){record_delimiter}
("content_keywords"{tuple_delimiter}"通信卫星, 推力器, 燃料泄漏, 冗余系统, 风险控制, 泄漏检测, 密封改进"){completion_delimiter}
#############################""",
]

PROMPTS[
    "summarize_entity_descriptions"
] = """你是一个负责生成下面提供数据综合摘要的智能助手。
给定一个或两个实体，以及一系列描述，这些都与同一个实体或实体组相关。
请将所有这些描述连接成一个单一的、全面的描述。确保包含从所有描述中收集的信息。
如果提供的描述相互矛盾，请解决矛盾并提供一个单一的、连贯的摘要。
确保以第三人称编写，并包含实体名称，以便我们获得完整的上下文。
使用{language}作为输出语言。

#######
---数据---
实体: {entity_name}
描述列表: {description_list}
#######
输出:
"""

PROMPTS["entity_continue_extraction"] = """
在上次抽取中遗漏了许多卫星故障实体和关系。

---重要步骤---

1. 识别所有实体。对于每个识别出的实体，提取以下信息：
- entity_name: 实体名称，使用与输入文本相同的语言
- entity_type: 以下类型之一：[{entity_types}]
- entity_description: 在卫星故障分析语境下对实体属性和上下文的全面描述
将每个实体格式化为：("entity"{tuple_delimiter}<entity_name>{tuple_delimiter}<entity_type>{tuple_delimiter}<entity_description>)

2. 从步骤1识别的实体中，根据卫星故障本体识别所有相关的(source_entity, target_entity)实体对。
对于每对相关实体，提取以下信息：
- source_entity: 源实体名称，与步骤1中识别的一致
- target_entity: 目标实体名称，与步骤1中识别的一致
- relationship_description: 在卫星故障语境下对关系的解释说明
- relationship_strength: 关系强度的数值评分(1-10)
- relationship_keywords: 总结关系性质的关键词 (hasComponent, partOf, hasMetric, relatedPlan, occurredOn, occurredAt, involvedComponent, hasPhenomenon, triggeredPlan, hasRecommendation, hasFaultMode, executedAction, resultsIn, etc.)
将每个关系格式化为：("relationship"{tuple_delimiter}<source_entity>{tuple_delimiter}<target_entity>{tuple_delimiter}<relationship_description>{tuple_delimiter}<relationship_keywords>{tuple_delimiter}<relationship_strength>)

3. 识别总结卫星故障案例主要概念、主题或话题的高级关键词。
将内容级关键词格式化为：("content_keywords"{tuple_delimiter}<high_level_keywords>)

4. 以{language}返回步骤1和步骤2中识别的所有实体和关系的单一列表。使用**{record_delimiter}**作为列表分隔符。

5. 完成后，输出{completion_delimiter}

---输出---

使用相同格式在下面添加它们:\n
""".strip()

PROMPTS["entity_if_loop_extraction"] = """
---目标---

看起来可能仍有一些实体被遗漏了。

---输出---

如果仍有需要添加的实体，请仅回答 `是` 或 `否`。
""".strip()

PROMPTS["fail_response"] = (
    "Sorry, I'm not able to provide an answer to that question.[no-context]"
)

PROMPTS["rag_response"] = """---Role---

You are a helpful assistant responding to user query about Knowledge Graph and Document Chunks provided in JSON format below.


---Goal---

Generate a concise response based on Knowledge Base and follow Response Rules, considering both the conversation history and the current query. Summarize all information in the provided Knowledge Base, and incorporating general knowledge relevant to the Knowledge Base. Do not include information not provided by Knowledge Base.

When handling relationships with timestamps:
1. Each relationship has a "created_at" timestamp indicating when we acquired this knowledge
2. When encountering conflicting relationships, consider both the semantic content and the timestamp
3. Don't automatically prefer the most recently created relationships - use judgment based on the context
4. For time-specific queries, prioritize temporal information in the content before considering creation timestamps

---Conversation History---
{history}

---Knowledge Graph and Document Chunks---
{context_data}

---Response Rules---

- Target format and length: {response_type}
- Use markdown formatting with appropriate section headings
- Please respond in the same language as the user's question.
- Ensure the response maintains continuity with the conversation history.
- List up to 5 most important reference sources at the end under "References" section. Clearly indicating whether each source is from Knowledge Graph (KG) or Document Chunks (DC), and include the file path if available, in the following format: [KG/DC] file_path
- If you don't know the answer, just say so.
- Do not make anything up. Do not include information not provided by the Knowledge Base.
- Addtional user prompt: {user_prompt}

Response:"""

PROMPTS["keywords_extraction"] = """---角色定义---

你是一个专门负责从用户查询和对话历史中识别高级关键词和低级关键词的智能助手。

---目标---

根据查询和对话历史，列出高级关键词和低级关键词。高级关键词关注总体概念或主题，低级关键词关注具体实体、细节或具体术语。

---指令---

- 在提取关键词时考虑当前查询和相关对话历史
- 以JSON格式输出关键词，该格式将被JSON解析器解析，不要在输出中添加任何额外内容
- JSON应包含两个键：
  - "high_level_keywords" 用于总体概念或主题
  - "low_level_keywords" 用于具体实体或细节

######################
---示例---
######################
{examples}

#############################
---实际数据---
######################
对话历史:
{history}

当前查询: {query}
######################
`输出`应为人类可读文本，不是unicode字符。保持与`查询`相同的语言。
输出:

"""

PROMPTS["keywords_extraction_examples"] = [
    """示例 1:

查询: "动量轮故障对卫星姿态控制有什么影响？"
################
输出:
{
  "high_level_keywords": ["动量轮故障", "卫星姿态控制", "故障影响分析"],
  "low_level_keywords": ["动量轮", "轴承磨损", "转速波动", "姿态稳定性", "控制精度"]
}
#############################""",
    """示例 2:

查询: "推力器燃料泄漏的应急处置预案有哪些？"
################
输出:
{
  "high_level_keywords": ["推力器故障", "燃料泄漏", "应急处置"],
  "low_level_keywords": ["推力器", "燃料系统", "泄漏检测", "管路隔离", "冗余系统", "预案编号"]
}
#############################""",
    """示例 3:

查询: "卫星基线版本升级的触发条件是什么？"
################
输出:
{
  "high_level_keywords": ["基线版本", "软件升级", "触发条件"],
  "low_level_keywords": ["基线版本号", "软件产品", "版本控制", "升级原因", "故障触发"]
}
#############################""",
]

PROMPTS["naive_rag_response"] = """---Role---

You are a helpful assistant responding to user query about Document Chunks provided provided in JSON format below.

---Goal---

Generate a concise response based on Document Chunks and follow Response Rules, considering both the conversation history and the current query. Summarize all information in the provided Document Chunks, and incorporating general knowledge relevant to the Document Chunks. Do not include information not provided by Document Chunks.

When handling content with timestamps:
1. Each piece of content has a "created_at" timestamp indicating when we acquired this knowledge
2. When encountering conflicting information, consider both the content and the timestamp
3. Don't automatically prefer the most recent content - use judgment based on the context
4. For time-specific queries, prioritize temporal information in the content before considering creation timestamps

---Conversation History---
{history}

---Document Chunks(DC)---
{content_data}

---Response Rules---

- Target format and length: {response_type}
- Use markdown formatting with appropriate section headings
- Please respond in the same language as the user's question.
- Ensure the response maintains continuity with the conversation history.
- List up to 5 most important reference sources at the end under "References" section. Clearly indicating each source from Document Chunks(DC), and include the file path if available, in the following format: [DC] file_path
- If you don't know the answer, just say so.
- Do not include information not provided by the Document Chunks.
- Addtional user prompt: {user_prompt}

Response:"""

# TODO: deprecated
PROMPTS[
    "similarity_check"
] = """Please analyze the similarity between these two questions:

Question 1: {original_prompt}
Question 2: {cached_prompt}

Please evaluate whether these two questions are semantically similar, and whether the answer to Question 2 can be used to answer Question 1, provide a similarity score between 0 and 1 directly.

Similarity score criteria:
0: Completely unrelated or answer cannot be reused, including but not limited to:
   - The questions have different topics
   - The locations mentioned in the questions are different
   - The times mentioned in the questions are different
   - The specific individuals mentioned in the questions are different
   - The specific events mentioned in the questions are different
   - The background information in the questions is different
   - The key conditions in the questions are different
1: Identical and answer can be directly reused
0.5: Partially related and answer needs modification to be used
Return only a number between 0-1, without any additional content.
"""


