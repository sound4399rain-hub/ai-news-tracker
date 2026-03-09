import { NextResponse } from "next/server";
import { writeFile, readFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";

const CACHE_DIR = path.join(process.cwd(), ".cache");
const CACHE_FILE = path.join(CACHE_DIR, "news-cache.json");
const CACHE_DURATION = 30 * 60 * 1000;

interface CacheData { [category: string]: { data: any[]; lastUpdated: string } }

// 预设新闻数据
const fallbackNews: Record<string, any[]> = {
  general: [
    { id: 1, title: 'OpenAI发布GPT-5，推理能力大幅提升', url: 'https://openai.com', snippet: 'OpenAI最新发布的GPT-5模型在推理、创意写作和代码生成方面取得重大突破...', source: 'OpenAI', date: new Date().toISOString(), favicon: '' },
    { id: 2, title: 'Google Gemini 2.0发布，多模态能力领先', url: 'https://google.com', snippet: 'Google发布Gemini 2.0，支持更长的上下文窗口和更强的多模态理解能力...', source: 'Google', date: new Date().toISOString(), favicon: '' },
    { id: 3, title: 'Claude 4发布，安全性和性能双提升', url: 'https://anthropic.com', snippet: 'Anthropic发布Claude 4，在安全对齐和复杂推理方面取得显著进步...', source: 'Anthropic', date: new Date().toISOString(), favicon: '' }
  ],
  breakthrough: [
    { id: 1, title: 'DeepMind实现AI科学发现新突破', url: 'https://deepmind.com', snippet: 'DeepMind的AI系统首次独立发现新的数学定理...', source: 'DeepMind', date: new Date().toISOString(), favicon: '' }
  ],
  products: [
    { id: 1, title: 'Cursor获得1亿美元融资', url: 'https://cursor.sh', snippet: 'AI编程工具Cursor获得巨额融资，估值突破10亿美元...', source: 'Cursor', date: new Date().toISOString(), favicon: '' }
  ],
  research: [
    { id: 1, title: 'MIT发布最新AI研究论文', url: 'https://mit.edu', snippet: 'MIT研究人员提出新的神经网络架构，训练效率提升10倍...', source: 'MIT', date: new Date().toISOString(), favicon: '' }
  ],
  industry: [
    { id: 1, title: 'AI芯片市场规模突破1000亿美元', url: 'https://techcrunch.com', snippet: '受大模型需求推动，AI芯片市场持续高速增长...', source: 'TechCrunch', date: new Date().toISOString(), favicon: '' }
  ]
};

async function readCache(): Promise<CacheData> {
  try { if (!existsSync(CACHE_FILE)) return {}; return JSON.parse(await readFile(CACHE_FILE, "utf-8")); }
  catch { return {}; }
}

async function writeCache(cache: CacheData) {
  try { if (!existsSync(CACHE_DIR)) await mkdir(CACHE_DIR, { recursive: true }); await writeFile(CACHE_FILE, JSON.stringify(cache, null, 2)); }
  catch { }
}

// 调用不同的新闻API
async function fetchNewsFromApi(provider: string, apiKey: string, category: string): Promise<any[] | null> {
  const queries: Record<string, string> = {
    general: 'artificial intelligence OR AI OR ChatGPT OR OpenAI',
    breakthrough: 'AI breakthrough OR AI research OR deep learning',
    products: 'AI product OR AI launch OR new AI tool',
    research: 'AI research OR machine learning paper',
    industry: 'AI company OR AI startup OR AI investment'
  };
  
  const query = queries[category] || queries.general;

  try {
    if (provider === 'gnews') {
      const url = `https://gnews.io/api/v4/search?q=${encodeURIComponent(query)}&lang=en&max=15&token=${apiKey}`;
      const response = await fetch(url);
      const data = await response.json();
      if (!data.errors || data.errors.length === 0) {
        return (data.articles || []).map((article: any, index: number) => ({
          id: index + 1, title: article.title, url: article.url || '#',
          snippet: article.description || '', source: article.source?.name || '未知',
          date: article.publishedAt || new Date().toISOString(), favicon: article.image || ''
        }));
      }
    } else if (provider === 'newsapi') {
      const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&language=en&pageSize=15&apiKey=${apiKey}`;
      const response = await fetch(url);
      const data = await response.json();
      if (data.status === 'ok') {
        return (data.articles || []).map((article: any, index: number) => ({
          id: index + 1, title: article.title, url: article.url || '#',
          snippet: article.description || '', source: article.source?.name || '未知',
          date: article.publishedAt || new Date().toISOString(), favicon: article.urlToImage || ''
        }));
      }
    } else if (provider === 'currents') {
      const url = `https://api.currentsapi.services/v1/search?keywords=${encodeURIComponent(query)}&language=en&apiKey=${apiKey}`;
      const response = await fetch(url);
      const data = await response.json();
      if (data.status === 'ok') {
        return (data.news || []).map((article: any, index: number) => ({
          id: index + 1, title: article.title, url: article.url || '#',
          snippet: article.description || '', source: article.author || '未知',
          date: article.published || new Date().toISOString(), favicon: article.image || ''
        }));
      }
    } else if (provider === 'newsdata') {
      const url = `https://newsdata.io/api/1/news?apikey=${apiKey}&q=${encodeURIComponent(query)}&language=en`;
      const response = await fetch(url);
      const data = await response.json();
      if (data.status === 'success') {
        return (data.results || []).map((article: any, index: number) => ({
          id: index + 1, title: article.title, url: article.link || '#',
          snippet: article.description || '', source: article.source_id || '未知',
          date: article.pubDate || new Date().toISOString(), favicon: article.image_url || ''
        }));
      }
    }
  } catch (error) {
    console.error('新闻API请求失败:', error);
  }
  return null;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category') || 'general';
    const forceRefresh = searchParams.get('refresh') === 'true';
    
    // 从请求头获取新闻API配置
    let newsConfig = null;
    const configHeader = request.headers.get('X-News-Config');
    if (configHeader) {
      try { newsConfig = JSON.parse(configHeader); } catch {}
    }
    
    const cache = await readCache();
    const cachedData = cache[category];
    const now = Date.now();
    const cacheTime = cachedData ? new Date(cachedData.lastUpdated).getTime() : 0;
    const cacheValid = cachedData && (now - cacheTime) < CACHE_DURATION;
    
    if (cacheValid && !forceRefresh) {
      return NextResponse.json({ success: true, category, totalResults: cachedData.data.length, results: cachedData.data, lastUpdated: cachedData.lastUpdated, fromCache: true });
    }

    // 尝试使用配置的API
    if (newsConfig?.apiKey) {
      const results = await fetchNewsFromApi(newsConfig.provider, newsConfig.apiKey, category);
      if (results && results.length > 0) {
        cache[category] = { data: results, lastUpdated: new Date().toISOString() };
        await writeCache(cache);
        return NextResponse.json({ success: true, category, totalResults: results.length, results, lastUpdated: new Date().toISOString(), fromCache: false });
      }
    }

    // 尝试环境变量中的API
    const envApiKey = process.env.GNEWS_API_KEY;
    if (envApiKey) {
      const results = await fetchNewsFromApi('gnews', envApiKey, category);
      if (results && results.length > 0) {
        cache[category] = { data: results, lastUpdated: new Date().toISOString() };
        await writeCache(cache);
        return NextResponse.json({ success: true, category, totalResults: results.length, results, lastUpdated: new Date().toISOString(), fromCache: false });
      }
    }

    // 返回预设数据
    const results = fallbackNews[category] || fallbackNews.general;
    return NextResponse.json({ success: true, category, totalResults: results.length, results, lastUpdated: new Date().toISOString(), fromCache: false, cacheWarning: '使用预设数据，请配置新闻API获取实时内容' });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || '获取新闻失败' }, { status: 500 });
  }
}
