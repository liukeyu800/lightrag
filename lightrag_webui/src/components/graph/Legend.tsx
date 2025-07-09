import React from 'react'
import { useTranslation } from 'react-i18next'
import { useGraphStore } from '@/stores/graph'
import { useSettingsStore } from '@/stores/settings'
import { Card } from '@/components/ui/Card'
import { ScrollArea } from '@/components/ui/ScrollArea'
import Button from '@/components/ui/Button'
import { Eye, EyeOff, X } from 'lucide-react'

interface LegendProps {
  className?: string
}

const Legend: React.FC<LegendProps> = ({ className }) => {
  const { t } = useTranslation()
  const typeColorMap = useGraphStore.use.typeColorMap()
  const highlightedNodeTypes = useSettingsStore.use.highlightedNodeTypes()
  const toggleNodeTypeHighlight = useSettingsStore.use.toggleNodeTypeHighlight()
  const setHighlightedNodeTypes = useSettingsStore.use.setHighlightedNodeTypes()
  const clearNodeTypeHighlight = useSettingsStore.use.clearNodeTypeHighlight()

  if (!typeColorMap || typeColorMap.size === 0) {
    return null
  }

  const allTypes = Array.from(typeColorMap.keys())
  const typesArray = Array.isArray(highlightedNodeTypes) ? highlightedNodeTypes : []
  const isAllSelected = typesArray.length === 0
  const isSomeSelected = typesArray.length > 0 && typesArray.length < allTypes.length

  const handleSelectAll = () => {
    if (isAllSelected) {
      // 如果当前是全选状态，则选择第一个类型（示例行为）
      setHighlightedNodeTypes([allTypes[0]])
    } else {
      // 清除所有过滤，显示全部
      clearNodeTypeHighlight()
    }
  }

  const handleClearAll = () => {
    clearNodeTypeHighlight()
  }

  const isTypeActive = (type: string) => {
    const typesArray = Array.isArray(highlightedNodeTypes) ? highlightedNodeTypes : []
    return typesArray.length === 0 || typesArray.includes(type)
  }

  return (
    <Card className={`p-3 max-w-xs ${className}`}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium">{t('graphPanel.legend')}</h3>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSelectAll}
            className="h-6 px-2 text-xs"
            title={isAllSelected ? t('graphPanel.selectOneType') : t('graphPanel.showAll')}
          >
            {isAllSelected ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
          </Button>
          {(isSomeSelected || !isAllSelected) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearAll}
              className="h-6 px-2 text-xs"
              title={t('graphPanel.clearFilter')}
            >
              <X className="w-3 h-3" />
            </Button>
          )}
        </div>
      </div>
      <ScrollArea className="max-h-80">
        <div className="flex flex-col gap-1">
          {Array.from(typeColorMap.entries()).map(([type, color]) => {
            const isActive = isTypeActive(type)
            const isSelected = typesArray.includes(type)
            
            return (
              <div
                key={type}
                className={`flex items-center gap-2 p-1 rounded cursor-pointer transition-all duration-200 ${
                  isActive 
                    ? 'opacity-100 hover:bg-muted/50' 
                    : 'opacity-40 hover:opacity-60'
                } ${
                  isSelected && typesArray.length > 0
                    ? 'bg-muted/30 ring-1 ring-muted'
                    : ''
                }`}
                onClick={() => toggleNodeTypeHighlight(type)}
                title={isActive ? t('graphPanel.clickToFilter') : t('graphPanel.clickToShow')}
              >
                <div
                  className={`w-4 h-4 rounded-full transition-all duration-200 ${
                    isActive ? 'scale-100' : 'scale-75'
                  }`}
                  style={{ backgroundColor: color }}
                />
                <span 
                  className={`text-xs truncate transition-all duration-200 ${
                    isActive ? 'font-medium' : 'font-normal'
                  }`} 
                  title={type}
                >
                  {t(`graphPanel.nodeTypes.${type.toLowerCase()}`, type)}
                </span>
                {isSelected && typesArray.length > 0 && (
                  <Eye className="w-3 h-3 ml-auto text-primary" />
                )}
              </div>
            )
          })}
        </div>
      </ScrollArea>
      {typesArray.length > 0 && (
        <div className="mt-2 pt-2 border-t text-xs text-muted-foreground">
          {t('graphPanel.filteredTypes', { count: typesArray.length, total: allTypes.length })}
        </div>
      )}
    </Card>
  )
}

export default Legend
