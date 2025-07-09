# LightRAG MCP Server

LightRAG MCP Server 是一个Model Context Protocol (MCP) 服务器实现，它通过HTTP API调用与运行中的LightRAG服务器通信，将知识图谱构建和查询功能暴露为标准化的MCP工具和资源。

## 功能特性

### 工具 (Tools)

1. **insert_documents** - 通过API将文档插入LightRAG知识图谱
   - 参数: text (必需), description (可选)
   - 功能: 将文本文档通过HTTP API插入知识图谱进行实体和关系抽取

2. **query_knowledge_graph** - 通过API查询LightRAG知识图谱
   - 参数: query (必需), mode (可选)
   - 模式: local, global, hybrid, naive
   - 功能: 通过HTTP API查询知识图谱并返回结果

3. **get_server_status** - 获取LightRAG服务器状态
   - 功能: 通过API获取服务器健康状态和统计信息

### 资源 (Resources)

1. **lightrag://config** - LightRAG服务器配置信息
   - 通过API获取服务器配置信息

2. **lightrag://graph/status** - LightRAG服务器状态
   - 通过API获取服务器运行状态和统计信息

## 安装和设置

### 1. 安装依赖

```bash
pip install -r mcp/lightrag_mcp_requirements.txt
```

### 2. 启动LightRAG服务器

首先需要启动LightRAG服务器。请参考LightRAG文档启动服务器，默认运行在 `http://localhost:8020`。

### 3. 设置环境变量

```bash
export LIGHTRAG_SERVER_URL="http://localhost:8020"  # LightRAG服务器地址
export LIGHTRAG_API_KEY=""  # 可选，如果服务器需要认证
```

### 4. 测试服务器

```bash
python mcp/lightrag_mcp_test.py
```

### 5. 运行服务器

#### 直接运行
```bash
python mcp/lightrag_mcp_server.py
```

#### 在Claude Desktop中配置

将以下配置添加到Claude Desktop的配置文件中：

```json
{
  "mcpServers": {
    "lightrag": {
      "command": "python",
      "args": ["mcp/lightrag_mcp_server.py"],
      "env": {
        "LIGHTRAG_SERVER_URL": "http://localhost:8020",
        "LIGHTRAG_API_KEY": ""
      }
    }
  }
}
```

## 使用示例

### 1. 插入文档
```
使用insert_documents工具插入以下文档：
text: "人工智能是计算机科学的一个分支，致力于创建能够执行通常需要人类智能的任务的系统。"
description: "关于人工智能的基本定义"
```

### 2. 查询知识图谱
```
使用query_knowledge_graph工具查询：
query: "什么是人工智能？"
mode: "hybrid"
```

### 3. 获取服务器状态
```
使用get_server_status工具获取服务器状态信息
```

## 文件结构

- `mcp/lightrag_mcp_server.py` - 主要的MCP服务器实现
- `mcp/lightrag_mcp_requirements.txt` - Python依赖文件
- `mcp/lightrag_mcp_config.json` - Claude Desktop配置示例
- `mcp/LIGHTRAG_MCP_README.md` - 使用说明文档
- `mcp/lightrag_mcp_test.py` - 测试脚本

## 技术架构

### HTTP API集成
- 通过HTTP API与LightRAG服务器通信
- 支持多种查询模式（local, global, hybrid, naive）
- 异步HTTP请求处理

### MCP协议支持
- 实现标准的MCP工具和资源接口
- 支持stdio传输协议
- 提供结构化的错误处理

### 服务器通信
- 使用aiohttp进行异步HTTP请求
- 支持API密钥认证（可选）
- 自动服务器健康检查

## 故障排除

### 常见问题

1. **LightRAG服务器连接失败**
   - 确保LightRAG服务器正在运行并可访问
   - 检查LIGHTRAG_SERVER_URL环境变量是否正确设置

2. **API认证失败**
   - 如果服务器需要认证，确保设置了正确的LIGHTRAG_API_KEY

3. **依赖缺失**
   - 运行 `pip install -r mcp/lightrag_mcp_requirements.txt` 安装所有依赖

### 日志调试
服务器会输出详细的日志信息，可以通过日志查看运行状态和错误信息。

## 扩展功能

可以通过修改 `mcp/lightrag_mcp_server.py` 来添加更多工具，根据LightRAG服务器提供的API端点：

1. **删除文档** - 如果API支持，添加delete_document工具
2. **批量插入** - 添加批量文档插入功能
3. **高级查询** - 根据API文档添加更多查询参数
4. **统计信息** - 添加获取知识图谱统计信息的工具

## 许可证

本项目基于MIT许可证开源。 