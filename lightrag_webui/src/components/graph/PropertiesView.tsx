import { useEffect, useState } from 'react'
import { useGraphStore, RawNodeType, RawEdgeType } from '@/stores/graph'
import Text from '@/components/ui/Text'
import Button from '@/components/ui/Button'
import useLightragGraph from '@/hooks/useLightragGraph'
import { useTranslation } from 'react-i18next'
import { GitBranchPlus, Scissors, Plus } from 'lucide-react'
import EditablePropertyRow from './EditablePropertyRow'
import { CreateNodeDialog } from './CreateNodeDialog'

/**
 * Component that view properties of elements in graph.
 */
const PropertiesView = () => {
  const { getNode, getEdge } = useLightragGraph()
  const selectedNode = useGraphStore.use.selectedNode()
  const focusedNode = useGraphStore.use.focusedNode()
  const selectedEdge = useGraphStore.use.selectedEdge()
  const focusedEdge = useGraphStore.use.focusedEdge()
  const graphDataVersion = useGraphStore.use.graphDataVersion()

  const [currentElement, setCurrentElement] = useState<NodeType | EdgeType | null>(null)
  const [currentType, setCurrentType] = useState<'node' | 'edge' | null>(null)

  // This effect will run when selection changes or when graph data is updated
  useEffect(() => {
    let type: 'node' | 'edge' | null = null
    let element: RawNodeType | RawEdgeType | null = null
    if (focusedNode) {
      type = 'node'
      element = getNode(focusedNode) || null
    } else if (selectedNode) {
      type = 'node'
      element = getNode(selectedNode) || null
    } else if (focusedEdge) {
      type = 'edge'
      element = getEdge(focusedEdge, true) || null
    } else if (selectedEdge) {
      type = 'edge'
      element = getEdge(selectedEdge, true) || null
    }

    if (element) {
      if (type === 'node' && 'labels' in element) {
        setCurrentElement(refineNodeProperties(element as RawNodeType))
      } else if (type === 'edge' && 'source' in element) {
        setCurrentElement(refineEdgeProperties(element as RawEdgeType))
      }
      setCurrentType(type)
    } else {
      setCurrentElement(null)
      setCurrentType(null)
    }
  }, [
    focusedNode,
    selectedNode,
    focusedEdge,
    selectedEdge,
    graphDataVersion,
    getNode,
    getEdge
  ])

  if (!currentElement) {
    return null
  }

  return (
    <div className="bg-background/80 max-w-xs rounded-lg border-2 p-2 text-xs backdrop-blur-lg">
      {currentType === 'node' ? (
        <NodePropertiesView node={currentElement as NodeType} />
      ) : (
        <EdgePropertiesView edge={currentElement as EdgeType} />
      )}
    </div>
  )
}

type NodeType = RawNodeType & {
  relationships: {
    type: string
    id: string
    label: string
  }[]
}

type EdgeType = RawEdgeType & {
  sourceNode?: RawNodeType
  targetNode?: RawNodeType
}

const refineNodeProperties = (node: RawNodeType): NodeType => {
  const state = useGraphStore.getState()
  const relationships = []

  if (state.sigmaGraph && state.rawGraph) {
    try {
      if (!state.sigmaGraph.hasNode(node.id)) {
        console.warn('Node not found in sigmaGraph:', node.id)
        return {
          ...node,
          relationships: []
        }
      }

      const edges = state.sigmaGraph.edges(node.id)

      for (const edgeId of edges) {
        if (!state.sigmaGraph.hasEdge(edgeId)) continue;

        const edge = state.rawGraph.getEdge(edgeId, true)
        if (edge) {
          const isTarget = node.id === edge.source
          const neighbourId = isTarget ? edge.target : edge.source

          if (!state.sigmaGraph.hasNode(neighbourId)) continue;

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
    } catch (error) {
      console.error('Error refining node properties:', error)
    }
  }

  return {
    ...node,
    relationships
  }
}

const refineEdgeProperties = (edge: RawEdgeType): EdgeType => {
  const state = useGraphStore.getState()
  let sourceNode: RawNodeType | undefined = undefined
  let targetNode: RawNodeType | undefined = undefined

  if (state.sigmaGraph && state.rawGraph) {
    try {
      if (!state.sigmaGraph.hasEdge(edge.dynamicId)) {
        console.warn('Edge not found in sigmaGraph:', edge.id, 'dynamicId:', edge.dynamicId)
        return {
          ...edge,
          sourceNode: undefined,
          targetNode: undefined
        }
      }

      if (state.sigmaGraph.hasNode(edge.source)) {
        sourceNode = state.rawGraph.getNode(edge.source)
      }

      if (state.sigmaGraph.hasNode(edge.target)) {
        targetNode = state.rawGraph.getNode(edge.target)
      }
    } catch (error) {
      console.error('Error refining edge properties:', error)
    }
  }

  return {
    ...edge,
    sourceNode,
    targetNode
  }
}

const NodePropertiesView = ({ node }: { node: NodeType }) => {
  const { t } = useTranslation()
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const graphStore = useGraphStore()

  const handleExpandNode = () => {
    graphStore.triggerNodeExpand(node.id)
  }

  const handlePruneNode = () => {
    graphStore.triggerNodePrune(node.id)
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">{t('graphPanel.propertiesView.node.title')}</h3>
        <div className="flex gap-2">
          <Button onClick={handleExpandNode} size="sm">
            <GitBranchPlus size={14} />
            {t('graphPanel.propertiesView.node.expand')}
          </Button>
          <Button onClick={() => setShowCreateDialog(true)} size="sm">
            <Plus size={14} />
            {t('graphPanel.propertiesView.node.create')}
          </Button>
          <Button onClick={handlePruneNode} size="sm" variant="destructive">
            <Scissors size={14} />
            {t('graphPanel.propertiesView.node.prune')}
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        {Object.entries(node.properties).map(([key, value]) => (
          <EditablePropertyRow
            key={key}
            name={key}
            value={value as string}
            nodeId={node.id}
            entityId={node.id}
            entityType="node"
            isEditable={key === 'description' || key === 'entity_id' || key === 'keywords'}
          />
        ))}
      </div>

      <CreateNodeDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        sourceNodeId={node.id}
      />
    </div>
  )
}

const EdgePropertiesView = ({ edge }: { edge: EdgeType }) => {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">{t('graphPanel.propertiesView.edge.title')}</h3>
      </div>

      <div className="space-y-2">
        {Object.entries(edge.properties).map(([key, value]) => (
          <EditablePropertyRow
            key={key}
            name={key}
            value={value as string}
            edgeId={edge.id}
            dynamicId={edge.dynamicId}
            entityType="edge"
            sourceId={edge.source}
            targetId={edge.target}
            isEditable={key === 'description' || key === 'keywords'}
          />
        ))}
      </div>
    </div>
  )
}

export default PropertiesView
