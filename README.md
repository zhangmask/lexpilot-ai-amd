# 智基灵-云法智擎 (LexPilot AI)

🚀 **在线体验**: [https://your-app.vercel.app](https://your-app.vercel.app)

法律问答 + 办事流程，一问即答，对非专业人士友好

## 🚀 快速启动

\`\`\`bash
# 安装依赖（只需一次）
npm install

# 启动本地开发服务器
npm run dev
\`\`\`

启动后自动打开浏览器访问 http://localhost:3000

## ✅ 验证步骤

1. **测试页面**: 访问 http://localhost:3000/test.html 验证基础功能
2. **首页**: 访问 http://localhost:3000/ 测试首页和语言切换
3. **聊天页**: 点击"立即体验"或直接访问 http://localhost:3000/chat.html

## 📁 项目结构

\`\`\`
lexpilot-ai/
├── index.html          # 首页 - 内联所有JS代码
├── chat.html          # 聊天页面 - 内联所有JS代码
├── test.html          # 测试页面 - 验证基础功能
├── .env               # 环境变量（可选）
├── package.json       # 项目配置
├── vite.config.js     # Vite配置
└── README.md          # 说明文档
\`\`\`

## 🎯 功能特性

- ✅ **双语界面**: 中文/英文无缝切换
- ✅ **实时对话**: 流式 AI 回复
- ✅ **会话管理**: 本地存储聊天历史
- ✅ **响应式设计**: 适配所有设备
- ✅ **零配置部署**: 一键上线

## 📱 页面说明

- **首页** (`/`): 产品介绍和语言切换
- **聊天页** (`/chat.html`): 主要功能界面
- **测试页** (`/test.html`): 功能验证页面

## 🔧 技术栈

- **构建工具**: Vite
- **前端**: Vanilla JavaScript (无框架依赖)
- **样式**: Tailwind CSS (CDN)
- **存储**: localStorage
- **部署**: 静态文件部署

## 📦 一键部署到 Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-username/lexpilot-ai)

### 🔧 部署步骤

1. **Fork 这个项目** 到你的 GitHub
2. **登录 Vercel** (用 GitHub 账号)
3. **点击 "New Project"**
4. **选择你 fork 的项目**
5. **点击 "Deploy"** - 完成！

### 🌐 免费部署选项

#### 1. **Vercel** (推荐) ⭐
- ✅ 完全免费
- ✅ 自动 HTTPS
- ✅ 全球 CDN
- ✅ 自动部署
- 🔗 [vercel.com](https://vercel.com)

#### 2. **Netlify**
- ✅ 免费额度充足
- ✅ 简单拖拽部署
- 🔗 [netlify.com](https://netlify.com)

#### 3. **Railway**
- ✅ 支持 Node.js
- ✅ 免费 500 小时/月
- 🔗 [railway.app](https://railway.app)

### 🔑 环境变量 (可选)

如果需要修改 API 配置，在 Vercel 后台设置：

- `XINGHUO_API_KEY`: 讯飞 API Key
- `XINGHUO_API_SECRET`: 讯飞 API Secret  
- `XINGHUO_FLOW_ID`: 讯飞 Flow ID

## 📞 技术支持

遇到问题？
- 📧 提交 Issue
- 💬 查看文档
- 🔧 本地调试

---

**Made with ❤️ for legal consultation**
