import type { NextRequest } from "next/server"

const API_CONFIG = {
  url: "https://xingchen-api.xf-yun.com/workflow/v1/chat/completions",
  apiKey: process.env.XINGHUO_API_KEY || "49e7eacaf518a39697317a21692a0cde",
  apiSecret: process.env.XINGHUO_API_SECRET || "NzA3YWQ1YjczNjFmZDgzMmMwOTk4Yjhj",
  flowId: process.env.XINGHUO_FLOW_ID || "7351608093474975746",
  paramName: "AGENT_USER_INPUT",
}

export async function POST(req: NextRequest) {
  try {
    const { message, sessionId, history = [] } = await req.json()

    if (!message || !sessionId) {
      return Response.json({ error: "缺少必要参数" }, { status: 400 })
    }

    console.log("开始调用讯飞API:", { message, sessionId, historyLength: history.length })

    // 构建请求体
    const requestBody = {
      flow_id: API_CONFIG.flowId,
      stream: true, // 启用流式响应
      chat_id: sessionId,
      parameters: {
        [API_CONFIG.paramName]: message,
      },
      history: [
        ...history,
        {
          role: "user",
          content_type: "text",
          content: message,
        },
      ],
    }

    console.log("请求体:", JSON.stringify(requestBody, null, 2))

    // 调用讯飞API，增加超时时间
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 60000) // 60秒超时

    const response = await fetch(API_CONFIG.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        Authorization: `Bearer ${API_CONFIG.apiKey}:${API_CONFIG.apiSecret}`,
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    console.log("讯飞API响应状态:", response.status)
    console.log("响应头:", Object.fromEntries(response.headers.entries()))

    if (!response.ok) {
      const errorText = await response.text()
      console.error("API错误:", errorText)
      return Response.json({ error: `API错误: ${errorText}` }, { status: response.status })
    }

    // 创建流式响应
    const encoder = new TextEncoder()
    let assistantText = ""

    const stream = new ReadableStream({
      async start(controller) {
        try {
          if (!response.body) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: "没有响应体" })}\n\n`))
            controller.close()
            return
          }

          const reader = response.body.getReader()
          const decoder = new TextDecoder()

          try {
            while (true) {
              const { done, value } = await reader.read()
              if (done) break

              const chunk = decoder.decode(value, { stream: true })
              const lines = chunk.split("\n")

              for (const line of lines) {
                const trimmedLine = line.trim()

                if (trimmedLine === "data: [DONE]") {
                  // 发送完成信号
                  controller.enqueue(encoder.encode("data: [DONE]\n\n"))
                  controller.close()
                  return
                }

                if (trimmedLine.startsWith("data: ")) {
                  try {
                    const jsonStr = trimmedLine.slice(6)
                    if (!jsonStr) continue

                    const data = JSON.parse(jsonStr)
                    console.log("解析的数据:", data)

                    // 提取内容
                    let content = ""
                    if (data.choices && data.choices[0] && data.choices[0].delta) {
                      content = data.choices[0].delta.content || ""
                    } else if (data.content) {
                      content = data.content
                    } else if (data.answer) {
                      content = data.answer
                    } else if (data.text) {
                      content = data.text
                    }

                    if (content) {
                      assistantText += content
                      // 发送流式数据到前端
                      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content })}\n\n`))
                    }
                  } catch (parseError) {
                    console.error("解析JSON错误:", parseError, "原始数据:", trimmedLine)
                    // 如果不是JSON，可能是纯文本
                    const textContent = trimmedLine.slice(6)
                    if (textContent && !textContent.startsWith("{")) {
                      assistantText += textContent
                      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: textContent })}\n\n`))
                    }
                  }
                }
              }
            }
          } finally {
            reader.releaseLock()
          }

          // 如果没有收到任何内容，发送备用回复
          if (!assistantText.trim()) {
            const fallbackReply = "您好！我是智基灵-云法智擎，您的专业法律助手。请问有什么法律问题需要咨询吗？"
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: fallbackReply })}\n\n`))
          }

          controller.enqueue(encoder.encode("data: [DONE]\n\n"))
          controller.close()
        } catch (error) {
          console.error("流处理错误:", error)
          const errorMsg = "抱歉，处理您的请求时出现了问题。"
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: errorMsg })}\n\n`))
          controller.enqueue(encoder.encode("data: [DONE]\n\n"))
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    })
  } catch (error) {
    console.error("服务器错误:", error)

    // 返回流式错误响应
    const encoder = new TextEncoder()
    const fallbackReply = "抱歉，服务暂时不可用，请稍后重试。"

    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: fallbackReply })}\n\n`))
        controller.enqueue(encoder.encode("data: [DONE]\n\n"))
        controller.close()
      },
    })

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    })
  }
}

// 设置运行时配置，增加超时时间
export const runtime = "nodejs"
export const maxDuration = 60 // 60秒超时
