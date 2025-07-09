import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from '@/components/ui/AlertDialog'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { toast } from 'sonner'
import { useGraphStore } from '@/stores/graph'
import useLightragGraph from '@/hooks/useLightragGraph'
import EditablePropertyRow from './EditablePropertyRow'
import Text from '@/components/ui/Text'
import { createEntity, createRelation, checkEntityNameExists } from '@/api/lightrag'
import { useSettingsStore } from '@/stores/settings'
import { GitBranchPlus, User, Link } from 'lucide-react'

interface CreateNodeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sourceNodeId: string
}

export function CreateNodeDialog({ open, onOpenChange, sourceNodeId }: CreateNodeDialogProps) {
  const { t } = useTranslation()
  const { getNode } = useLightragGraph()
  const [entityName, setEntityName] = useState('')
  const [entityType, setEntityType] = useState('')
  const [entityDescription, setEntityDescription] = useState('')
  const [relationDescription, setRelationDescription] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [showAllRelationships, setShowAllRelationships] = useState(false)

  // 获取源节点信息
  const sourceNode = getNode(sourceNodeId)
  const sourceNodeName = sourceNode?.properties?.entity_id || sourceNode?.id || sourceNodeId
  
  // 处理源节点属性，类似PropertiesView中的refineNodeProperties
  const getSourceNodeInfo = () => {
    if (!sourceNode) return null
    
    const state = useGraphStore.getState()
    const relationships = []

    if (state.sigmaGraph && state.rawGraph) {
      try {
        if (state.sigmaGraph.hasNode(sourceNode.id)) {
          const edges = state.sigmaGraph.edges(sourceNode.id)

          for (const edgeId of edges) {
            if (!state.sigmaGraph.hasEdge(edgeId)) continue

            const edge = state.rawGraph.getEdge(edgeId, true)
            if (edge) {
              const isTarget = sourceNode.id === edge.source
              const neighbourId = isTarget ? edge.target : edge.source

              if (!state.sigmaGraph.hasNode(neighbourId)) continue

              const neighbour = state.rawGraph.getNode(neighbourId)
              if (neighbour) {
                relationships.push({
                  type: 'Neighbour',
                  id: neighbourId,
                  label: neighbour.properties['entity_id'] ? neighbour.properties['entity_id'] : neighbour.labels.join(', ')
                })
              }
            }
          }
        }
      } catch (error) {
        console.error('Error getting source node relationships:', error)
      }
    }

    return {
      ...sourceNode,
      relationships
    }
  }

  const handleCreate = async () => {
    if (!entityName.trim()) {
      toast.error(t('graphPanel.createNode.entityNameRequired'))
      return
    }

    setIsCreating(true)
    
    try {
      // 检查实体名称是否已存在
      const exists = await checkEntityNameExists(entityName)
      if (exists) {
        toast.error('节点名称已存在，请使用不同的名称')
        return
      }

      // 1. 创建新实体
      const entityData: Record<string, any> = {
        entity_type: entityType || 'Custom',
        description: entityDescription || '',
      }

      const createEntityResult = await createEntity({
        entity_name: entityName,
        entity_data: entityData
      })

      if (createEntityResult.status !== 'success') {
        throw new Error(createEntityResult.message || '创建节点失败')
      }

      // 2. 如果提供了关系描述，创建与源节点的关系
      if (relationDescription.trim()) {
        const relationData: Record<string, any> = {
          description: relationDescription,
          weight: 1.0
        }

        const createRelationResult = await createRelation({
          source_id: sourceNodeId,
          target_id: entityName,
          relation_data: relationData
        })

        if (createRelationResult.status !== 'success') {
          console.warn('节点创建成功，但关系创建失败:', createRelationResult.message)
          toast.success('节点创建成功，但关系创建失败。图谱正在刷新...')
        } else {
          toast.success('节点和关系创建成功！图谱正在刷新...')
        }
      } else {
        toast.success('节点创建成功！图谱正在刷新...')
      }

      // 3. 刷新图数据 - 重新获取当前查询标签的图数据
      const graphStore = useGraphStore.getState()
      const settingsStore = useSettingsStore.getState()
      
      // 重置图数据获取标志，强制重新获取数据
      graphStore.setGraphDataFetchAttempted(false)
      graphStore.reset() // 清除当前图数据
      
      // 触发重新获取数据
      graphStore.incrementGraphDataVersion()
      
      // 如果有查询标签，可以考虑重新设置来触发刷新
      const currentLabel = settingsStore.queryLabel
      if (currentLabel) {
        // 先清空再设置，强制触发数据重新获取
        settingsStore.setQueryLabel('')
        setTimeout(() => {
          settingsStore.setQueryLabel(currentLabel)
        }, 100)
      }
      
      // 关闭对话框
      onOpenChange(false)
      
      // 重置表单
      setEntityName('')
      setEntityType('')
      setEntityDescription('')
      setRelationDescription('')
      setShowAllRelationships(false)
    } catch (error) {
      console.error('Error creating node:', error)
      toast.error(t('graphPanel.createNode.error') + ': ' + (error as Error).message)
    } finally {
      setIsCreating(false)
    }
  }

  const handleCancel = () => {
    // 重置表单
    setEntityName('')
    setEntityType('')
    setEntityDescription('')
    setRelationDescription('')
    setShowAllRelationships(false)
    onOpenChange(false)
  }

  // 源节点详细信息组件
  const SourceNodeDetails = () => {
    const sourceNodeInfo = getSourceNodeInfo()
    if (!sourceNodeInfo) {
      return <div className="text-gray-500 text-sm">无法获取源节点信息</div>
    }

    return (
      <div className="space-y-4">
        {/* 节点基本信息 */}
        <div className="bg-white border border-gray-200 rounded-md p-3">
          <div className="flex items-center gap-2 mb-2">
            <User size={16} className="text-blue-600" />
            <span className="text-sm font-medium text-gray-800">
              {t('graphPanel.propertiesView.node.title')}
            </span>
          </div>
          <div className="text-xs text-gray-600">
            <div className="flex items-center gap-1">
              <span className="font-medium">ID:</span>
              <Text
                text={sourceNodeInfo.id}
                tooltip={sourceNodeInfo.id}
                className="truncate max-w-[150px]"
              />
            </div>
            {sourceNodeInfo.labels && sourceNodeInfo.labels.length > 0 && (
              <div className="flex items-center gap-1 mt-1">
                <span className="font-medium">Labels:</span>
                <Text
                  text={sourceNodeInfo.labels.join(', ')}
                  tooltip={sourceNodeInfo.labels.join(', ')}
                  className="truncate max-w-[150px]"
                />
              </div>
            )}
          </div>
        </div>

        {/* 节点属性 */}
        <div className="bg-white border border-gray-200 rounded-md p-3">
          <div className="flex items-center gap-2 mb-2">
            <GitBranchPlus size={16} className="text-green-600" />
            <span className="text-sm font-medium text-gray-800">
              {t('graphPanel.propertiesView.node.properties')}
            </span>
          </div>
          <div className="space-y-1">
            {Object.entries(sourceNodeInfo.properties).map(([key, value]) => (
              <div key={key} className="text-xs">
                <EditablePropertyRow
                  name={key}
                  value={value as string}
                  nodeId={sourceNodeInfo.id}
                  entityId={sourceNodeInfo.id}
                  entityType="node"
                  isEditable={false}
                />
              </div>
            ))}
          </div>
        </div>

        {/* 关系信息 */}
        {sourceNodeInfo.relationships && sourceNodeInfo.relationships.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-md p-3">
            <div className="flex items-center gap-2 mb-2">
              <Link size={16} className="text-purple-600" />
              <span className="text-sm font-medium text-gray-800">
                {t('graphPanel.propertiesView.node.relationships')} ({sourceNodeInfo.relationships.length})
              </span>
            </div>
            <div className="space-y-1">
              {/* 显示关系列表 */}
              {(showAllRelationships 
                ? sourceNodeInfo.relationships 
                : sourceNodeInfo.relationships.slice(0, 5)
              ).map((rel, index) => (
                <div key={index} className="flex items-center gap-1 text-xs text-gray-600">
                  <span className="text-gray-400">→</span>
                  <Text
                    text={rel.label}
                    tooltip={`${rel.type}: ${rel.label} (ID: ${rel.id})`}
                    className="truncate max-w-[150px]"
                  />
                </div>
              ))}
              
              {/* 展开/折叠按钮 */}
              {sourceNodeInfo.relationships.length > 5 && (
                <button
                  onClick={() => setShowAllRelationships(!showAllRelationships)}
                  className="text-xs text-blue-600 hover:text-blue-800 hover:underline cursor-pointer mt-1 flex items-center gap-1"
                >
                  {showAllRelationships ? (
                    <>
                      <span>收起</span>
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                    </>
                  ) : (
                    <>
                      <span>+ {sourceNodeInfo.relationships.length - 5} 个更多关系</span>
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>{t('graphPanel.createNode.title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('graphPanel.createNode.description')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 py-4">
          {/* 左侧：新节点创建表单 */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-200">
              <span className="text-lg font-medium text-gray-800">新节点信息</span>
            </div>
            
            {/* API创建说明 */}
            <div className="bg-green-50 border border-green-200 rounded-md p-3 text-sm text-green-700">
              <strong>直接创建节点：</strong>新节点将通过API直接添加到知识图谱中，并可以立即在图中看到。
            </div>
            
            {/* 节点名称 */}
            <div className="grid gap-2">
              <label className="text-sm font-medium">{t('graphPanel.createNode.entityName')}</label>
              <Input
                placeholder={t('graphPanel.createNode.entityNamePlaceholder')}
                value={entityName}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setEntityName(e.target.value)}
                disabled={isCreating}
              />
            </div>
            
            {/* 节点类型 */}
            <div className="grid gap-2">
              <label className="text-sm font-medium">{t('graphPanel.createNode.entityType')}</label>
              <Input
                placeholder={t('graphPanel.createNode.entityTypePlaceholder')}
                value={entityType}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setEntityType(e.target.value)}
                disabled={isCreating}
              />
            </div>
            
            {/* 节点描述 */}
            <div className="grid gap-2">
              <label className="text-sm font-medium">{t('graphPanel.createNode.description')}</label>
              <Textarea
                placeholder={t('graphPanel.createNode.descriptionPlaceholder')}
                value={entityDescription}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setEntityDescription(e.target.value)}
                rows={3}
                disabled={isCreating}
              />
            </div>
            
            {/* 关系描述 */}
            <div className="grid gap-2">
              <label className="text-sm font-medium">{t('graphPanel.createNode.relationDescription')}</label>
              <Textarea
                placeholder={t('graphPanel.createNode.relationDescriptionPlaceholder')}
                value={relationDescription}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setRelationDescription(e.target.value)}
                rows={2}
                disabled={isCreating}
              />
              <div className="text-xs text-gray-500">
                将与源节点 <strong>{sourceNodeName}</strong> 建立关系
              </div>
            </div>
          </div>
          
          {/* 右侧：源节点信息详情 */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-200">
              <span className="text-lg font-medium text-gray-800">源节点详情</span>
              <span className="text-sm text-gray-500">({sourceNodeName})</span>
            </div>
            
            <SourceNodeDetails />
          </div>
        </div>
        
        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleCancel} disabled={isCreating}>
            {t('common.cancel')}
          </AlertDialogCancel>
          <Button onClick={handleCreate} disabled={isCreating || !entityName.trim()}>
            {isCreating ? (
              <>
                <span className="mr-2">
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                </span>
                创建中...
              </>
            ) : (
              t('common.create')
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}