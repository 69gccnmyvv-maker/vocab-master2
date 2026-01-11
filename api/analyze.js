// api/analyze.js
export const config = {
    runtime: 'edge', // 使用 Edge 运行时，速度更快
};

export default async function handler(req) {
    // 1. 安全校验：只允许 POST 请求
    if (req.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405 });
    }

    try {
        const { text } = await req.json();

        // 2. 校验输入
        if (!text || text.length > 50) { // 简单的防滥用限制
            return new Response(JSON.stringify({ error: "输入过长或为空" }), { status: 400 });
        }

        // 3. 这里的 Key 从环境变量读取，非常安全
        const API_KEY = process.env.DEEPSEEK_API_KEY; 

        if (!API_KEY) {
            return new Response(JSON.stringify({ error: "服务端配置错误：缺少 API Key" }), { status: 500 });
        }

        // 4. 调用 DeepSeek API
        const systemPrompt = `You are a sophisticated bilingual lexicographer. 
        Output strictly in JSON format with these keys:
        - "translation": The most accurate English translation.
        - "explanation": A concise explanation of the nuance, tone, or cultural context in English.
        - "example": A natural, high-quality English sentence using the word.`;

        const response = await fetch("https://api.deepseek.com/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${API_KEY}`
            },
            body: JSON.stringify({
                model: "deepseek-chat",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: `Analyze this Chinese term: "${text}"` }
                ],
                temperature: 1.0,
                response_format: { type: 'json_object' }
            })
        });

        const data = await response.json();

        // 处理 API 余额不足或其他错误
        if (data.error) {
            return new Response(JSON.stringify({ error: data.error.message }), { status: 500 });
        }

        // 5. 返回结果给前端
        return new Response(JSON.stringify(data), {
            headers: { 'Content-Type': 'application/json' }
        });

    } catch (error) {
        return new Response(JSON.stringify({ error: "服务器内部错误" }), { status: 500 });
    }
}