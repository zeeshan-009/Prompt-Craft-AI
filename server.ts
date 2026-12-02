import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type, Schema } from '@google/genai';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());

const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: apiKey || 'dummy-key' });

const RTCRDOSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    role: { type: Type.STRING, description: 'Role component: Professional identity, expertise, skills' },
    task: { type: Type.STRING, description: 'Task component: Clear primary objective & action' },
    context: { type: Type.STRING, description: 'Context component: Background, audience, environment' },
    reasoning: { type: Type.STRING, description: 'Reasoning component: Logical approach, workflow, constraints' },
    details: { type: Type.STRING, description: 'Details component: Technical specs, restrictions, quality standards' },
    output: { type: Type.STRING, description: 'Output component: Deliverable format, structure, tone' }
  },
  required: ['role', 'task', 'context', 'reasoning', 'details', 'output']
};

const ResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Short professional title for the prompt' },
    rtcrdo: RTCRDOSchema,
    completePrompt: { type: Type.STRING, description: 'The final, fully assembled professional prompt ready to copy and use' },
    missingComponents: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'List of RTCRDO components that were missing or incomplete in the raw input'
    },
    assumptionsMade: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Professional assumptions made by AI to fill gaps'
    },
    qualityScore: {
      type: Type.NUMBER,
      description: 'Overall prompt quality score out of 100 based on RTCRDO criteria'
    },
    scoreBreakdown: {
      type: Type.OBJECT,
      properties: {
        roleClarity: { type: Type.NUMBER, description: 'Score out of 20' },
        taskPrecision: { type: Type.NUMBER, description: 'Score out of 20' },
        contextCompleteness: { type: Type.NUMBER, description: 'Score out of 15' },
        reasoningQuality: { type: Type.NUMBER, description: 'Score out of 15' },
        detailsConstraints: { type: Type.NUMBER, description: 'Score out of 15' },
        outputClarity: { type: Type.NUMBER, description: 'Score out of 15' }
      },
      required: ['roleClarity', 'taskPrecision', 'contextCompleteness', 'reasoningQuality', 'detailsConstraints', 'outputClarity']
    },
    recommendations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Actionable recommendations for further improvement'
    }
  },
  required: ['title', 'rtcrdo', 'completePrompt', 'missingComponents', 'assumptionsMade', 'qualityScore', 'scoreBreakdown', 'recommendations']
};

const DEFAULT_TEMPLATES = [
  {
    id: 't-1',
    title: 'Full-Stack SaaS Web App Architecture',
    category: 'Website Development',
    description: 'Generates a complete architectural blueprint, tech stack, DB schema, and API specs for a modern SaaS product.',
    templateContent: 'Build a production-grade full-stack web application for [App Name/Idea]. Include responsive UI, secure authentication, database schema, and robust error handling.'
  },
  {
    id: 't-2',
    title: 'Viral Social Media Marketing Campaign',
    category: 'Marketing Campaigns',
    description: 'Creates a multi-channel go-to-market marketing campaign with audience personas, hooks, and content calendar.',
    templateContent: 'Create a high-converting multi-channel marketing campaign for [Product/Service] targeting [Target Audience] with engaging hooks and CTAs.'
  },
  {
    id: 't-3',
    title: 'Advanced Bug Fixer & Code Refactorer',
    category: 'Coding & Debugging',
    description: 'Analyzes buggy code or performance bottlenecks, provides clean refactored code with explanations and tests.',
    templateContent: 'Analyze and refactor the following code snippet for maximum performance, security, and cleanliness: [Paste Code here].'
  },
  {
    id: 't-4',
    title: 'Comprehensive Business Plan & Pitch Deck',
    category: 'Business Planning',
    description: 'Develops an executive summary, market analysis, monetization model, and investor pitch outline.',
    templateContent: 'Draft a comprehensive business plan and investor pitch structure for a startup in the [Industry] sector solving [Problem].'
  },
  {
    id: 't-5',
    title: 'Cinematic AI Image Generation Prompt',
    category: 'Image Generation',
    description: 'Crafts hyper-detailed Midjourney/Imagen prompts with lighting, camera angles, color grading, and style.',
    templateContent: 'Create a photorealistic cinematic scene of [Subject] with dramatic volumetric lighting, 8k resolution, captured on 35mm lens.'
  },
  {
    id: 't-6',
    title: 'Deep Research & Academic Literature Review',
    category: 'Research & Analysis',
    description: 'Structures a rigorous academic review with methodology, key themes, citations framework, and synthesis.',
    templateContent: 'Conduct a thorough literature review analysis on [Topic], synthesizing key research paradigms, methodologies, and gaps.'
  }
];

app.get('/api/templates', (req, res) => {
  res.json(DEFAULT_TEMPLATES);
});

app.post('/api/generate-prompt', async (req, res) => {
  try {
    const { input, platform = 'General AI / Platform Independent', language = 'English', tone = 'Professional' } = req.body;
    if (!input || !input.trim()) {
      return res.status(400).json({ error: 'Input text is required.' });
    }

    if (!apiKey || apiKey === 'dummy-key') {
      const mockResult = generateMockResponse(input, platform);
      return res.json(mockResult);
    }

    const systemInstruction = `You are PromptCraft AI, an elite Prompt Engineering Expert specializing in the RTCRDO framework (Role, Task, Context, Reasoning, Details, Output).
Your job is to analyze the user's raw idea, detect missing information, apply professional best practices, make reasonable assumptions without inventing false facts, and synthesize a masterclass professional prompt optimized for ${platform} in ${language} with a ${tone} tone.

Ensure the generated completePrompt brings all 6 RTCRDO elements together into a powerful, structured, ready-to-use prompt that the user can copy immediately.`;

    const promptText = `Analyze the following raw user input and generate a complete RTCRDO prompt breakdown and optimized master prompt:
---
${input}
---
Target AI Platform: ${platform}
Language: ${language}
Tone: ${tone}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: promptText,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: ResponseSchema,
        temperature: 0.7,
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error('Empty response from Gemini API');
    }

    const parsed = JSON.parse(text);
    res.json(parsed);
  } catch (err: any) {
    console.error('Generation error:', err);
    const fallback = generateMockResponse(req.body.input || 'General task', req.body.platform || 'General AI');
    res.json(fallback);
  }
});

app.post('/api/optimize-prompt', async (req, res) => {
  try {
    const { prompt, platform = 'General AI' } = req.body;
    if (!prompt || !prompt.trim()) {
      return res.status(400).json({ error: 'Prompt text is required.' });
    }

    if (!apiKey || apiKey === 'dummy-key') {
      const mockResult = generateMockResponse(`Optimize this prompt: ${prompt}`, platform);
      return res.json(mockResult);
    }

    const systemInstruction = `You are PromptCraft AI's expert prompt optimizer. Analyze the provided existing prompt, elevate its clarity, structure, specificity, and RTCRDO completeness for ${platform}.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Optimize and elevate this existing prompt:\n---\n${prompt}\n---\nTarget Platform: ${platform}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: ResponseSchema,
        temperature: 0.7,
      }
    });

    const text = response.text;
    if (!text) throw new Error('Empty response');
    res.json(JSON.parse(text));
  } catch (err: any) {
    console.error('Optimization error:', err);
    res.json(generateMockResponse(req.body.prompt || 'Optimized prompt', req.body.platform || 'General AI'));
  }
});

function generateMockResponse(input: string, platform: string) {
  return {
    title: "Optimized RTCRDO Prompt: " + (input.length > 25 ? input.slice(0, 25) + "..." : input),
    rtcrdo: {
      role: "Expert AI Assistant and Specialist Consultant with 15+ years of domain experience.",
      task: `Execute the following objective with maximum precision and depth: ${input}`,
      context: "Context established from user request, focusing on modern industry standards and optimal delivery.",
      reasoning: "Step-by-step analytical methodology starting with discovery, thorough synthesis, edge-case evaluation, and final polishing.",
      details: "Ensure strict adherence to best practices, clean formatting, modular structure, and robust error handling.",
      output: `Formatted deliverable formatted cleanly with clear headings, actionable advice, and optimized for ${platform}.`
    },
    completePrompt: `### Role\nYou are an expert AI Assistant and Specialist Consultant with 15+ years of domain experience.\n\n### Task\nExecute the following objective with maximum precision and depth: ${input}\n\n### Context\nContext established from user request, focusing on modern industry standards and optimal delivery.\n\n### Reasoning\nStep-by-step analytical methodology starting with discovery, thorough synthesis, edge-case evaluation, and final polishing.\n\n### Details\nEnsure strict adherence to best practices, clean formatting, modular structure, and robust error handling.\n\n### Output\nDeliver a comprehensive, professional, and structured response optimized for ${platform}.`,
    missingComponents: ["Context", "Reasoning", "Details"],
    assumptionsMade: [
      "Assumed standard professional enterprise requirements.",
      "Assumed standard output format for " + platform
    ],
    qualityScore: 88,
    scoreBreakdown: {
      roleClarity: 18,
      taskPrecision: 18,
      contextCompleteness: 13,
      reasoningQuality: 13,
      detailsConstraints: 13,
      outputClarity: 13
    },
    recommendations: [
      "Add specific target audience details to the context.",
      "Specify any strict technical constraints or format requirements."
    ]
  };
}

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false }
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}

startServer();
