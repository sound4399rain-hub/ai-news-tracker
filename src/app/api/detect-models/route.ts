import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { provider, apiKey, baseUrl } = await request.json();
    if (!apiKey) return NextResponse.json({ success: false, error: '请输入API Key' });

    const endpoints: Record<string, string> = {
      openai: baseUrl || 'https://api.openai.com/v1/models',
      mistral: 'https://api.mistral.ai/v1/models',
      groq: 'https://api.groq.com/openai/v1/models',
      deepseek: baseUrl || 'https://api.deepseek.com/v1/models',
      moonshot: 'https://api.moonshot.cn/v1/models',
      zhipu: 'https://open.bigmodel.cn/api/paas/v4/models',
      together: 'https://api.together.xyz/v1/models',
    };

    const url = endpoints[provider];
    if (!url) return NextResponse.json({ success: false, error: '此提供商暂不支持自动检测' });

    const response = await fetch(url, { headers: { 'Authorization': `Bearer ${apiKey}` } });
    
    if (response.ok) {
      const data = await response.json();
      const models = data.data?.map((m: any) => m.id) || [];
      return NextResponse.json({ success: true, models });
    }
    return NextResponse.json({ success: false, error: '获取模型列表失败' });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message });
  }
}
