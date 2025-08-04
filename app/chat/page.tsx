"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"

const dict = {
  zh: {
    sidebarTitle: "会话历史",
    newChatText: "新建对话",
    chatTitle: "智基灵-云法智擎",
    chatSubtitle: "您的专业法律助手",
    welcomeTitle: "欢迎使用智基灵-云法智擎",
    welcomeDesc: "请输入您的法律问题或办事流程咨询，我将为您提供专业解答",
    inputPlaceholder: "请输入法律或办事问题…",
    loading: "正在思考中...",
    newSession: "新对话",
    error: "抱歉，出现了一些问题，请稍后重试",
  },
  en: {
    sidebarTitle: "Chat History",
    newChatText: "New Chat",
    chatTitle: "LexPilot AI",
    chatSubtitle: "Your Professional Legal Assistant",
    welcomeTitle: "Welcome to LexPilot AI",
    welcomeDesc: "Please enter your legal questions or process inquiries, and I will provide professional answers",
    inputPlaceholder: "Type your legal question…",
    loading: "Thinking...",
    newSession: "New Chat",
    error: "Sorry, something went wrong. Please try again later",
  },
}

interface Message {
  role: "user" | "assistant"
  content: string
  timestamp: string
}

interface Session {
  id: string
  title: string
  messages: Message[]
  history: Array<{ role: string; content_type: string; content: string }> // 讯飞格式的历史
  createdAt: string
}

export default function ChatPage() {
  const [lang, setLang] = useState<"zh" | "en">("zh")
  const [sessions, setSessions] = useState<Session[]>([])
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null)
  const [message, setMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const texts = dict[lang]

  // 备用回复
  const getFallbackResponse = (userMessage: string): string => {
    const lowerMessage = userMessage.toLowerCase()

    if (lowerMessage.includes("你好") || lowerMessage.includes("hello")) {
      return lang === "zh"
        ? "您好！我是智基灵-云法智擎，您的专业法律助手。请问有什么法律问题需要咨询吗？"
        : "Hello! I'm LexPilot AI, your professional legal assistant. How can I help you today?"
    }

    if (lowerMessage.includes("法律") || lowerMessage.includes("legal")) {
      return lang === "zh"
        ? "我可以为您提供各种法律问题的咨询，包括合同纠纷、劳动法、婚姻法、房产法等。请具体描述您的问题。"
        : "I can provide consultation on various legal issues including contract disputes, labor law, family law, property law, etc."
    }

    return lang === "zh"
      ? `关于"${userMessage}"的法律问题，我建议您：\n\n1. 收集相关证据材料\n2. 咨询专业律师获得准确建议\n3. 查阅相关法律条文\n4. 如需要可寻求法律援助\n\n如果您能提供更具体的情况描述，我可以给出更针对性的建议。`
      : `Regarding "${userMessage}", I recommend:\n\n1. Collect relevant evidence\n2. Consult with a professional lawyer\n3. Review relevant legal provisions\n4. Seek legal aid if needed\n\nPlease provide more specific details for more targeted advice.`
  }

  // 创建新会话
  const createNewSession = () => {
    const sessionId = "session_" + Date.now()
    const newSession: Session = {
      id: sessionId,
      title: texts.newSession,
      messages: [],
      history: [], // 讯飞格式的历史
      createdAt: new Date().toISOString(),
    }

    setSessions((prev) => [newSession, ...prev])
    setCurrentSessionId(sessionId)
  }

  // 发送消息 - 支持流式响应
  const sendMessage = async () => {
    if (!message.trim() || isLoading || !currentSessionId) return

    const userMessage = message.trim()
    setMessage("")
    setIsLoading(true)

    console.log("用户发送消息:", userMessage)

    // 获取当前会话的历史
    const currentSession = sessions.find((s) => s.id === currentSessionId)
    const currentHistory = currentSession?.history || []

    // 添加用户消息到UI
    const newUserMessage: Message = {
      role: "user",
      content: userMessage,
      timestamp: new Date().toISOString(),
    }

    setSessions((prev) =>
      prev.map((session) =>
        session.id === currentSessionId
          ? {
              ...session,
              messages: [...session.messages, newUserMessage],
              title:
                session.messages.length === 0
                  ? userMessage.substring(0, 20) + (userMessage.length > 20 ? "..." : "")
                  : session.title,
            }
          : session,
      ),
    )

    try {
      // 调用流式API
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage,
          sessionId: currentSessionId,
          history: currentHistory,
        }),
      })

      if (!response.ok) {
        throw new Error("API调用失败")
      }

      // 处理流式响应
      if (!response.body) {
        throw new Error("没有响应体")
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let assistantMessage = ""
      let isFirstChunk = true

      // 隐藏加载指示器
      setIsLoading(false)

      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value, { stream: true })
          const lines = chunk.split("\n")

          for (const line of lines) {
            const trimmedLine = line.trim()

            if (trimmedLine === "data: [DONE]") {
              console.log("流式响应完成，最终内容:", assistantMessage)
              break
            }

            if (trimmedLine.startsWith("data: ")) {
              try {
                const jsonStr = trimmedLine.slice(6)
                if (!jsonStr) continue

                const data = JSON.parse(jsonStr)
                console.log("收到流式数据:", data)

                if (data.content) {
                  assistantMessage += data.content

                  // 第一次收到数据时，添加助手消息
                  if (isFirstChunk) {
                    isFirstChunk = false

                    const newAIMessage: Message = {
                      role: "assistant",
                      content: assistantMessage,
                      timestamp: new Date().toISOString(),
                    }

                    setSessions((prev) =>
                      prev.map((session) =>
                        session.id === currentSessionId
                          ? { ...session, messages: [...session.messages, newAIMessage] }
                          : session,
                      ),
                    )
                  } else {
                    // 更新现有的助手消息
                    setSessions((prev) =>
                      prev.map((session) => {
                        if (session.id === currentSessionId) {
                          const messages = [...session.messages]
                          const lastMessageIndex = messages.length - 1
                          if (lastMessageIndex >= 0 && messages[lastMessageIndex].role === "assistant") {
                            messages[lastMessageIndex] = {
                              ...messages[lastMessageIndex],
                              content: assistantMessage,
                            }
                          }
                          return { ...session, messages }
                        }
                        return session
                      }),
                    )
                  }
                }
              } catch (parseError) {
                console.error("解析流式数据错误:", parseError)
              }
            }
          }
        }
      } finally {
        reader.releaseLock()
      }

      // 更新历史记录
      if (assistantMessage.trim()) {
        setSessions((prev) =>
          prev.map((session) =>
            session.id === currentSessionId
              ? {
                  ...session,
                  history: [
                    ...currentHistory,
                    { role: "user", content_type: "text", content: userMessage },
                    { role: "assistant", content_type: "text", content: assistantMessage.trim() },
                  ],
                }
              : session,
          ),
        )
      }
    } catch (error) {
      console.error("发送消息失败:", error)

      // 添加错误消息
      const errorMessage: Message = {
        role: "assistant",
        content: texts.error,
        timestamp: new Date().toISOString(),
      }

      setSessions((prev) =>
        prev.map((session) =>
          session.id === currentSessionId ? { ...session, messages: [...session.messages, errorMessage] } : session,
        ),
      )
    } finally {
      setIsLoading(false)
    }
  }

  // 切换会话
  const switchSession = (sessionId: string) => {
    setCurrentSessionId(sessionId)
  }

  // 获取当前会话
  const currentSession = sessions.find((s) => s.id === currentSessionId)

  // 滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [currentSession?.messages, isLoading])

  // 初始化
  useEffect(() => {
    createNewSession()
  }, [])

  // 处理回车发送
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="h-screen flex overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Sidebar */}
      <div className="w-80 bg-slate-800/50 backdrop-blur-sm border-r border-slate-700/50 flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-slate-700/50">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-semibold text-lg">{texts.sidebarTitle}</h2>
            <button
              onClick={() => setLang(lang === "zh" ? "en" : "zh")}
              className="p-2 rounded-lg bg-slate-700/50 hover:bg-slate-600/50 transition-colors"
            >
              <svg className="w-5 h-5 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"
                ></path>
              </svg>
            </button>
          </div>
          <button
            onClick={createNewSession}
            className="w-full py-3 px-4 bg-gradient-to-r from-sky-500 to-indigo-600 text-white rounded-lg hover:from-sky-400 hover:to-indigo-500 transition-all duration-300 font-medium"
          >
            <svg className="inline-block w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
            </svg>
            {texts.newChatText}
          </button>
        </div>

        {/* Session List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {sessions.map((session) => (
            <div
              key={session.id}
              onClick={() => switchSession(session.id)}
              className={`p-3 rounded-lg cursor-pointer transition-colors hover:bg-slate-700/50 ${
                session.id === currentSessionId ? "bg-slate-700/70" : ""
              }`}
            >
              <div className="text-white text-sm font-medium truncate">{session.title}</div>
              <div className="text-slate-400 text-xs mt-1">{new Date(session.createdAt).toLocaleDateString()}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Chat Header */}
        <div className="p-6 border-b border-slate-700/50 bg-slate-800/30 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">{texts.chatTitle}</h1>
              <p className="text-slate-400 mt-1">{texts.chatSubtitle}</p>
            </div>
            <Link
              href="/"
              className="p-2 rounded-lg bg-slate-700/50 hover:bg-slate-600/50 transition-colors text-slate-300 hover:text-white"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                ></path>
              </svg>
            </Link>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {!currentSession?.messages.length ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-r from-sky-500 to-indigo-600 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  ></path>
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">{texts.welcomeTitle}</h3>
              <p className="text-slate-400">{texts.welcomeDesc}</p>
            </div>
          ) : (
            <>
              {currentSession.messages.map((msg, index) => (
                <div key={index} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} mb-4`}>
                  <div
                    className={`flex items-start space-x-3 max-w-3xl ${msg.role === "user" ? "flex-row-reverse space-x-reverse" : ""}`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                        msg.role === "user" ? "bg-sky-600" : "bg-slate-400"
                      }`}
                    >
                      {msg.role === "user" ? (
                        <span className="text-white text-sm font-semibold">U</span>
                      ) : (
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                          ></path>
                        </svg>
                      )}
                    </div>
                    <div
                      className={`px-4 py-3 rounded-xl whitespace-pre-wrap ${
                        msg.role === "user"
                          ? "bg-gradient-to-r from-sky-500 to-indigo-600 text-white"
                          : "bg-slate-200 text-slate-800"
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex justify-start mb-4">
                  <div className="flex items-start space-x-3 max-w-3xl">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-slate-400">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                        ></path>
                      </svg>
                    </div>
                    <div className="px-4 py-3 rounded-xl bg-slate-200 text-slate-800">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce"></div>
                        <div
                          className="w-2 h-2 bg-slate-500 rounded-full animate-bounce"
                          style={{ animationDelay: "0.1s" }}
                        ></div>
                        <div
                          className="w-2 h-2 bg-slate-500 rounded-full animate-bounce"
                          style={{ animationDelay: "0.2s" }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input Area */}
        <div className="p-6 border-t border-slate-700/50 bg-slate-800/30 backdrop-blur-sm">
          <div className="flex items-end space-x-4">
            <div className="flex-1 relative">
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={texts.inputPlaceholder}
                rows={1}
                className="w-full p-4 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 resize-none focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all duration-300"
                style={{ maxHeight: "120px" }}
                disabled={isLoading}
              />
            </div>
            <button
              onClick={sendMessage}
              disabled={isLoading || !message.trim()}
              className="p-4 bg-gradient-to-r from-sky-500 to-indigo-600 text-white rounded-xl hover:from-sky-400 hover:to-indigo-500 hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                ></path>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
