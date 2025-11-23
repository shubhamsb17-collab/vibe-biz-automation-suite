import { GoogleGenAI, Chat, Type } from "@google/genai";
import { PostTone, PostFormat, IdeaExpansion, VisualState, DiagramStyle } from "../types";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.error("API Key is missing. Please ensure process.env.API_KEY is available.");
    throw new Error("API Key is missing");
  }
  return new GoogleGenAI({ apiKey: apiKey });
};

export const createChatSession = (useThinking: boolean = false): Chat => {
  const ai = getClient();
  return ai.chats.create({
    model: useThinking ? 'gemini-3-pro-preview' : 'gemini-2.5-flash',
    config: {
      thinkingConfig: useThinking ? { thinkingBudget: 32768 } : undefined,
      tools: [{ googleSearch: {} }], // Enable Internet Access via Google Search
    }
  });
};

export const generateLinkedInPost = async (
  topic: string,
  tone: PostTone,
  format: PostFormat,
  additionalContext: string = ""
): Promise<string> => {
  const ai = getClient();
  
  const prompt = `
    You are an expert LinkedIn Content Creator with access to real-time Google Search data.
    
    Task: Write a high-engagement LinkedIn post.
    Topic: ${topic}
    Tone: ${tone}
    Format: ${format}
    Additional Context: ${additionalContext}

    Guidelines:
    1. Use your search tool to find the latest data, news, or trends related to the topic if relevant.
    2. Structure the post with clear paragraphs and spacing.
    3. Use bullet points (•) or numbered lists where appropriate for readability.
    4. Include a strong "hook" in the first line to grab attention.
    5. Include a "Call to Action" (CTA) at the very end.
    6. Use 3-5 relevant hashtags at the bottom.
    7. DO NOT use markdown formatting like **bold** or *italics* in the output, as this will be formatted by the user in the editor. Just provide clean text.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        temperature: 0.7,
        tools: [{ googleSearch: {} }], // Enable Google Search
      }
    });

    let text = response.text || "Failed to generate content. Please try again.";

    // Append Search Sources if available
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks && chunks.length > 0) {
      const sources = chunks
        .map((c: any) => c.web?.uri ? `[${c.web.title || 'Source'}](${c.web.uri})` : null)
        .filter(Boolean);
      
      if (sources.length > 0) {
        // Deduplicate
        const uniqueSources = Array.from(new Set(sources));
        text += "\n\nSources:\n" + uniqueSources.map(s => `• ${s}`).join('\n');
      }
    }

    return text;
  } catch (error) {
    console.error("Error generating post:", error);
    throw error;
  }
};

export const generateAlternativeHooks = async (topic: string, currentContent: string): Promise<string[]> => {
  const ai = getClient();
  const prompt = `
    Here is a LinkedIn post about "${topic}":
    ---
    ${currentContent.substring(0, 500)}...
    ---
    
    Generate 3 alternative "hooks" (opening lines) that are engaging, punchy, and viral-worthy to replace the current start of the post.
    They should be distinct from each other.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });
    
    const text = response.text;
    return text ? JSON.parse(text) : [];
  } catch (error) {
    console.error("Error generating hooks:", error);
    return [];
  }
};

export const generateCTA = async (topic: string, tone: string): Promise<string[]> => {
  const ai = getClient();
  const prompt = `
    Generate 3 distinct "Call to Action" (CTA) endings for a LinkedIn post about "${topic}" with a "${tone}" tone.
    Examples: "Thoughts?", "Agree?", "Link in comments."
    
    Return only the CTAs as a list of strings.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
        }
      }
    });
    const text = response.text;
    return text ? JSON.parse(text) : [];
  } catch (error) {
      console.error("Error generating CTAs:", error);
      return [];
  }
}

export const fixGrammarAndTone = async (content: string, tone: string): Promise<string> => {
    const ai = getClient();

    const prompt = `
        Act as a professional editor.
        Review the following LinkedIn post. Fix any grammar errors and ensure the tone is consistently "${tone}".
        Do not change the core meaning or structure too much, just polish it.
        
        Post:
        ${content}
        
        Output only the polished text.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        return response.text || content;
    } catch (error) {
        console.error("Error refining post:", error);
        throw error;
    }
}

export const refinePost = async (currentContent: string, instruction: string): Promise<string> => {
    const ai = getClient();

    const prompt = `
        You are an expert LinkedIn Editor.
        
        Original Post:
        """
        ${currentContent}
        """

        Instruction for Revision: ${instruction}

        Rewrite the post incorporating the instruction.
        Output only the new post text.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        return response.text || currentContent;
    } catch (error) {
        console.error("Error refining post:", error);
        throw error;
    }
}

// --- Idea Hub Services ---

export const expandIdea = async (rawText: string): Promise<IdeaExpansion> => {
  const ai = getClient();
  const prompt = `
    You are an Idea-to-Insight Engine with access to Google Search.
    Take the following raw thought or note and expand it into a structured concept for LinkedIn content creation.
    Use the latest data or trends if relevant to the topic.

    Raw Thought: "${rawText}"

    Output a JSON object with:
    1. summary: A concise 1-2 sentence summary of the core value proposition.
    2. angles: 3 distinct content angles (e.g., Contrarian, Personal Story, Data-Driven) to write about.
    3. analogies: 2 creative analogies or metaphors that explain this concept simply.
    4. visualConcepts: 2 descriptions of visual diagrams (flowcharts, charts, etc.) that would explain this well.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        tools: [{ googleSearch: {} }], // Enable Search for ideation
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            angles: { type: Type.ARRAY, items: { type: Type.STRING } },
            analogies: { type: Type.ARRAY, items: { type: Type.STRING } },
            visualConcepts: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ["summary", "angles", "analogies", "visualConcepts"]
        }
      }
    });
    
    const text = response.text;
    return text ? JSON.parse(text) : { summary: '', angles: [], analogies: [], visualConcepts: [] };
  } catch (error) {
    console.error("Error expanding idea:", error);
    throw error;
  }
};

// --- Visualizer Services (Napkin Style) ---

export const generateDiagramCode = async (description: string, type: string = 'auto', style: DiagramStyle = 'professional'): Promise<string> => {
  const ai = getClient();
  
  const prompt = `
    You are a Visual Communication Expert acting as the engine for 'Napkin.ai'.
    Transform the user's text block into a Mermaid.js diagram.
    
    Input Text: "${description}"
    Target Style: ${style} (If 'sketch', optimize for simple, hand-drawn look. If 'professional', keep it structured.)
    
    Algorithm:
    1. **Classify**: Determine the best visualization type.
       - Is it a list of items? -> Mindmap.
       - Is it a process/steps? -> Flowchart (Top-Down or Left-Right).
       - Is it a comparison? -> Flowchart with parallel branches.
       - Is it a timeline/history? -> Timeline.
       - Is it a cycle? -> Flowchart with loop.
    
    2. **Generate**: Create valid Mermaid syntax.
       - **CRITICAL RULE**: Write every single statement on a NEW LINE. Never put two statements on the same line.
       - **CRITICAL RULE**: Do not use special characters inside node IDs (use A, B, C...). Put text in quotes: A["My Text"].
       - For Mindmaps: Use indentation. No arrows '-->'.
       - For Flowcharts: 
         - Use concise node labels (max 5 words).
         - Use quotes for labels with spaces: A["Label Here"].
         - Use FontAwesome icons in labels where appropriate (e.g. fa:fa-users).
         - Apply vibrant styling classes:
           * classDef blue fill:#1e3a8a,stroke:#3b82f6,color:white
           * classDef green fill:#14532d,stroke:#22c55e,color:white
           * classDef orange fill:#7c2d12,stroke:#f97316,color:white
           * classDef purple fill:#581c87,stroke:#a855f7,color:white
           * Assign classes to nodes: class A blue; class B green;
         - If style is 'sketch', prefer rounded shapes (id((Label))) or asymmetric shapes.
    
    3. **Output**: Return ONLY the raw Mermaid code. No markdown blocks.
    
    Example Correct Output (Flowchart):
    graph TD
    classDef blue fill:#1e3a8a,stroke:#3b82f6,color:white
    classDef green fill:#14532d,stroke:#22c55e,color:white
    A["Start"] --> B["Process"]
    B --> C["End"]
    class A blue
    class B green
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    let code = response.text || "";
    code = code.replace(/^```mermaid\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
    return code;
  } catch (error) {
    console.error("Error generating diagram:", error);
    throw error;
  }
};

// --- Multimedia Generation ---

const generateVisualPrompt = async (content: string): Promise<string> => {
    const ai = getClient();
    const prompt = `
        Based on the following LinkedIn post content, create a detailed visual description for a high-quality, viral-worthy thumbnail image or video background.
        Post Content: "${content.substring(0, 500)}..."
    `;
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
    });
    return response.text || "Professional abstract business background";
};

export const generateImage = async (postContent: string): Promise<string> => {
    if ((window as any).aistudio?.openSelectKey) {
        if (!await (window as any).aistudio.hasSelectedApiKey()) await (window as any).aistudio.openSelectKey();
    }

    const ai = getClient();
    const visualPrompt = await generateVisualPrompt(postContent);
    
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-image-preview',
            contents: { parts: [{ text: visualPrompt }] },
            config: { imageConfig: { aspectRatio: "16:9", imageSize: "2K" } }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
        }
        throw new Error("No image generated");
    } catch (error) {
        console.error("Image generation failed:", error);
        throw error;
    }
};

export const generateVideo = async (postContent: string): Promise<string> => {
    if ((window as any).aistudio?.openSelectKey) {
        if (!await (window as any).aistudio.hasSelectedApiKey()) await (window as any).aistudio.openSelectKey();
    }

    const ai = getClient();
    const visualPrompt = await generateVisualPrompt(postContent);

    try {
        let operation = await ai.models.generateVideos({
            model: 'veo-3.1-fast-generate-preview',
            prompt: visualPrompt,
            config: { numberOfVideos: 1, resolution: '1080p', aspectRatio: '16:9' }
        });

        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 5000));
            operation = await ai.operations.getVideosOperation({ operation: operation });
        }

        const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (!videoUri) throw new Error("No video URI returned");
        
        const response = await fetch(`${videoUri}&key=${process.env.API_KEY}`);
        const blob = await response.blob();
        return URL.createObjectURL(blob);
    } catch (error) {
        console.error("Video generation failed:", error);
        throw error;
    }
};