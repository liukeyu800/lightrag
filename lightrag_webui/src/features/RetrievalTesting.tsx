import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import { useCallback, useEffect, useRef, useState } from 'react'
import { throttle } from '@/lib/utils'
import { queryText, queryTextStream } from '@/api/lightrag'
import { errorMessage } from '@/lib/utils'
import { useSettingsStore } from '@/stores/settings'
import { useDebounce } from '@/hooks/useDebounce'
import QuerySettings from '@/components/retrieval/QuerySettings'
import { ChatMessage, MessageWithError } from '@/components/retrieval/ChatMessage'
import { EraserIcon, SendIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { QueryMode } from '@/api/lightrag'

// Helper function to generate unique IDs with browser compatibility
const generateUniqueId = () => {
  // Use crypto.randomUUID() if available
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback to timestamp + random string for browsers without crypto.randomUUID
  return `id-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
};

export default function RetrievalTesting() {
  const { t } = useTranslation()
  const [messages, setMessages] = useState<MessageWithError[]>(() => {
    try {
      const history = useSettingsStore.getState().retrievalHistory || []
      // Ensure each message from history has a unique ID and mermaidRendered status
      return history.map((msg, index) => {
        try {
          const msgWithError = msg as MessageWithError // Cast to access potential properties
          return {
            ...msg,
            id: msgWithError.id || `hist-${Date.now()}-${index}`, // Add ID if missing
            mermaidRendered: msgWithError.mermaidRendered ?? true // Assume historical mermaid is rendered
          }
        } catch (error) {
          console.error('Error processing message:', error)
          // Return a default message if there's an error
          return {
            role: 'system',
            content: 'Error loading message',
            id: `error-${Date.now()}-${index}`,
            isError: true,
            mermaidRendered: true
          }
        }
      })
    } catch (error) {
      console.error('Error loading history:', error)
      return [] // Return an empty array if there's an error
    }
  })
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [inputError, setInputError] = useState('') // Error message for input
  // Reference to track if we should follow scroll during streaming (using ref for synchronous updates)
  const shouldFollowScrollRef = useRef(true)
  // Reference to track if user interaction is from the form area
  const isFormInteractionRef = useRef(false)
  // Reference to track if scroll was triggered programmatically
  const programmaticScrollRef = useRef(false)
  // Reference to track if we're currently receiving a streaming response
  const isReceivingResponseRef = useRef(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)

  // Scroll to bottom function - restored smooth scrolling with better handling
  const scrollToBottom = useCallback(() => {
    // Set flag to indicate this is a programmatic scroll
    programmaticScrollRef.current = true
    // Use requestAnimationFrame for better performance
    requestAnimationFrame(() => {
      if (messagesEndRef.current) {
        // Use smooth scrolling for better user experience
        messagesEndRef.current.scrollIntoView({ behavior: 'auto' })
      }
    })
  }, [])

  // 处理表单提交的核心函数 - 负责执行用户查询并管理整个问答流程
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      // 阻止表单默认提交行为
      e.preventDefault()
      // 如果输入为空或正在加载中，则直接返回
      if (!inputValue.trim() || isLoading) return

      // === 第一步：解析查询模式前缀 ===
      // 支持的查询模式：naive(简单)、local(本地)、global(全局)、hybrid(混合)、mix(混合增强)、bypass(绕过)
      const allowedModes: QueryMode[] = ['naive', 'local', 'global', 'hybrid', 'mix', 'bypass']
      
      // 使用正则表达式匹配形如 "/模式 查询内容" 的输入格式
      // 例如："/local 什么是人工智能？" 会被解析为模式=local，查询=什么是人工智能？
      const prefixMatch = inputValue.match(/^\/(\w+)\s+(.+)/)
      let modeOverride: QueryMode | undefined = undefined  // 用于覆盖默认查询模式
      let actualQuery = inputValue  // 实际的查询内容

      // 检查输入是否以斜杠开头但不符合正确的前缀格式
      // 正则 /^\/\S+/ 匹配以斜杠开头后跟非空白字符的字符串
      if (/^\/\S+/.test(inputValue) && !prefixMatch) {
        // 如果格式错误，显示错误信息并退出
        setInputError(t('retrievePanel.retrieval.queryModePrefixInvalid'))
        return
      }

      // 如果成功匹配到模式前缀
      if (prefixMatch) {
        const mode = prefixMatch[1] as QueryMode  // 提取模式名称
        const query = prefixMatch[2]              // 提取查询内容
        
        // 验证模式是否在允许的模式列表中
        if (!allowedModes.includes(mode)) {
          setInputError(
            t('retrievePanel.retrieval.queryModeError', {
              modes: 'naive, local, global, hybrid, mix, bypass',
            })
          )
          return
        }
        modeOverride = mode      // 设置模式覆盖
        actualQuery = query      // 设置实际查询内容（去除前缀）
      }

      // === 第二步：准备消息对象 ===
      // 清除之前的错误信息
      setInputError('')

      // 创建用户消息对象
      // 保存原始输入（包含前缀）用于显示
      const userMessage: MessageWithError = {
        id: generateUniqueId(), // 生成浏览器兼容的唯一ID
        content: inputValue,    // 显示原始输入（包含模式前缀）
        role: 'user'
      }

      // 创建助手消息对象（初始为空，将逐步填充响应内容）
      const assistantMessage: MessageWithError = {
        id: generateUniqueId(), // 生成唯一ID
        content: '',            // 初始内容为空
        role: 'assistant',      // 角色为助手
        mermaidRendered: false  // Mermaid图表渲染状态标记
      }

      // 保存当前消息历史的副本
      const prevMessages = [...messages]

      // === 第三步：更新UI状态 ===
      // 将新消息添加到聊天框中
      setMessages([...prevMessages, userMessage, assistantMessage])

      // 重置滚动跟随状态，确保新查询时能自动滚动到底部
      shouldFollowScrollRef.current = true
      // 设置标志表示正在接收响应
      isReceivingResponseRef.current = true

      // 强制滚动到底部（异步执行，确保DOM已更新）
      setTimeout(() => {
        scrollToBottom()
      }, 0)

      // 清空输入框并设置加载状态
      setInputValue('')
      setIsLoading(true)

      // === 第四步：定义响应更新函数 ===
      // 用于更新助手消息内容的函数（支持流式和非流式更新）
      const updateAssistantMessage = (chunk: string, isError?: boolean) => {
        // 将新的文本块追加到助手消息中
        assistantMessage.content += chunk

        // === Mermaid图表检测逻辑 ===
        // 检测助手消息是否包含完整的Mermaid代码块
        // 使用正则表达式查找 ```mermaid ... ``` 格式的代码块
        const mermaidBlockRegex = /```mermaid\s+([\s\S]+?)```/g
        let mermaidRendered = false
        let match
        
        // 遍历所有匹配的Mermaid代码块
        while ((match = mermaidBlockRegex.exec(assistantMessage.content)) !== null) {
          // 如果代码块内容不为空且长度大于10字符，认为是完整的图表
          if (match[1] && match[1].trim().length > 10) {
            mermaidRendered = true
            break
          }
        }
        assistantMessage.mermaidRendered = mermaidRendered

        // 更新消息状态（React状态更新）
        setMessages((prev) => {
          const newMessages = [...prev]
          const lastMessage = newMessages[newMessages.length - 1]
          // 确保更新的是助手消息
          if (lastMessage.role === 'assistant') {
            lastMessage.content = assistantMessage.content
            lastMessage.isError = isError
            lastMessage.mermaidRendered = assistantMessage.mermaidRendered
          }
          return newMessages
        })

        // === 自动滚动逻辑 ===
        // 如果启用了自动滚动，在内容更新后滚动到底部
        // 使用较长的延迟确保DOM已完全更新
        if (shouldFollowScrollRef.current) {
          setTimeout(() => {
            scrollToBottom()
          }, 30)
        }
      }

      // === 第五步：准备查询参数 ===
      const state = useSettingsStore.getState()
      const queryParams = {
        ...state.querySettings,        // 展开查询设置（包含各种配置参数）
        query: actualQuery,            // 实际查询内容（已去除模式前缀）
        conversation_history: prevMessages
          .filter((m) => m.isError !== true)  // 过滤掉错误消息
          .slice(-(state.querySettings.history_turns || 0) * 2)  // 取最近N轮对话（用户+助手=2条消息）
          .map((m) => ({ role: m.role, content: m.content })),    // 转换为API需要的格式
        ...(modeOverride ? { mode: modeOverride } : {})  // 如果有模式覆盖，则应用它
      }

      // === 第六步：执行查询 ===
      try {
        // 根据设置选择流式或非流式查询
        if (state.querySettings.stream) {
          // === 流式查询 ===
          let errorMessage = ''
          
          // 调用流式API，实时接收响应片段
          await queryTextStream(queryParams, updateAssistantMessage, (error) => {
            errorMessage += error  // 累积错误信息
          })
          
          // 如果有错误信息，将其添加到响应中
          if (errorMessage) {
            if (assistantMessage.content) {
              errorMessage = assistantMessage.content + '\n' + errorMessage
            }
            updateAssistantMessage(errorMessage, true)  // 标记为错误
          }
        } else {
          // === 非流式查询 ===
          // 一次性获取完整响应
          const response = await queryText(queryParams)
          updateAssistantMessage(response.response)
        }
      } catch (err) {
        // === 错误处理 ===
        // 捕获API调用过程中的任何错误
        updateAssistantMessage(`${t('retrievePanel.retrieval.error')}\n${errorMessage(err)}`, true)
      } finally {
        // === 清理工作 ===
        // 无论成功失败都要执行的清理操作
        setIsLoading(false)  // 清除加载状态
        isReceivingResponseRef.current = false  // 清除接收响应标志
        
        // 将完整的对话保存到历史记录中
        useSettingsStore
          .getState()
          .setRetrievalHistory([...prevMessages, userMessage, assistantMessage])
      }
    },
    // 依赖项：当这些值变化时，useCallback会重新创建函数
    [inputValue, isLoading, messages, setMessages, t, scrollToBottom]
  )

  // Add event listeners to detect when user manually interacts with the container
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    // Handle significant mouse wheel events - only disable auto-scroll for deliberate scrolling
    const handleWheel = (e: WheelEvent) => {
      // Only consider significant wheel movements (more than 10px)
      if (Math.abs(e.deltaY) > 10 && !isFormInteractionRef.current) {
        shouldFollowScrollRef.current = false;
      }
    };

    // Handle scroll events - only disable auto-scroll if not programmatically triggered
    // and if it's a significant scroll
    const handleScroll = throttle(() => {
      // If this is a programmatic scroll, don't disable auto-scroll
      if (programmaticScrollRef.current) {
        programmaticScrollRef.current = false;
        return;
      }

      // Check if scrolled to bottom or very close to bottom
      const container = messagesContainerRef.current;
      if (container) {
        const isAtBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 20;

        // If at bottom, enable auto-scroll, otherwise disable it
        if (isAtBottom) {
          shouldFollowScrollRef.current = true;
        } else if (!isFormInteractionRef.current && !isReceivingResponseRef.current) {
          shouldFollowScrollRef.current = false;
        }
      }
    }, 30);

    // Add event listeners - only listen for wheel and scroll events
    container.addEventListener('wheel', handleWheel as EventListener);
    container.addEventListener('scroll', handleScroll as EventListener);

    return () => {
      container.removeEventListener('wheel', handleWheel as EventListener);
      container.removeEventListener('scroll', handleScroll as EventListener);
    };
  }, []);

  // Add event listeners to the form area to prevent disabling auto-scroll when interacting with form
  useEffect(() => {
    const form = document.querySelector('form');
    if (!form) return;

    const handleFormMouseDown = () => {
      // Set flag to indicate form interaction
      isFormInteractionRef.current = true;

      // Reset the flag after a short delay
      setTimeout(() => {
        isFormInteractionRef.current = false;
      }, 500); // Give enough time for the form interaction to complete
    };

    form.addEventListener('mousedown', handleFormMouseDown);

    return () => {
      form.removeEventListener('mousedown', handleFormMouseDown);
    };
  }, []);

  // Use a longer debounce time for better performance with large message updates
  const debouncedMessages = useDebounce(messages, 150)
  useEffect(() => {
    // Only auto-scroll if enabled
    if (shouldFollowScrollRef.current) {
      // Force scroll to bottom when messages change
      scrollToBottom()
    }
  }, [debouncedMessages, scrollToBottom])


  const clearMessages = useCallback(() => {
    setMessages([])
    useSettingsStore.getState().setRetrievalHistory([])
  }, [setMessages])

  return (
    <div className="flex size-full gap-2 px-2 pb-12 overflow-hidden">
      <div className="flex grow flex-col gap-4">
        <div className="relative grow">
          <div
            ref={messagesContainerRef}
            className="bg-primary-foreground/60 absolute inset-0 flex flex-col overflow-auto rounded-lg border p-2"
            onClick={() => {
              if (shouldFollowScrollRef.current) {
                shouldFollowScrollRef.current = false;
              }
            }}
          >
            <div className="flex min-h-0 flex-1 flex-col gap-2">
              {messages.length === 0 ? (
                <div className="text-muted-foreground flex h-full items-center justify-center text-lg">
                  {t('retrievePanel.retrieval.startPrompt')}
                </div>
              ) : (
                messages.map((message) => { // Remove unused idx
                  // isComplete logic is now handled internally based on message.mermaidRendered
                  return (
                    <div
                      key={message.id} // Use stable ID for key
                      className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      {<ChatMessage message={message} />}
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} className="pb-1" />
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={clearMessages}
            disabled={isLoading}
            size="sm"
          >
            <EraserIcon />
            {t('retrievePanel.retrieval.clear')}
          </Button>
          <div className="flex-1 relative">
            <label htmlFor="query-input" className="sr-only">
              {t('retrievePanel.retrieval.placeholder')}
            </label>
            <Input
              id="query-input"
              className="w-full"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value)
                if (inputError) setInputError('')
              }}
              placeholder={t('retrievePanel.retrieval.placeholder')}
              disabled={isLoading}
            />
            {/* Error message below input */}
            {inputError && (
              <div className="absolute left-0 top-full mt-1 text-xs text-red-500">{inputError}</div>
            )}
          </div>
          <Button type="submit" variant="default" disabled={isLoading} size="sm">
            <SendIcon />
            {t('retrievePanel.retrieval.send')}
          </Button>
        </form>
      </div>
      <QuerySettings />
    </div>
  )
}
