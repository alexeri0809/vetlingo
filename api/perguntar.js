// Função do Vercel: guarda a chave no servidor, nunca no browser.
module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ erro: "Método não permitido." });
  const { codigo, mensagens } = req.body || {};
  if (!process.env.ANTHROPIC_API_KEY || !process.env.CODIGO) return res.status(500).json({ erro: "O assistente ainda não está configurado." });
  if (codigo !== process.env.CODIGO) {
    await new Promise(ok => setTimeout(ok, 3000)); // trava tentativas seguidas
    return res.status(401).json({ erro: "Código errado." });
  }
  if (!Array.isArray(mensagens) || !mensagens.length) return res.status(400).json({ erro: "Falta a pergunta." });

  const messages = mensagens.slice(-9).map(m => ({
    role: m.role === "assistant" ? "assistant" : "user",
    content: String(m.content).slice(0, 2000)
  }));

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: "claude-haiku-5-5",
        max_tokens: 1000,
        system: "És um tutor de uma estudante de medicina veterinária. Responde em português de Portugal, de forma clara e curta, sem markdown, com exemplos em animais. Se não tiveres a certeza, diz isso e sugere confirmar nos apontamentos ou com o professor.",
        messages
      })
    });
    const d = await r.json();
    if (!r.ok) return res.status(502).json({ erro: "O assistente não respondeu. Verifica a chave e o saldo." });
    res.status(200).json({ resposta: d.content.filter(b => b.type === "text").map(b => b.text).join("\n") });
  } catch (e) {
    res.status(502).json({ erro: "Não foi possível contactar o assistente." });
  }
};