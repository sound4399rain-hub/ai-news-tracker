'use client'

import { useState, useEffect, useCallback } from 'react'

interface NewsItem { id: number; title: string; url: string; snippet: string; source: string; date: string; favicon: string }
interface NewsResponse { success: boolean; category: string; totalResults: number; results: NewsItem[]; lastUpdated: string; fromCache?: boolean; cacheWarning?: string; error?: string }
interface TrendItem { key: string; name: string; icon: string; newsCount: number; news: { title: string; url: string; snippet: string; source: string; date: string }[] }
interface KeywordItem { keyword: string; category: string; count: number }
interface TrendsResponse { success: boolean; trends: TrendItem[]; hotKeywords: KeywordItem[]; analysis: string; lastUpdated: string; error?: string }
interface VideoSkill { id: number; title: string; url: string; snippet: string; source: string; date: string; image: string }
interface VideoSkillsResponse { success: boolean; query: string; results: VideoSkill[]; lastUpdated: string }

// 大模型API提供商配置
const llmProviders = [
  { id: 'openai', name: 'OpenAI', url: 'https://platform.openai.com', docs: 'https://platform.openai.com/api-keys', models: ['gpt-4o', 'gpt-4-turbo', 'gpt-3.5-turbo'], region: '国外' },
  { id: 'anthropic', name: 'Anthropic (Claude)', url: 'https://console.anthropic.com', docs: 'https://console.anthropic.com/settings/keys', models: ['claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku'], region: '国外' },
  { id: 'google', name: 'Google AI (Gemini)', url: 'https://ai.google.dev', docs: 'https://ai.google.dev/gemini-api/docs/api-key', models: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-pro'], region: '国外' },
  { id: 'mistral', name: 'Mistral AI', url: 'https://console.mistral.ai', docs: 'https://console.mistral.ai/api-keys', models: ['mistral-large-latest', 'mistral-medium', 'mistral-small-latest', 'codestral-latest'], region: '国外' },
  { id: 'groq', name: 'Groq', url: 'https://console.groq.com', docs: 'https://console.groq.com/keys', models: ['llama-3.1-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768'], region: '国外' },
  { id: 'together', name: 'Together AI', url: 'https://api.together.xyz', docs: 'https://docs.together.ai', models: ['meta-llama/Llama-3-70b-chat-hf', 'mistralai/Mixtral-8x7B-Instruct-v0.1'], region: '国外' },
  { id: 'deepseek', name: '深度求索', url: 'https://platform.deepseek.com', docs: 'https://platform.deepseek.com/api_keys', models: ['deepseek-chat', 'deepseek-coder'], region: '国内' },
  { id: 'zhipu', name: '智谱AI (GLM)', url: 'https://open.bigmodel.cn', docs: 'https://open.bigmodel.cn/overview', models: ['glm-4', 'glm-4-flash', 'glm-3-turbo'], region: '国内' },
  { id: 'moonshot', name: '月之暗面', url: 'https://platform.moonshot.cn', docs: 'https://platform.moonshot.cn/docs', models: ['moonshot-v1-8k', 'moonshot-v1-32k', 'moonshot-v1-128k'], region: '国内' },
  { id: 'qwen', name: '阿里云通义千问', url: 'https://dashscope.console.aliyun.com', docs: 'https://help.aliyun.com/zh/dashscope', models: ['qwen-max', 'qwen-plus', 'qwen-turbo'], region: '国内' },
  { id: 'yi', name: '零一万物', url: 'https://platform.lingyiwanwu.com', docs: 'https://platform.lingyiwanwu.com/docs', models: ['yi-large', 'yi-medium', 'yi-spark'], region: '国内' },
  { id: 'baidu', name: '百度文心一言', url: 'https://console.bce.baidu.com/qianfan', docs: 'https://cloud.baidu.com/doc/WENXINWORKSHOP/index.html', models: ['ernie-4.0-8k', 'ernie-3.5-8k', 'ernie-speed-8k'], region: '国内' },
  { id: 'spark', name: '讯飞星火', url: 'https://xinghuo.xfyun.cn', docs: 'https://www.xfyun.cn/doc/spark', models: ['generalv3.5', 'generalv3', 'generalv2'], region: '国内' },
  { id: 'doubao', name: '字节跳动豆包', url: 'https://console.volcengine.com/ark', docs: 'https://www.volcengine.com/docs/82379', models: ['doubao-pro-4k', 'doubao-lite-4k'], region: '国内' }
]

// 新闻API提供商配置
const newsProviders = [
  { id: 'gnews', name: 'GNews', url: 'https://gnews.io', docs: 'https://gnews.io/dashboard', freeQuota: '100次/天', region: '国外' },
  { id: 'newsapi', name: 'NewsAPI', url: 'https://newsapi.org', docs: 'https://newsapi.org/register', freeQuota: '100次/天', region: '国外' },
  { id: 'mediastack', name: 'MediaStack', url: 'https://mediastack.com', docs: 'https://mediastack.com/product', freeQuota: '500次/月', region: '国外' },
  { id: 'currents', name: 'Currents API', url: 'https://currentsapi.services', docs: 'https://currentsapi.services/register', freeQuota: '600次/天', region: '国外' },
  { id: 'worldnews', name: 'World News API', url: 'https://worldnewsapi.com', docs: 'https://worldnewsapi.com/pricing', freeQuota: '100次/天', region: '国外' },
  { id: 'newsdata', name: 'NewsData.io', url: 'https://newsdata.io', docs: 'https://newsdata.io/register', freeQuota: '200次/天', region: '国外' }
]

interface LlmConfig {
  provider: string
  apiKey: string
  model: string
  baseUrl?: string
}

interface NewsConfig {
  provider: string
  apiKey: string
}

const categories = [
  { key: 'general', label: '🔥 综合热点', desc: 'AI领域最新动态' },
  { key: 'breakthrough', label: '💡 技术突破', desc: '前沿技术进展' },
  { key: 'products', label: '🚀 产品发布', desc: '新产品新功能' },
  { key: 'research', label: '📚 学术研究', desc: '论文与研究' },
  { key: 'industry', label: '🏢 行业动态', desc: '企业商业新闻' }
]

const videoCategories = [
  { key: 'prompt', label: '📝 提示词技巧', icon: '✍️' },
  { key: 'sora', label: '🎬 Sora', icon: '🎥' },
  { key: 'midjourney', label: '🎨 Midjourney', icon: '🖼️' },
  { key: 'runway', label: '🚀 Runway', icon: '✨' },
  { key: 'kling', label: '🇨🇳 可灵AI', icon: '🐉' },
  { key: 'jimeng', label: '🎵 即梦AI', icon: '🎵' },
  { key: 'jianying', label: '✂️ 剪映AI', icon: '✂️' },
  { key: 'stable', label: '🤗 Stable Video', icon: '📹' }
]

const categoryColors: Record<string, string> = { '模型': '#60a5fa', '视频': '#f472b6', '图像': '#a78bfa', '应用': '#34d399', '技术': '#fbbf24', '机器人': '#fb923c', '编程': '#2dd4bf', '生态': '#f87171', '公司': '#94a3b8' }

export default function Home() {
  const [news, setNews] = useState<NewsItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeCategory, setActiveCategory] = useState('general')
  const [lastUpdated, setLastUpdated] = useState<string>('')
  const [refreshing, setRefreshing] = useState(false)
  const [fromCache, setFromCache] = useState(false)
  const [cacheWarning, setCacheWarning] = useState<string | null>(null)
  const [trends, setTrends] = useState<TrendItem[]>([])
  const [hotKeywords, setHotKeywords] = useState<KeywordItem[]>([])
  const [analysis, setAnalysis] = useState('')
  const [trendsLoading, setTrendsLoading] = useState(true)
  const [showTrends, setShowTrends] = useState(true)
  const [expandedTrends, setExpandedTrends] = useState<string[]>([])
  const [videoSkills, setVideoSkills] = useState<VideoSkill[]>([])
  const [videoLoading, setVideoLoading] = useState(false)
  const [activeVideoCategory, setActiveVideoCategory] = useState('prompt')
  const [showVideoSkills, setShowVideoSkills] = useState(true)
  
  // 设置面板状态
  const [showSettings, setShowSettings] = useState(false)
  const [settingsTab, setSettingsTab] = useState<'news' | 'llm'>('news')
  const [llmConfig, setLlmConfig] = useState<LlmConfig>({ provider: 'openai', apiKey: '', model: '' })
  const [newsConfig, setNewsConfig] = useState<NewsConfig>({ provider: 'gnews', apiKey: '' })
  const [testingApi, setTestingApi] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [detectedModels, setDetectedModels] = useState<string[]>([])

  // 从本地存储加载配置
  useEffect(() => {
    const savedLlmConfig = localStorage.getItem('ai-llm-config')
    if (savedLlmConfig) {
      try { setLlmConfig(JSON.parse(savedLlmConfig)) } catch {}
    }
    const savedNewsConfig = localStorage.getItem('ai-news-config')
    if (savedNewsConfig) {
      try { setNewsConfig(JSON.parse(savedNewsConfig)) } catch {}
    }
  }, [])

  // 保存配置到本地存储
  const saveLlmConfig = (config: LlmConfig) => {
    setLlmConfig(config)
    localStorage.setItem('ai-llm-config', JSON.stringify(config))
  }

  const saveNewsConfig = (config: NewsConfig) => {
    setNewsConfig(config)
    localStorage.setItem('ai-news-config', JSON.stringify(config))
  }

  // 测试API连接
  const testApiConnection = async () => {
    if (settingsTab === 'news') {
      if (!newsConfig.apiKey) { setTestResult({ success: false, message: '请先输入新闻API Key' }); return }
    } else {
      if (!llmConfig.apiKey) { setTestResult({ success: false, message: '请先输入大模型API Key' }); return }
    }
    
    setTestingApi(true)
    setTestResult(null)
    
    try {
      const config = settingsTab === 'news' ? newsConfig : llmConfig
      const response = await fetch('/api/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...config, type: settingsTab })
      })
      const data = await response.json()
      
      if (data.success) {
        setTestResult({ success: true, message: `连接成功！${data.model || '已验证'}` })
        if (data.models) setDetectedModels(data.models)
      } else {
        setTestResult({ success: false, message: data.error || '连接失败' })
      }
    } catch {
      setTestResult({ success: false, message: '网络错误，请检查API地址' })
    } finally {
      setTestingApi(false)
    }
  }

  // 自动检测模型
  const detectModels = async () => {
    if (!llmConfig.apiKey) { setTestResult({ success: false, message: '请先输入API Key' }); return }
    
    setTestingApi(true)
    setDetectedModels([])
    
    try {
      const response = await fetch('/api/detect-models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(llmConfig)
      })
      const data = await response.json()
      
      if (data.success && data.models?.length > 0) {
        setDetectedModels(data.models)
        setTestResult({ success: true, message: `检测到 ${data.models.length} 个可用模型` })
      } else {
        setTestResult({ success: false, message: '未检测到可用模型' })
      }
    } catch {
      setTestResult({ success: false, message: '检测失败' })
    } finally {
      setTestingApi(false)
    }
  }

  const fetchNews = useCallback(async (category: string, forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true); else setLoading(true)
    setError(null); setCacheWarning(null)
    try {
      const configStr = localStorage.getItem('ai-news-config')
      const config = configStr ? JSON.parse(configStr) : null
      
      const url = forceRefresh 
        ? `/api/ai-news?category=${category}&refresh=true` 
        : `/api/ai-news?category=${category}`
      
      const response = await fetch(url, {
        headers: config?.apiKey ? { 'X-News-Config': JSON.stringify(config) } : {}
      })
      const data: NewsResponse = await response.json()
      if (data.success) { setNews(data.results); setLastUpdated(data.lastUpdated); setFromCache(data.fromCache || false); if (data.cacheWarning) setCacheWarning(data.cacheWarning) }
      else setError(data.error || '获取新闻失败')
    } catch { setError('网络错误') }
    finally { setLoading(false); setRefreshing(false) }
  }, [])

  const fetchTrends = useCallback(async () => {
    setTrendsLoading(true)
    try {
      const response = await fetch('/api/ai-trends')
      const data: TrendsResponse = await response.json()
      if (data.success) { setTrends(data.trends); setHotKeywords(data.hotKeywords); setAnalysis(data.analysis) }
    } catch { } finally { setTrendsLoading(false) }
  }, [])

  const fetchVideoSkills = useCallback(async (category: string) => {
    setVideoLoading(true)
    try {
      const configStr = localStorage.getItem('ai-llm-config')
      const config = configStr ? JSON.parse(configStr) : null
      
      const response = await fetch(`/api/ai-video-skills?q=${category}`, {
        headers: config?.apiKey ? { 'X-API-Config': JSON.stringify(config) } : {}
      })
      const data: VideoSkillsResponse = await response.json()
      if (data.success) setVideoSkills(data.results)
    } catch { } finally { setVideoLoading(false) }
  }, [])

  useEffect(() => { fetchNews(activeCategory); fetchTrends(); fetchVideoSkills(activeVideoCategory) }, [activeCategory, fetchNews, fetchTrends, activeVideoCategory, fetchVideoSkills])

  const handleRefresh = () => { fetchNews(activeCategory, true); fetchTrends(); fetchVideoSkills(activeVideoCategory) }

  const toggleTrend = (key: string) => {
    if (expandedTrends.includes(key)) setExpandedTrends(expandedTrends.filter(k => k !== key))
    else setExpandedTrends([...expandedTrends, key])
  }

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr); if (isNaN(date.getTime())) return dateStr
      const now = new Date(); const diff = now.getTime() - date.getTime()
      const hours = Math.floor(diff / (1000 * 60 * 60)); const days = Math.floor(hours / 24)
      if (hours < 1) return '刚刚'; if (hours < 24) return `${hours}小时前`; if (days < 7) return `${days}天前`
      return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
    } catch { return dateStr }
  }

  const getDomainName = (url: string) => { try { return new URL(url).hostname.replace('www.', '') } catch { return url } }

  const currentLlmProvider = llmProviders.find(p => p.id === llmConfig.provider)
  const currentNewsProvider = newsProviders.find(p => p.id === newsConfig.provider)

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0f0f23 0%, #1a1a3e 50%, #0f0f23 100%)', color: '#fff', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
      {/* 头部 */}
      <header style={{ background: 'rgba(255, 255, 255, 0.03)', backdropFilter: 'blur(10px)', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', padding: '1.5rem 2rem', position: 'sticky', top: 0, zIndex: 100 }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0, background: 'linear-gradient(90deg, #60a5fa, #a78bfa, #f472b6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '2rem' }}>🤖</span>AI 热点追踪
            </h1>
            <p style={{ color: 'rgba(255, 255, 255, 0.6)', margin: '0.25rem 0 0 0', fontSize: '0.875rem' }}>实时获取AI领域最新动态与技术趋势</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {lastUpdated && <span style={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '0.75rem' }}>更新于 {formatDate(lastUpdated)}{fromCache && <span style={{ color: '#fbbf24', marginLeft: '0.5rem' }}>(缓存)</span>}</span>}
            <button onClick={() => setShowSettings(true)} style={{ background: 'rgba(255, 255, 255, 0.1)', border: 'none', borderRadius: '0.5rem', padding: '0.5rem', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }} title="设置">⚙️</button>
            <button onClick={handleRefresh} disabled={refreshing} style={{ background: refreshing ? 'rgba(96, 165, 250, 0.3)' : 'linear-gradient(135deg, #3b82f6, #8b5cf6)', border: 'none', borderRadius: '0.5rem', padding: '0.625rem 1.25rem', color: '#fff', fontWeight: 600, cursor: refreshing ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
              <span>🔄</span>{refreshing ? '刷新中...' : '刷新'}
            </button>
          </div>
        </div>
      </header>

      {/* 设置面板 */}
      {showSettings && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'linear-gradient(135deg, #1e1e3f, #141428)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '1rem', padding: '2rem', maxWidth: '750px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>⚙️ API 设置</h2>
              <button onClick={() => setShowSettings(false)} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '0.5rem', padding: '0.5rem 1rem', color: '#fff', cursor: 'pointer', fontWeight: 600 }}>关闭</button>
            </div>

            {/* 标签切换 */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
              <button onClick={() => { setSettingsTab('news'); setTestResult(null); }} style={{ flex: 1, background: settingsTab === 'news' ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)' : 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '0.5rem', padding: '0.75rem', color: '#fff', fontWeight: 600, cursor: 'pointer', fontSize: '0.95rem' }}>
                📰 新闻API
              </button>
              <button onClick={() => { setSettingsTab('llm'); setTestResult(null); }} style={{ flex: 1, background: settingsTab === 'llm' ? 'linear-gradient(135deg, #ec4899, #8b5cf6)' : 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '0.5rem', padding: '0.75rem', color: '#fff', fontWeight: 600, cursor: 'pointer', fontSize: '0.95rem' }}>
                🤖 大模型API
              </button>
            </div>

            {/* 新闻API设置 */}
            {settingsTab === 'news' && (
              <>
                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.75rem', fontWeight: 600, fontSize: '0.95rem' }}>选择新闻API提供商</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem' }}>
                    {newsProviders.map(provider => (
                      <button key={provider.id} onClick={() => { setNewsConfig({ ...newsConfig, provider: provider.id }); setTestResult(null); }} style={{ width: '100%', background: newsConfig.provider === provider.id ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)' : 'rgba(255,255,255,0.08)', border: newsConfig.provider === provider.id ? 'none' : '1px solid rgba(255,255,255,0.15)', borderRadius: '0.5rem', padding: '0.75rem', color: '#fff', cursor: 'pointer', textAlign: 'left', fontSize: '0.85rem' }}>
                        <div style={{ fontWeight: 600 }}>{provider.name}</div>
                        <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.6)', marginTop: '0.25rem' }}>免费: {provider.freeQuota}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {currentNewsProvider && (
                  <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: '0.75rem', padding: '1rem', marginBottom: '1.5rem', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <span style={{ fontWeight: 600, fontSize: '1rem' }}>{currentNewsProvider.name}</span>
                      <span style={{ background: 'rgba(52, 211, 153, 0.25)', color: '#34d399', padding: '0.25rem 0.75rem', borderRadius: '1rem', fontSize: '0.75rem', fontWeight: 600 }}>{currentNewsProvider.freeQuota}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '1.25rem', fontSize: '0.875rem' }}>
                      <a href={currentNewsProvider.url} target="_blank" rel="noopener noreferrer" style={{ color: '#60a5fa', textDecoration: 'none' }}>🌐 官网</a>
                      <a href={currentNewsProvider.docs} target="_blank" rel="noopener noreferrer" style={{ color: '#60a5fa', textDecoration: 'none' }}>🔑 获取API Key</a>
                    </div>
                  </div>
                )}

                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.95rem' }}>新闻API Key</label>
                  <input type="password" value={newsConfig.apiKey} onChange={(e) => { setNewsConfig({ ...newsConfig, apiKey: e.target.value }); setTestResult(null); }} placeholder="输入你的新闻API Key" style={{ width: '100%', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '0.5rem', padding: '0.875rem', color: '#fff', fontSize: '0.9rem', boxSizing: 'border-box' }} />
                </div>

                <button onClick={testApiConnection} disabled={testingApi} style={{ width: '100%', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', border: 'none', borderRadius: '0.5rem', padding: '0.875rem', color: '#fff', fontWeight: 600, cursor: testingApi ? 'not-allowed' : 'pointer', opacity: testingApi ? 0.7 : 1, fontSize: '0.95rem', marginBottom: '1rem' }}>
                  {testingApi ? '测试中...' : '🔗 测试新闻API连接'}
                </button>

                <button onClick={() => { saveNewsConfig(newsConfig); setShowSettings(false); }} style={{ width: '100%', background: 'linear-gradient(135deg, #34d399, #10b981)', border: 'none', borderRadius: '0.5rem', padding: '0.875rem', color: '#fff', fontWeight: 600, cursor: 'pointer', fontSize: '1rem' }}>
                  💾 保存新闻API设置
                </button>
              </>
            )}

            {/* 大模型API设置 */}
            {settingsTab === 'llm' && (
              <>
                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.75rem', fontWeight: 600, fontSize: '0.95rem' }}>选择大模型API提供商</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: '#60a5fa', marginBottom: '0.5rem', fontWeight: 600 }}>🌍 国外提供商</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                        {llmProviders.filter(p => p.region === '国外').map(provider => (
                          <button key={provider.id} onClick={() => { setLlmConfig({ ...llmConfig, provider: provider.id, model: provider.models[0] }); setDetectedModels([]); setTestResult(null); }} style={{ width: '100%', background: llmConfig.provider === provider.id ? 'linear-gradient(135deg, #ec4899, #8b5cf6)' : 'rgba(255,255,255,0.08)', border: llmConfig.provider === provider.id ? 'none' : '1px solid rgba(255,255,255,0.15)', borderRadius: '0.5rem', padding: '0.5rem 0.75rem', color: '#fff', cursor: 'pointer', textAlign: 'left', fontSize: '0.85rem' }}>{provider.name}</button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: '#34d399', marginBottom: '0.5rem', fontWeight: 600 }}>🇨🇳 国内提供商</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                        {llmProviders.filter(p => p.region === '国内').map(provider => (
                          <button key={provider.id} onClick={() => { setLlmConfig({ ...llmConfig, provider: provider.id, model: provider.models[0] }); setDetectedModels([]); setTestResult(null); }} style={{ width: '100%', background: llmConfig.provider === provider.id ? 'linear-gradient(135deg, #ec4899, #8b5cf6)' : 'rgba(255,255,255,0.08)', border: llmConfig.provider === provider.id ? 'none' : '1px solid rgba(255,255,255,0.15)', borderRadius: '0.5rem', padding: '0.5rem 0.75rem', color: '#fff', cursor: 'pointer', textAlign: 'left', fontSize: '0.85rem' }}>{provider.name}</button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {currentLlmProvider && (
                  <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: '0.75rem', padding: '1rem', marginBottom: '1.5rem', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <span style={{ fontWeight: 600, fontSize: '1rem' }}>{currentLlmProvider.name}</span>
                      <span style={{ background: currentLlmProvider.region === '国内' ? 'rgba(52, 211, 153, 0.25)' : 'rgba(96, 165, 250, 0.25)', color: currentLlmProvider.region === '国内' ? '#34d399' : '#60a5fa', padding: '0.25rem 0.75rem', borderRadius: '1rem', fontSize: '0.75rem', fontWeight: 600 }}>{currentLlmProvider.region}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '1.25rem', fontSize: '0.875rem' }}>
                      <a href={currentLlmProvider.url} target="_blank" rel="noopener noreferrer" style={{ color: '#60a5fa', textDecoration: 'none' }}>🌐 官网</a>
                      <a href={currentLlmProvider.docs} target="_blank" rel="noopener noreferrer" style={{ color: '#60a5fa', textDecoration: 'none' }}>📖 API文档</a>
                    </div>
                  </div>
                )}

                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.95rem' }}>大模型API Key</label>
                  <input type="password" value={llmConfig.apiKey} onChange={(e) => { setLlmConfig({ ...llmConfig, apiKey: e.target.value }); setTestResult(null); }} placeholder="输入你的API Key" style={{ width: '100%', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '0.5rem', padding: '0.875rem', color: '#fff', fontSize: '0.9rem', boxSizing: 'border-box' }} />
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.95rem' }}>自定义API地址 (可选)</label>
                  <input type="text" value={llmConfig.baseUrl || ''} onChange={(e) => setLlmConfig({ ...llmConfig, baseUrl: e.target.value })} placeholder="例如: https://api.openai.com/v1" style={{ width: '100%', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '0.5rem', padding: '0.875rem', color: '#fff', fontSize: '0.9rem', boxSizing: 'border-box' }} />
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.95rem' }}>选择模型</label>
                  <select value={llmConfig.model} onChange={(e) => setLlmConfig({ ...llmConfig, model: e.target.value })} style={{ width: '100%', background: '#252545', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '0.5rem', padding: '0.875rem', color: '#fff', fontSize: '0.9rem', cursor: 'pointer' }}>
                    {(detectedModels.length > 0 ? detectedModels : currentLlmProvider?.models || []).map(m => (
                      <option key={m} value={m} style={{ background: '#252545', color: '#fff', padding: '0.5rem' }}>{m}</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                  <button onClick={testApiConnection} disabled={testingApi} style={{ flex: 1, background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', border: 'none', borderRadius: '0.5rem', padding: '0.875rem', color: '#fff', fontWeight: 600, cursor: testingApi ? 'not-allowed' : 'pointer', opacity: testingApi ? 0.7 : 1, fontSize: '0.9rem' }}>
                    {testingApi ? '测试中...' : '🔗 测试连接'}
                  </button>
                  <button onClick={detectModels} disabled={testingApi} style={{ flex: 1, background: 'linear-gradient(135deg, #34d399, #10b981)', border: 'none', borderRadius: '0.5rem', padding: '0.875rem', color: '#fff', fontWeight: 600, cursor: testingApi ? 'not-allowed' : 'pointer', opacity: testingApi ? 0.7 : 1, fontSize: '0.9rem' }}>
                    {testingApi ? '检测中...' : '🔍 自动检测模型'}
                  </button>
                </div>

                <button onClick={() => { saveLlmConfig(llmConfig); setShowSettings(false); }} style={{ width: '100%', background: 'linear-gradient(135deg, #ec4899, #8b5cf6)', border: 'none', borderRadius: '0.5rem', padding: '0.875rem', color: '#fff', fontWeight: 600, cursor: 'pointer', fontSize: '1rem' }}>
                  💾 保存大模型API设置
                </button>
              </>
            )}

            {/* 测试结果 */}
            {testResult && (
              <div style={{ background: testResult.success ? 'rgba(52, 211, 153, 0.15)' : 'rgba(239, 68, 68, 0.15)', border: `1px solid ${testResult.success ? 'rgba(52, 211, 153, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`, borderRadius: '0.5rem', padding: '0.875rem', marginTop: '1rem', color: testResult.success ? '#34d399' : '#f87171', fontSize: '0.875rem', fontWeight: 500 }}>
                {testResult.success ? '✅' : '❌'} {testResult.message}
              </div>
            )}

            {/* 说明 */}
            <div style={{ marginTop: '1.25rem', padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '0.5rem', fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <p style={{ margin: '0 0 0.5rem 0', fontWeight: 600 }}>💡 说明</p>
              <ul style={{ margin: 0, paddingLeft: '1.25rem', lineHeight: 1.6 }}>
                <li>所有API Key保存在浏览器本地，不会上传到服务器</li>
                <li><strong>新闻API</strong>：用于获取AI新闻热点</li>
                <li><strong>大模型API</strong>：用于AI视频技能库生成内容</li>
                <li>未配置API时，将显示预设内容</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* AI视频技能板块 */}
      {showVideoSkills && (
        <section style={{ background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.1), rgba(139, 92, 246, 0.1))', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', padding: '1.5rem 2rem' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>🎬</span>AI视频技能库 
                {llmConfig.apiKey && <span style={{ fontSize: '0.7rem', background: 'rgba(52, 211, 153, 0.2)', color: '#34d399', padding: '0.125rem 0.5rem', borderRadius: '1rem' }}>AI增强</span>}
              </h2>
              <button onClick={() => setShowVideoSkills(false)} style={{ background: 'rgba(255, 255, 255, 0.1)', border: 'none', borderRadius: '0.375rem', padding: '0.375rem 0.75rem', color: 'rgba(255, 255, 255, 0.6)', cursor: 'pointer', fontSize: '0.75rem' }}>收起</button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
              {videoCategories.map(cat => (
                <button key={cat.key} onClick={() => setActiveVideoCategory(cat.key)} style={{ background: activeVideoCategory === cat.key ? 'linear-gradient(135deg, #ec4899, #8b5cf6)' : 'rgba(255, 255, 255, 0.05)', border: activeVideoCategory === cat.key ? 'none' : '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '2rem', padding: '0.5rem 1rem', color: '#fff', cursor: 'pointer', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><span>{cat.icon}</span>{cat.label}</button>
              ))}
            </div>
            {videoLoading ? <div style={{ textAlign: 'center', padding: '2rem', color: 'rgba(255, 255, 255, 0.5)' }}>加载中...</div> : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
                {videoSkills.map((skill) => (
                  <a key={skill.id} href={skill.url} target="_blank" rel="noopener noreferrer" style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '0.75rem', padding: '1rem', textDecoration: 'none', color: 'inherit', display: 'block' }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem', fontWeight: 600, color: '#fff', lineHeight: 1.4 }}>{skill.title}</h4>
                    <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.8rem', color: 'rgba(255, 255, 255, 0.6)', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{skill.snippet}</p>
                    <span style={{ fontSize: '0.7rem', color: 'rgba(255, 255, 255, 0.4)' }}>{skill.source} · {formatDate(skill.date)}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {!showVideoSkills && <div style={{ padding: '0.75rem 2rem', background: 'rgba(0, 0, 0, 0.2)' }}><div style={{ maxWidth: '1200px', margin: '0 auto' }}><button onClick={() => setShowVideoSkills(true)} style={{ background: 'rgba(236, 72, 153, 0.1)', border: '1px solid rgba(236, 72, 153, 0.2)', borderRadius: '0.5rem', padding: '0.5rem 1rem', color: '#ec4899', cursor: 'pointer', fontSize: '0.8rem' }}>🎬 展开AI视频技能库</button></div></div>}

      {/* 趋势分析板块 */}
      {showTrends && (
        <section style={{ background: 'rgba(0, 0, 0, 0.3)', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', padding: '1.5rem 2rem' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}><span>📊</span>AI技术趋势分析</h2>
              <button onClick={() => setShowTrends(false)} style={{ background: 'rgba(255, 255, 255, 0.1)', border: 'none', borderRadius: '0.375rem', padding: '0.375rem 0.75rem', color: 'rgba(255, 255, 255, 0.6)', cursor: 'pointer', fontSize: '0.75rem' }}>收起</button>
            </div>
            {trendsLoading ? <div style={{ textAlign: 'center', padding: '2rem', color: 'rgba(255, 255, 255, 0.5)' }}>分析趋势中...</div> : (
              <>
                {analysis && <div style={{ background: 'linear-gradient(135deg, rgba(96, 165, 250, 0.1), rgba(167, 139, 250, 0.1))', border: '1px solid rgba(96, 165, 250, 0.2)', borderRadius: '0.75rem', padding: '1rem 1.25rem', marginBottom: '1.25rem' }}><p style={{ margin: 0, color: 'rgba(255, 255, 255, 0.85)', fontSize: '0.9rem' }}>💡 {analysis}</p></div>}
                {hotKeywords.length > 0 && (<div style={{ marginBottom: '1.25rem' }}><h3 style={{ fontSize: '0.875rem', fontWeight: 600, margin: '0 0 0.75rem 0', color: 'rgba(255, 255, 255, 0.7)' }}>🔥 热门关键词</h3><div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>{hotKeywords.map((kw) => (<span key={kw.keyword} style={{ background: `${categoryColors[kw.category] || '#60a5fa'}20`, border: `1px solid ${categoryColors[kw.category] || '#60a5fa'}40`, borderRadius: '1rem', padding: '0.375rem 0.875rem', fontSize: '0.8rem', color: categoryColors[kw.category] || '#60a5fa' }}>{kw.keyword}<span style={{ marginLeft: '0.25rem', opacity: 0.7 }}>({kw.count})</span></span>))}</div></div>)}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
                  {trends.map((trend) => (<div key={trend.key} style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '0.75rem', overflow: 'hidden' }}><button onClick={() => toggleTrend(trend.key)} style={{ width: '100%', background: 'transparent', border: 'none', padding: '1rem', cursor: 'pointer', textAlign: 'left', color: 'inherit', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><span style={{ fontSize: '1.5rem' }}>{trend.icon}</span><span style={{ fontWeight: 600 }}>{trend.name}</span></div><span style={{ background: 'rgba(96, 165, 250, 0.15)', color: '#60a5fa', padding: '0.25rem 0.5rem', borderRadius: '0.375rem', fontSize: '0.75rem' }}>{trend.newsCount}条 {expandedTrends.includes(trend.key) ? '▲' : '▼'}</span></button>{expandedTrends.includes(trend.key) && trend.news.length > 0 && (<div style={{ padding: '0 1rem 1rem 1rem', borderTop: '1px solid rgba(255, 255, 255, 0.05)', maxHeight: '200px', overflowY: 'auto' }}>{trend.news.map((n, i) => (<a key={i} href={n.url} target="_blank" rel="noopener noreferrer" style={{ display: 'block', padding: '0.75rem 0', borderBottom: i < trend.news.length - 1 ? '1px solid rgba(255, 255, 255, 0.05)' : 'none', textDecoration: 'none', color: 'inherit' }}><p style={{ margin: 0, fontSize: '0.85rem', color: 'rgba(255, 255, 255, 0.8)' }}>{n.title}</p><span style={{ fontSize: '0.7rem', color: 'rgba(255, 255, 255, 0.4)' }}>{n.source}</span></a>))}</div>)}</div>))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {!showTrends && <div style={{ padding: '0.75rem 2rem', background: 'rgba(0, 0, 0, 0.2)' }}><div style={{ maxWidth: '1200px', margin: '0 auto' }}><button onClick={() => setShowTrends(true)} style={{ background: 'rgba(96, 165, 250, 0.1)', border: '1px solid rgba(96, 165, 250, 0.2)', borderRadius: '0.5rem', padding: '0.5rem 1rem', color: '#60a5fa', cursor: 'pointer', fontSize: '0.8rem' }}>📊 展开趋势分析</button></div></div>}

      {/* 分类选择 */}
      <nav style={{ padding: '1rem 2rem', background: 'rgba(0, 0, 0, 0.2)' }}><div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', gap: '0.5rem', overflowX: 'auto' }}>{categories.map(cat => (<button key={cat.key} onClick={() => setActiveCategory(cat.key)} style={{ background: activeCategory === cat.key ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)' : 'rgba(255, 255, 255, 0.05)', border: activeCategory === cat.key ? 'none' : '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '0.75rem', padding: '0.75rem 1.25rem', color: '#fff', cursor: 'pointer', whiteSpace: 'nowrap' }}>{cat.label}</button>))}</div></nav>

      {/* 主内容区 */}
      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
        {cacheWarning && <div style={{ background: 'rgba(251, 191, 36, 0.1)', border: '1px solid rgba(251, 191, 36, 0.3)', borderRadius: '0.75rem', padding: '1rem', marginBottom: '1rem', color: '#fbbf24', fontSize: '0.875rem' }}>⚠️ {cacheWarning}</div>}
        {loading && <div style={{ textAlign: 'center', padding: '4rem', color: 'rgba(255, 255, 255, 0.5)' }}>正在获取最新AI资讯...</div>}
        {error && !loading && <div style={{ textAlign: 'center', padding: '2rem' }}><p style={{ color: '#f87171' }}>😕 {error}</p><button onClick={handleRefresh} style={{ marginTop: '1rem', background: 'rgba(239, 68, 68, 0.2)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '0.5rem', padding: '0.5rem 1rem', color: '#f87171', cursor: 'pointer' }}>重试</button></div>}
        {!loading && !error && news.length > 0 && (<div style={{ display: 'grid', gap: '1rem' }}>{news.map((item) => (<a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer" style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '1rem', padding: '1.5rem', textDecoration: 'none', color: 'inherit', display: 'block' }}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '0.75rem' }}><h3 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0, color: '#fff' }}>{item.title}</h3><span style={{ background: 'rgba(96, 165, 250, 0.15)', color: '#60a5fa', padding: '0.25rem 0.75rem', borderRadius: '1rem', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>{formatDate(item.date)}</span></div><p style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.9rem', margin: '0 0 1rem 0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{item.snippet}</p><div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'rgba(255, 255, 255, 0.4)', fontSize: '0.8rem' }}><span>🌐</span><span>{getDomainName(item.url)}</span><span>•</span><span>{item.source}</span></div></a>))}</div>)}
        {!loading && !error && news.length === 0 && <div style={{ textAlign: 'center', padding: '4rem', color: 'rgba(255, 255, 255, 0.5)' }}>📭 暂无新闻数据</div>}
      </main>

      <footer style={{ textAlign: 'center', padding: '2rem', color: 'rgba(255, 255, 255, 0.3)', fontSize: '0.8rem', borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>数据来源于互联网公开信息 · 点击刷新获取最新内容</footer>
    </div>
  )
}
