import { NextResponse } from "next/server";
import { writeFile, readFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";

const CACHE_DIR = path.join(process.cwd(), ".cache");
const CACHE_FILE = path.join(CACHE_DIR, "video-skills-cache.json");
const CACHE_DURATION = 60 * 60 * 1000;

interface CacheData { [query: string]: { results: any[]; lastUpdated: string } }

const fallbackData: Record<string, any[]> = {
  prompt: [
    { id: 1, title: '🎬 Sora提示词终极指南', url: 'https://help.openai.com', snippet: '【核心技巧】1. 描述主体 2. 动作描述 3. 环境设定 4. 镜头语言 5. 风格指定', source: 'OpenAI', date: new Date().toISOString(), image: '' },
    { id: 2, title: '✨ AI视频提示词黄金公式', url: 'https://github.com', snippet: '【公式】主体+动作+环境+镜头+风格 【示例】A dog running in park, tracking shot, cinematic', source: 'GitHub', date: new Date().toISOString(), image: '' },
    { id: 3, title: '🎥 镜头运动提示词大全', url: 'https://youtube.com', snippet: '【基础】zoom in/out、pan left/right、tilt up/down 【进阶】dolly shot、tracking shot、POV', source: 'YouTube', date: new Date().toISOString(), image: '' },
    { id: 4, title: '💡 10个专业提示词技巧', url: 'https://medium.com', snippet: '1. 使用具体数字 2. 指定时间 3. 描述材质 4. 添加情绪 5. 控制速度', source: 'Medium', date: new Date().toISOString(), image: '' },
    { id: 5, title: '🔥 热门视频风格关键词', url: 'https://prompthero.com', snippet: '【电影】cinematic、blockbuster 【动画】anime、pixar style 【纪录片】documentary style', source: 'PromptHero', date: new Date().toISOString(), image: '' }
  ],
  sora: [
    { id: 1, title: '🎬 Sora官方提示词最佳实践', url: 'https://openai.com/sora', snippet: '【建议】1. 越详细越好 2. 使用电影术语 3. 描述物理运动 4. 时长控制', source: 'OpenAI', date: new Date().toISOString(), image: '' },
    { id: 2, title: '🎥 Sora镜头控制技巧', url: 'https://help.openai.com', snippet: '【示例】Camera slowly zooms in on the subject 【提示】使用具体镜头术语效果更好', source: 'OpenAI Help', date: new Date().toISOString(), image: '' },
    { id: 3, title: '✨ Sora高质量提示词模板', url: 'https://github.com', snippet: '【模板】A [subject] [action] in [location], [camera], [lighting], [style]', source: 'GitHub', date: new Date().toISOString(), image: '' }
  ],
  midjourney: [
    { id: 1, title: '🎨 Midjourney视频功能入门', url: 'https://midjourney.com', snippet: '【用法】/imagine prompt: [描述] --video 【时长】默认4秒 【注意】需要Pro订阅', source: 'Midjourney', date: new Date().toISOString(), image: '' },
    { id: 2, title: '✨ Midjourney动画风格关键词', url: 'https://midjourney.com/docs', snippet: '【2D】2D animation、anime 【3D】Pixar style、Disney animation 【特效】particle effects', source: 'MJ Docs', date: new Date().toISOString(), image: '' }
  ],
  runway: [
    { id: 1, title: '🚀 Runway Gen-3 Alpha指南', url: 'https://runwayml.com', snippet: '【新特性】更长视频、真实物理效果 【技巧】Motion Brush精确控制运动 【时长】最长10秒', source: 'Runway', date: new Date().toISOString(), image: '' },
    { id: 2, title: '🎨 Motion Brush使用教程', url: 'https://runwayml.com/docs', snippet: '【步骤】1.上传图片 2.画笔标记 3.设置方向 4.生成视频', source: 'Runway Docs', date: new Date().toISOString(), image: '' }
  ],
  kling: [
    { id: 1, title: '🐉 可灵AI完全指南', url: 'https://klingai.kuaishou.com', snippet: '【特点】支持中文提示词、速度快 【时长】最长2分钟 【技巧】中文描述更准确', source: '可灵AI', date: new Date().toISOString(), image: '' },
    { id: 2, title: '🇨🇳 可灵AI中文提示词技巧', url: 'https://klingai.kuaishou.com/docs', snippet: '【技巧】完整句子+风格词+镜头描述+氛围指定', source: '可灵文档', date: new Date().toISOString(), image: '' }
  ],
  jimeng: [
    { id: 1, title: '🎵 即梦AI完全使用指南', url: 'https://jimeng.jianying.com', snippet: '【简介】字节跳动推出的AI视频生成工具 【特点】支持中文提示词、生成速度快', source: '即梦AI', date: new Date().toISOString(), image: '' },
    { id: 2, title: '✨ 即梦AI提示词技巧', url: 'https://jimeng.jianying.com/docs', snippet: '【技巧1】使用完整中文句子 【技巧2】添加风格词：电影感、动漫风、国风', source: '即梦AI文档', date: new Date().toISOString(), image: '' }
  ],
  jianying: [
    { id: 1, title: '✂️ 剪映AI功能完全指南', url: 'https://www.capcut.cn', snippet: '【功能】AI文案、AI配音、AI字幕、AI特效、AI视频生成', source: '剪映', date: new Date().toISOString(), image: '' },
    { id: 2, title: '🎤 剪映AI配音使用技巧', url: 'https://www.capcut.cn/docs', snippet: '【功能】文本转语音，支持多种音色 【技巧】添加标点控制停顿', source: '剪映文档', date: new Date().toISOString(), image: '' }
  ],
  stable: [
    { id: 1, title: '🤗 Stable Video Diffusion入门', url: 'https://stability.ai', snippet: '【特点】完全开源、可本地部署 【版本】SVD和SVD-XT 【时长】14-25帧', source: 'Stability AI', date: new Date().toISOString(), image: '' },
    { id: 2, title: '⚙️ SVD参数详解', url: 'https://huggingface.co', snippet: '【关键参数】motion_bucket_id(1-255)控制运动强度 【fps】帧率7-15', source: 'HuggingFace', date: new Date().toISOString(), image: '' }
  ]
};

const categoryPrompts: Record<string, string> = {
  prompt: 'AI视频生成提示词技巧和最佳实践，包括Sora、Runway、Midjourney等工具的提示词写法',
  sora: 'OpenAI Sora视频生成的提示词技巧、镜头控制、风格设置教程',
  midjourney: 'Midjourney视频功能和动画生成的提示词技巧',
  runway: 'Runway Gen-3视频生成教程，Motion Brush使用技巧',
  kling: '可灵AI视频生成中文提示词技巧',
  jimeng: '即梦AI视频生成提示词技巧，字节跳动AI视频工具',
  jianying: '剪映AI功能使用教程，AI配音、AI文案、AI特效',
  stable: 'Stable Video Diffusion使用教程和参数设置'
};

async function readCache(): Promise<CacheData> {
  try { if (!existsSync(CACHE_FILE)) return {}; return JSON.parse(await readFile(CACHE_FILE, "utf-8")); }
  catch { return {}; }
}

async function writeCache(cache: CacheData) {
  try { if (!existsSync(CACHE_DIR)) await mkdir(CACHE_DIR, { recursive: true }); await writeFile(CACHE_FILE, JSON.stringify(cache, null, 2)); }
  catch { }
}

async function callLLMApi(config: { provider: string; apiKey: string; model: string; baseUrl?: string }, query: string): Promise<any[] | null> {
  const { provider, apiKey, model, baseUrl } = config;
  
  const apiConfigs: Record<string, { url: string; headerKey: string }> = {
    openai: { url: baseUrl || 'https://api.openai.com/v1/chat/completions', headerKey: 'Authorization' },
    anthropic: { url: 'https://api.anthropic.com/v1/messages', headerKey: 'x-api-key' },
    google: { url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent', headerKey: 'key' },
    mistral: { url: 'https://api.mistral.ai/v1/chat/completions', headerKey: 'Authorization' },
    groq: { url: 'https://api.groq.com/openai/v1/chat/completions', headerKey: 'Authorization' },
    together: { url: 'https://api.together.xyz/v1/chat/completions', headerKey: 'Authorization' },
    deepseek: { url: baseUrl || 'https://api.deepseek.com/v1/chat/completions', headerKey: 'Authorization' },
    zhipu: { url: 'https://open.bigmodel.cn/api/paas/v4/chat/completions', headerKey: 'Authorization' },
    moonshot: { url: 'https://api.moonshot.cn/v1/chat/completions', headerKey: 'Authorization' },
    qwen: { url: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', headerKey: 'Authorization' },
    yi: { url: 'https://api.lingyiwanwu.com/v1/chat/completions', headerKey: 'Authorization' },
    baidu: { url: 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop/chat/completions', headerKey: 'Authorization' },
    doubao: { url: 'https://ark.cn-beijing.volces.com/api/v3/chat/completions', headerKey: 'Authorization' },
  };

  const apiConfig = apiConfigs[provider];
  if (!apiConfig) return null;

  const categoryDesc = categoryPrompts[query] || categoryPrompts.prompt;
  
  const systemPrompt = `你是一个AI视频技能专家。请生成5条关于"${categoryDesc}"的实用技巧。
每条技巧包含：标题、详细内容描述、来源。
请用JSON数组格式返回，格式如下：
[
  {"title": "标题", "snippet": "详细内容描述", "source": "来源"}
]
只返回JSON数组，不要其他内容。`;

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    
    if (apiConfig.headerKey === 'Authorization') {
      headers['Authorization'] = `Bearer ${apiKey}`;
    } else if (apiConfig.headerKey === 'x-api-key') {
      headers['x-api-key'] = apiKey;
    } else if (apiConfig.headerKey === 'key') {
      // Google uses key in URL
    }

    const body: any = {
      model: model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `请生成关于"${query}"的5条AI视频技能技巧。` }
      ],
      temperature: 0.7,
      max_tokens: 2000
    };

    let url = apiConfig.url;
    if (provider === 'google') {
      url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    }

    const response = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
    if (!response.ok) return null;

    const data = await response.json();
    let content = '';
    
    if (provider === 'google') {
      content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else if (provider === 'anthropic') {
      content = data.content?.[0]?.text || '';
    } else {
      content = data.choices?.[0]?.message?.content || '';
    }
    
    try {
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const items = JSON.parse(jsonMatch[0]);
        return items.map((item: any, index: number) => ({
          id: index + 1,
          title: item.title || '技巧',
          url: item.url || '#',
          snippet: item.snippet || item.content || '',
          source: item.source || 'AI生成',
          date: new Date().toISOString(),
          image: ''
        }));
      }
    } catch { }
    return null;
  } catch { return null; }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q') || 'prompt';
  
  let apiConfig = null;
  const configHeader = request.headers.get('X-API-Config');
  if (configHeader) {
    try { apiConfig = JSON.parse(configHeader); } catch { }
  }

  const cache = await readCache();
  const cachedData = cache[query];
  const now = Date.now();
  const cacheTime = cachedData ? new Date(cachedData.lastUpdated).getTime() : 0;
  const cacheValid = cachedData && (now - cacheTime) < CACHE_DURATION;
  
  if (cacheValid && cachedData.results.length > 0) {
    return NextResponse.json({ success: true, query, results: cachedData.results, lastUpdated: cachedData.lastUpdated, fromCache: true, source: 'cache' });
  }

  if (apiConfig?.apiKey) {
    const llmResults = await callLLMApi(apiConfig, query);
    if (llmResults && llmResults.length > 0) {
      cache[query] = { results: llmResults, lastUpdated: new Date().toISOString() };
      await writeCache(cache);
      return NextResponse.json({ success: true, query, results: llmResults, lastUpdated: new Date().toISOString(), fromCache: false, source: 'llm' });
    }
  }

  const newsApiKey = process.env.GNEWS_API_KEY;
  if (newsApiKey) {
    try {
      const queries: Record<string, string> = {
        prompt: 'AI video prompt OR Sora prompt', sora: 'Sora AI video tutorial',
        midjourney: 'Midjourney video tutorial', runway: 'Runway Gen-3 tutorial',
        kling: 'Kling AI video', jimeng: '即梦AI教程', jianying: '剪映AI教程', stable: 'Stable Video Diffusion tutorial'
      };
      const url = `https://gnews.io/api/v4/search?q=${encodeURIComponent(queries[query] || queries.prompt)}&lang=en&max=10&token=${newsApiKey}`;
      const response = await fetch(url);
      const data = await response.json();
      if (!data.errors || data.errors.length === 0) {
        const results = (data.articles || []).map((article: any, index: number) => ({
          id: index + 1, title: article.title || '', url: article.url || '#',
          snippet: article.description || '', source: article.source?.name || '未知',
          date: article.publishedAt || new Date().toISOString(), image: article.image || ''
        }));
        if (results.length > 0) {
          cache[query] = { results, lastUpdated: new Date().toISOString() };
          await writeCache(cache);
          return NextResponse.json({ success: true, query, results, lastUpdated: new Date().toISOString(), fromCache: false, source: 'news_api' });
        }
      }
    } catch { }
  }

  const results = fallbackData[query] || fallbackData.prompt;
  return NextResponse.json({ success: true, query, results, lastUpdated: new Date().toISOString(), fromCache: false, source: 'fallback' });
}
