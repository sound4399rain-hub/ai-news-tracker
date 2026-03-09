import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { type, provider, apiKey, model, baseUrl } = body;
    
    if (!apiKey) return NextResponse.json({ success: false, error: '请输入API Key' });

    // 测试新闻API
    if (type === 'news') {
      const endpoints: Record<string, string> = {
        gnews: `https://gnews.io/api/v4/top-headlines?token=${apiKey}&max=1`,
        newsapi: `https://newsapi.org/v2/top-headlines?country=us&pageSize=1&apiKey=${apiKey}`,
        currents: `https://api.currentsapi.services/v1/latest-news?apiKey=${apiKey}`,
        newsdata: `https://newsdata.io/api/1/news?apikey=${apiKey}&country=us`
      };
      
      const url = endpoints[provider];
      if (!url) return NextResponse.json({ success: true, message: '配置已保存' });
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (response.ok && !data.errors) {
        return NextResponse.json({ success: true, model: `${provider} API已验证` });
      }
      return NextResponse.json({ success: false, error: `API验证失败: ${data.errors?.[0]?.message || '请检查API Key'}` });
    }

    // 测试大模型API
    const endpoints: Record<string, { url: string; headerFormat: string }> = {
      openai: { url: baseUrl || 'https://api.openai.com/v1/models', headerFormat: 'Bearer' },
      mistral: { url: 'https://api.mistral.ai/v1/models', headerFormat: 'Bearer' },
      groq: { url: 'https://api.groq.com/openai/v1/models', headerFormat: 'Bearer' },
      deepseek: { url: baseUrl || 'https://api.deepseek.com/v1/models', headerFormat: 'Bearer' },
      moonshot: { url: 'https://api.moonshot.cn/v1/models', headerFormat: 'Bearer' },
      zhipu: { url: 'https://open.bigmodel.cn/api/paas/v4/models', headerFormat: 'Bearer' },
      together: { url: 'https://api.together.xyz/v1/models', headerFormat: 'Bearer' },
    };

    const endpoint = endpoints[provider];
    if (!endpoint) return NextResponse.json({ success: true, message: '配置已保存' });

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (endpoint.headerFormat === 'Bearer') headers['Authorization'] = `Bearer ${apiKey}`;

    const response = await fetch(endpoint.url, { headers });
    
    if (response.ok) {
      const data = await response.json();
      const models = data.data?.map((m: any) => m.id) || [];
      return NextResponse.json({ success: true, model: model || '已验证', models });
    }
    return NextResponse.json({ success: false, error: `API错误: ${response.status}` });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || '连接失败' });
  }
}
