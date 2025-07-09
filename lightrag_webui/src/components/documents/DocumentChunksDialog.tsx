import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'

import Separator from '@/components/ui/Separator'
import { getDocumentChunks, DocumentChunksResponse, ChunkResponse } from '@/api/lightrag'
import { errorMessage } from '@/lib/utils'
import { toast } from 'sonner'
import { FileTextIcon, HashIcon, CoinsIcon, ClockIcon, CopyIcon, ChevronDownIcon, ChevronUpIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DocumentChunksDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  documentId: string
  documentTitle: string
}

interface ChunkItemProps {
  chunk: ChunkResponse
  index: number
}

const ChunkItem = ({ chunk, index }: ChunkItemProps) => {
  const { t } = useTranslation()
  const [isExpanded, setIsExpanded] = useState(false)
  const [showFullContent, setShowFullContent] = useState(false)

  const handleCopyContent = async () => {
    try {
      await navigator.clipboard.writeText(chunk.content)
      toast.success('已复制到剪贴板')
    } catch (error) {
      toast.error('复制失败')
    }
  }

  const truncatedContent = chunk.content.length > 200 
    ? chunk.content.substring(0, 200) + '...'
    : chunk.content

  return (
    <Card className="mb-4 border border-gray-200 dark:border-gray-700">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <HashIcon size={16} className="text-blue-500" />
            分块 {index + 1}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              <CoinsIcon size={12} className="mr-1" />
              {chunk.tokens} tokens
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopyContent}
              className="h-6 w-6 p-0"
            >
              <CopyIcon size={12} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="h-6 w-6 p-0"
            >
              {isExpanded ? <ChevronUpIcon size={12} /> : <ChevronDownIcon size={12} />}
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <ClockIcon size={12} />
            顺序: {chunk.chunk_order_index}
          </span>
          <span className="flex items-center gap-1">
            <FileTextIcon size={12} />
            ID: {chunk.chunk_id.substring(0, 8)}...
          </span>
        </div>
      </CardHeader>
      
      {isExpanded && (
        <CardContent className="pt-0">
          <Separator className="mb-3" />
          <div className="space-y-3">
            <div className="bg-gray-50 dark:bg-gray-800 rounded-md p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  内容
                </span>
                {chunk.content.length > 200 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowFullContent(!showFullContent)}
                    className="text-xs"
                  >
                    {showFullContent ? '收起' : '展开更多'}
                  </Button>
                )}
              </div>
              <div className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap font-mono leading-relaxed">
                {showFullContent ? chunk.content : truncatedContent}
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <span className="font-medium text-gray-700 dark:text-gray-300">
                  分块ID
                </span>
                <div className="font-mono text-gray-600 dark:text-gray-400 break-all">
                  {chunk.chunk_id}
                </div>
              </div>
              <div className="space-y-1">
                <span className="font-medium text-gray-700 dark:text-gray-300">
                  文件路径
                </span>
                <div className="font-mono text-gray-600 dark:text-gray-400 break-all">
                  {chunk.file_path || '不可用'}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  )
}

export default function DocumentChunksDialog({
  open,
  onOpenChange,
  documentId,
  documentTitle
}: DocumentChunksDialogProps) {
  const { t } = useTranslation()
  const [chunksData, setChunksData] = useState<DocumentChunksResponse | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    console.log('DocumentChunksDialog useEffect:', { open, documentId })
    if (open && documentId) {
      console.log('Loading chunks for document:', documentId)
      loadChunks()
    }
  }, [open, documentId])

  const loadChunks = async () => {
    setLoading(true)
    try {
      const data = await getDocumentChunks(documentId)
      setChunksData(data)
    } catch (error) {
      console.error('Error loading document chunks:', error)
      toast.error(`加载分块失败：${errorMessage(error)}`)
    } finally {
      setLoading(false)
    }
  }

  const handleCopyAllChunks = async () => {
    if (!chunksData) return
    
    try {
      const allContent = chunksData.chunks
        .map((chunk, index) => 
          `=== 分块 ${index + 1} (${chunk.tokens} tokens) ===\n${chunk.content}`
        )
        .join('\n\n')
      
      await navigator.clipboard.writeText(allContent)
      toast.success('所有分块已复制到剪贴板')
    } catch (error) {
      toast.error('复制失败')
    }
  }

  console.log('DocumentChunksDialog render:', { open, documentId, documentTitle })
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <FileTextIcon size={20} className="text-blue-500" />
            文档分块
          </DialogTitle>
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {documentTitle}
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-48">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
                <p className="text-sm text-gray-500">加载中...</p>
              </div>
            </div>
          ) : chunksData ? (
            <div className="flex flex-col h-full">
              <div className="flex-shrink-0 flex items-center justify-between mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-4">
                  <Badge variant="outline" className="text-sm">
                    共 {chunksData.total_chunks} 个分块
                  </Badge>
                  <span className="text-sm text-gray-500">
                    文档ID: {chunksData.document_id}
                  </span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyAllChunks}
                  className="flex items-center gap-2"
                >
                  <CopyIcon size={14} />
                  复制全部
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto overflow-x-hidden pr-2" style={{ maxHeight: 'calc(90vh - 200px)' }}>
                <div className="space-y-0">
                  {chunksData.chunks.map((chunk, index) => (
                    <ChunkItem
                      key={chunk.chunk_id}
                      chunk={chunk}
                      index={index}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-48">
              <div className="text-center">
                <FileTextIcon size={48} className="text-gray-400 mx-auto mb-2" />
                <p className="text-gray-500">无分块数据</p>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
} 