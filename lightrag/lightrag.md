我来分析 `LightRAG` 类中的工具函数，按功能分类列出：

## 🛠️ LightRAG 类工具函数分类

### 1. **📚 文档管理函数**

#### 📝 **文档插入相关**
- `insert()` - 同步插入文档
- `ainsert()` - 异步插入文档  
- `insert_custom_chunks()` - 插入自定义文本块（已废弃）
- `ainsert_custom_chunks()` - 异步插入自定义文本块（已废弃）
- `insert_custom_kg()` - 插入自定义知识图谱
- `ainsert_custom_kg()` - 异步插入自定义知识图谱

#### 📊 **文档状态管理**
- `get_processing_status()` - 获取文档处理状态统计
- `get_docs_by_status()` - 根据状态获取文档
- `aget_docs_by_ids()` - 根据ID获取文档状态

#### 🗑️ **文档删除（已标记废弃）**
- `adelete_by_doc_id()` - 异步删除文档及相关数据

### 2. **🔍 查询相关函数**

#### 🎯 **核心查询**
- `query()` - 同步查询
- `aquery()` - 异步查询
- `query_with_separate_keyword_extraction()` - 带关键词提取的查询（已废弃）
- `aquery_with_separate_keyword_extraction()` - 异步版本（已废弃）

#### 🧹 **缓存管理**
- `clear_cache()` - 清除缓存（同步）
- `aclear_cache()` - 清除缓存（异步）

### 3. **🌐 知识图谱操作函数**

#### 📈 **图谱信息获取**
- `get_graph_labels()` - 获取图谱标签
- `get_knowledge_graph()` - 获取知识图谱

#### 👤 **实体操作**
- `get_entity_info()` - 获取实体详细信息
- `create_entity()` - 创建新实体（同步）
- `acreate_entity()` - 创建新实体（异步）
- `edit_entity()` - 编辑实体（同步）
- `aedit_entity()` - 编辑实体（异步）
- `delete_by_entity()` - 删除实体（同步）
- `adelete_by_entity()` - 删除实体（异步）
- `merge_entities()` - 合并实体（同步）
- `amerge_entities()` - 合并实体（异步）

#### 🔗 **关系操作**
- `get_relation_info()` - 获取关系详细信息
- `create_relation()` - 创建新关系（同步）
- `acreate_relation()` - 创建新关系（异步）
- `edit_relation()` - 编辑关系（同步）
- `aedit_relation()` - 编辑关系（异步）
- `delete_by_relation()` - 删除关系（同步）
- `adelete_by_relation()` - 删除关系（异步）

### 4. **💾 存储管理函数**

#### 🏗️ **存储初始化**
- `initialize_storages()` - 初始化所有存储
- `finalize_storages()` - 终结存储

#### 🔧 **内部辅助函数**
- `_get_storage_class()` - 获取存储类
- `_run_async_safely()` - 安全执行异步函数

### 5. **⚙️ 数据处理管道函数**

#### 🔄 **文档处理管道**
- `apipeline_enqueue_documents()` - 文档入队处理
- `apipeline_process_enqueue_documents()` - 处理队列中的文档

#### 🔗 **内部处理**
- `_process_entity_relation_graph()` - 处理实体关系图
- `_insert_done()` - 插入完成回调
- `_query_done()` - 查询完成回调

### 6. **📤 数据导出函数**

#### 💼 **数据导出**
- `export_data()` - 导出数据（同步）
- `aexport_data()` - 导出数据（异步）

### 7. **🔧 特殊方法（魔术方法）**

#### 🏗️ **生命周期管理**
- `__post_init__()` - 初始化后处理
- `__del__()` - 析构函数

## 📊 **函数数量统计**

```python
总计函数数量：约 45+ 个工具函数

按类型分布：
- 文档管理：8 个
- 查询相关：4 个  
- 知识图谱：14 个
- 存储管理：4 个
- 数据处理：6 个
- 数据导出：2 个
- 特殊方法：2 个
- 内部辅助：5+ 个
```

## 🎯 **核心工作流函数**

最常用的核心函数包括：

1. **📝 数据输入**: `insert()` / `ainsert()`
2. **🔍 数据查询**: `query()` / `aquery()`  
3. **📈 图谱操作**: `get_knowledge_graph()`, `get_entity_info()`
4. **🔧 实体管理**: `create_entity()`, `edit_entity()`, `merge_entities()`
5. **💾 存储管理**: `initialize_storages()`, `finalize_storages()`

这个类设计非常完整，涵盖了RAG系统的完整生命周期：从文档输入、处理、存储，到查询、知识图谱操作，再到数据导出等各个环节！