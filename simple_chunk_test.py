import asyncio
import os
import shutil
from lightrag import LightRAG
from lightrag.utils import EmbeddingFunc
from lightrag.kg.shared_storage import initialize_share_data, initialize_pipeline_status
import numpy as np

# 简单的模拟embedding函数
async def fake_embedding(texts: list[str]) -> np.ndarray:
    return np.random.random((len(texts), 512))

# 模拟LLM响应
async def fake_llm_model(
    prompt: str,
    max_tokens: int = 4000,
    response_format=None,
    **kwargs,
) -> str:
    # 检查是否是实体提取prompt
    if "entity" in prompt.lower() and "extract" in prompt.lower():
        return '''("entity"<|>"卫星"<|>"satellite"<|>"在轨运行的人造天体")
("entity"<|>"动量轮"<|>"component"<|>"姿态控制部件")
("entity"<|>"故障"<|>"fault"<|>"系统异常状况")
("relationship"<|>"卫星"<|>"动量轮"<|>"配备"<|>"卫星装备动量轮"<|>8)
("relationship"<|>"动量轮"<|>"故障"<|>"发生"<|>"动量轮出现故障"<|>9)'''
    else:
        return "No additional entities found."

async def test_simple():
    print("开始简单的chunk_index测试...")
    
    # 清理之前的测试数据
    test_dir = "./simple_test_storage"
    if os.path.exists(test_dir):
        shutil.rmtree(test_dir)
    
    try:
        # 初始化共享数据系统
        initialize_share_data()
        # 初始化pipeline status
        await initialize_pipeline_status()
        
        # 创建LightRAG实例
        rag = LightRAG(
            working_dir=test_dir,
            llm_model_func=fake_llm_model,
            embedding_func=EmbeddingFunc(
                embedding_dim=512,
                max_token_size=8192,
                func=fake_embedding,
            ),
            chunk_token_size=100,  # 很小的chunk size来测试多个chunk
        )
        
        # 测试短文档
        test_doc = "卫星系统包含多个部件。动量轮是重要的姿态控制设备。有时会发生故障需要处理。"
        
        print("插入测试文档...")
        await rag.ainsert(test_doc)
        
        print("检查节点的chunk_index...")
        all_labels = await rag.chunk_entity_relation_graph.get_all_labels()
        print(f"发现 {len(all_labels)} 个实体")
        
        # 检查前几个实体的chunk_index
        for label in all_labels[:3]:
            node_data = await rag.chunk_entity_relation_graph.get_node(label)
            if node_data:
                chunk_index = node_data.get("chunk_index", "未设置")
                print(f"实体: {label} -> chunk_index: {chunk_index}")
        
        print("测试成功完成！")
        
    except Exception as e:
        print(f"测试出错: {e}")
        import traceback
        traceback.print_exc()
    
    finally:
        try:
            await rag.finalize_storages()
        except:
            pass

if __name__ == "__main__":
    asyncio.run(test_simple()) 