# AI 热点追踪 V2 - 使用说明

## 🚀 快速启动

### 1. 安装依赖
```bash
npm install
```

### 2. 创建 .env.local 文件
在项目根目录创建 `.env.local` 文件：
```
GNEWS_API_KEY=你的API密钥
```

### 3. 启动项目
```bash
npm run dev
```

### 4. 访问网站
打开浏览器访问 http://localhost:3000

---

## ✨ 新功能

### 🎬 AI视频技能库
- 提示词技巧
- Sora教程
- Midjourney视频
- Runway教程
- 可灵AI教程
- Stable Video Diffusion

### 🛡️ 保底方案
- API正常 → 联网搜索
- API用完 → 显示预设内容
- 网络错误 → 显示缓存内容

---

## 📁 文件结构

```
src/app/
├── api/
│   ├── ai-news/route.ts      # 新闻API
│   ├── ai-trends/route.ts    # 趋势API
│   └── ai-video-skills/route.ts  # 视频技能API（新增）
├── page.tsx                  # 主页面
├── layout.tsx
└── globals.css
```

---

## 🌐 部署到 Vercel

1. 推送代码到 GitHub
2. 在 Vercel 导入项目
3. 配置环境变量 GNEWS_API_KEY
4. 部署完成！

---

## ⚠️ 注意

- 免费API每天100次请求
- 有缓存机制，1小时内不重复请求
- API用完会自动显示预设内容
