import { NextResponse } from "next/server";

export async function GET() {
  const trends = [
    { key: 'llm', name: '大语言模型', icon: '🧠', newsCount: 15, news: [
      { title: 'GPT-5发布，推理能力大幅提升', url: 'https://openai.com', snippet: '', source: 'OpenAI', date: new Date().toISOString() },
      { title: 'Claude 4在安全性和性能上取得突破', url: 'https://anthropic.com', snippet: '', source: 'Anthropic', date: new Date().toISOString() },
      { title: 'Llama 4开源，支持多模态', url: 'https://meta.com', snippet: '', source: 'Meta', date: new Date().toISOString() }
    ]},
    { key: 'multimodal', name: '多模态AI', icon: '🎨', newsCount: 12, news: [
      { title: 'Sora视频生成技术突破', url: 'https://openai.com/sora', snippet: '', source: 'OpenAI', date: new Date().toISOString() },
      { title: 'Midjourney V7发布', url: 'https://midjourney.com', snippet: '', source: 'Midjourney', date: new Date().toISOString() },
      { title: 'Gemini 2.0多模态能力领先', url: 'https://google.com', snippet: '', source: 'Google', date: new Date().toISOString() }
    ]},
    { key: 'agent', name: 'AI智能体', icon: '🤖', newsCount: 18, news: [
      { title: 'AutoGPT 2.0发布', url: 'https://autogpt.net', snippet: '', source: 'AutoGPT', date: new Date().toISOString() },
      { title: 'OpenAI推出Agent框架', url: 'https://openai.com', snippet: '', source: 'OpenAI', date: new Date().toISOString() },
      { title: 'AI Agent在企业应用中快速增长', url: 'https://techcrunch.com', snippet: '', source: 'TechCrunch', date: new Date().toISOString() }
    ]},
    { key: 'rag', name: 'RAG技术', icon: '📚', newsCount: 8, news: [
      { title: 'RAG技术在大模型应用中的最佳实践', url: 'https://arxiv.org', snippet: '', source: 'arXiv', date: new Date().toISOString() },
      { title: '向量数据库市场规模快速增长', url: 'https://techcrunch.com', snippet: '', source: 'TechCrunch', date: new Date().toISOString() },
      { title: '企业级RAG解决方案对比评测', url: 'https://medium.com', snippet: '', source: 'Medium', date: new Date().toISOString() }
    ]},
    { key: 'code', name: 'AI编程', icon: '💻', newsCount: 10, news: [
      { title: 'Cursor获得1亿美元融资', url: 'https://cursor.sh', snippet: '', source: 'Cursor', date: new Date().toISOString() },
      { title: 'GitHub Copilot推出新功能', url: 'https://github.com', snippet: '', source: 'GitHub', date: new Date().toISOString() },
      { title: 'AI编程助手市场格局分析', url: 'https://techcrunch.com', snippet: '', source: 'TechCrunch', date: new Date().toISOString() }
    ]},
    { key: 'robotics', name: 'AI机器人', icon: '🦾', newsCount: 6, news: [
      { title: '特斯拉Optimus机器人量产在即', url: 'https://tesla.com', snippet: '', source: 'Tesla', date: new Date().toISOString() },
      { title: 'Figure AI推出新一代人形机器人', url: 'https://figure.ai', snippet: '', source: 'Figure AI', date: new Date().toISOString() },
      { title: '具身智能成为AI新热点', url: 'https://nature.com', snippet: '', source: 'Nature', date: new Date().toISOString() }
    ]}
  ];

  const hotKeywords = [
    { keyword: 'GPT-4', category: '模型', count: 25 },
    { keyword: 'Claude', category: '模型', count: 20 },
    { keyword: 'Agent', category: '应用', count: 18 },
    { keyword: 'Gemini', category: '模型', count: 15 },
    { keyword: 'Midjourney', category: '图像', count: 12 },
    { keyword: 'OpenAI', category: '公司', count: 30 },
    { keyword: 'Copilot', category: '编程', count: 10 },
    { keyword: 'Llama', category: '模型', count: 8 }
  ];

  return NextResponse.json({
    success: true,
    trends,
    hotKeywords,
    analysis: '当前AI领域持续快速发展，大语言模型、多模态AI和智能体是主要热点方向。GPT、Claude等模型不断突破，AI Agent应用场景日益丰富。',
    lastUpdated: new Date().toISOString()
  });
}
