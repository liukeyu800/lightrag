import { useState, useCallback, useEffect } from 'react'
import Button from '@/components/ui/Button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from '@/components/ui/Dialog'
import Input from '@/components/ui/Input'
import { toast } from 'sonner'
import { errorMessage } from '@/lib/utils'
import { deleteDocument } from '@/api/lightrag'

import { TrashIcon, AlertTriangleIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

// 简单的Label组件
const Label = ({
  htmlFor,
  className,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) => (
  <label
    htmlFor={htmlFor}
    className={className}
    {...props}
  >
    {children}
  </label>
)

interface DeleteDocumentDialogProps {
  documentId: string
  documentTitle: string
  onDocumentDeleted?: () => Promise<void>
  trigger?: React.ReactNode
}

export default function DeleteDocumentDialog({ 
  documentId, 
  documentTitle, 
  onDocumentDeleted,
  trigger 
}: DeleteDocumentDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const isConfirmEnabled = confirmText.toLowerCase() === 'delete'

  // 重置状态当对话框关闭时
  useEffect(() => {
    if (!open) {
      setConfirmText('')
      setIsDeleting(false)
    }
  }, [open])

  const handleDelete = useCallback(async () => {
    if (!isConfirmEnabled || isDeleting) return

    setIsDeleting(true)
    try {
      const result = await deleteDocument(documentId)

      if (result.status === 'not_found') {
        toast.error(t('documentPanel.deleteDocument.notFound', { id: documentId }))
        setOpen(false)
        return
      }

      if (result.status === 'busy') {
        toast.error(t('documentPanel.deleteDocument.busy'))
        setConfirmText('')
        setIsDeleting(false)
        return
      }

      if (result.status !== 'success') {
        toast.error(t('documentPanel.deleteDocument.failed', { message: result.message }))
        setConfirmText('')
        setIsDeleting(false)
        return
      }

      toast.success(t('documentPanel.deleteDocument.success', { title: documentTitle }))

      // Refresh document list if provided
      if (onDocumentDeleted) {
        onDocumentDeleted().catch(console.error)
      }

      // 成功后关闭对话框
      setOpen(false)
    } catch (err) {
      toast.error(t('documentPanel.deleteDocument.error', { error: errorMessage(err) }))
      setConfirmText('')
    } finally {
      setIsDeleting(false)
    }
  }, [isConfirmEnabled, isDeleting, documentId, documentTitle, setOpen, t, onDocumentDeleted])

  const defaultTrigger = (
    <Button 
      variant="outline" 
      size="sm" 
      tooltip={t('documentPanel.deleteDocument.tooltip')}
    >
      <TrashIcon className="h-4 w-4" />
    </Button>
  )

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl" onCloseAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-500 dark:text-red-400 font-bold">
            <AlertTriangleIcon className="h-5 w-5" />
            {t('documentPanel.deleteDocument.title')}
          </DialogTitle>
          <DialogDescription className="pt-2">
            {t('documentPanel.deleteDocument.description', { title: documentTitle })}
          </DialogDescription>
        </DialogHeader>

        <div className="text-red-500 dark:text-red-400 font-semibold mb-4">
          {t('documentPanel.deleteDocument.warning')}
        </div>
        
        <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md">
          <div className="text-sm text-yellow-800 dark:text-yellow-200">
            <div className="font-medium mb-1">{t('documentPanel.deleteDocument.smartDeletionNote')}</div>
            <div>{t('documentPanel.deleteDocument.smartDeletionDescription')}</div>
          </div>
        </div>

        <div className="mb-4">
          {t('documentPanel.deleteDocument.confirm')}
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="confirm-text" className="text-sm font-medium">
              {t('documentPanel.deleteDocument.confirmPrompt')}
            </Label>
            <Input
              id="confirm-text"
              value={confirmText}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConfirmText(e.target.value)}
              placeholder={t('documentPanel.deleteDocument.confirmPlaceholder')}
              className="w-full"
              disabled={isDeleting}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isDeleting}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={!isConfirmEnabled || isDeleting}
          >
            {isDeleting ? t('documentPanel.deleteDocument.deleting') : t('documentPanel.deleteDocument.confirmButton')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
} 