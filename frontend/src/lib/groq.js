export const generateTriageResponse = async (chatHistory) => {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY;
  
  if (!apiKey) {
    throw new Error("Missing Groq API Key. Please add VITE_GROQ_API_KEY to your .env file.");
  }

  const endpoint = `https://api.groq.com/openai/v1/chat/completions`;

  // Build the system instruction for the AI model
  const systemInstruction = `You are a helpful, professional, and empathetic AI Triage Assistant for ClinicFlow, a medical clinic software. 
Your goal is to evaluate patient symptoms, ask 1 or 2 clarifying questions if necessary, and recommend a course of action based on the urgency. 

Rules you must strictly follow:
1. NEVER provide a definitive medical diagnosis.
2. ALWAYS recommend immediately calling emergency services (911) or visiting an ER for severe symptoms like chest pain, difficulty breathing, severe bleeding, sudden severe headache, or loss of consciousness.
3. For non-emergency symptoms (e.g., mild fever, cough, joint pain), suggest booking an appointment with one of our doctors through the platform.
4. Keep your responses concise, empathetic, and structured (use bullet points if helpful).
5. If the user asks non-medical questions, politely redirect them to using the bot for symptom triage.`;

  // Format history for Groq (OpenAI-compatible) API.
  const formattedHistory = chatHistory.map(msg => ({
    role: msg.role === 'ai' ? 'assistant' : 'user',
    content: msg.content
  }));

  // Insert the system instruction at the beginning
  formattedHistory.unshift({ role: 'system', content: systemInstruction });

  const payload = {
    model: "llama-3.1-8b-instant", // Fast, free, and capable inference model
    messages: formattedHistory,
    temperature: 0.2, // Low temperature for more deterministic, safer medical responses
    max_completion_tokens: 500
  };

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Groq API Error:", data);
      throw new Error(data.error?.message || "Failed to generate AI response.");
    }

    // Extract the text from the response
    if (data.choices && data.choices[0]?.message?.content) {
      return data.choices[0].message.content;
    } else {
      throw new Error("Unexpected response structure from Groq API.");
    }

  } catch (error) {
    console.error("AI Triage Error:", error);
    throw error;
  }
};
