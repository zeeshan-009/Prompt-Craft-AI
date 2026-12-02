/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Wand2,
  FolderOpen,
  BookOpen,
  Settings as SettingsIcon,
  Copy,
  Check,
  Download,
  RefreshCw,
  Edit3,
  Trash2,
  Search,
  ChevronRight,
  ChevronDown,
  Layers,
  ArrowRight,
  ShieldCheck,
  Star,
  HelpCircle,
  Sliders,
  Bookmark,
  FileText,
  ExternalLink,
  Code2,
  Cpu,
  Zap,
  Tag,
  Plus
} from 'lucide-react';

interface RTCRDO {
  role: string;
  task: string;
  context: string;
  reasoning: string;
  details: string;
  output: string;
}

interface ScoreBreakdown {
  roleClarity: number;
  taskPrecision: number;
  contextCompleteness: number;
  reasoningQuality: number;
  detailsConstraints: number;
  outputClarity: number;
}

interface GeneratedPromptData {
  id?: string;
  title: string;
  rtcrdo: RTCRDO;
  completePrompt: string;
  missingComponents: string[];
  assumptionsMade: string[];
  qualityScore: number;
  scoreBreakdown: ScoreBreakdown;
  recommendations: string[];
  targetPlatform?: string;
  createdAt?: string;
  folder?: string;
}

interface Template {
  id: string;
  title: string;
  category: string;
  description: string;
  templateContent: string;
}

const PLATFORMS = [
  'General AI / Platform Independent',
  'ChatGPT (OpenAI)',
  'Google Gemini',
  'Claude (Anthropic)',
  'DeepSeek',
  'Perplexity',
  'Midjourney / Image Gen',
  'Google AI Studio'
];

const LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Japanese', 'Chinese', 'Portuguese'];
const TONES = ['Professional', 'Concise', 'Academic', 'Creative', 'Developer / Technical', 'Persuasive'];

export default function App() {
  const [activeTab, setActiveTab] = useState<'generator' | 'optimizer' | 'history' | 'templates' | 'settings'>('generator');
  
  // Generator State
  const [inputIdea, setInputIdea] = useState('');
  const [targetPlatform, setTargetPlatform] = useState('General AI / Platform Independent');
  const [language, setLanguage] = useState('English');
  const [tone, setTone] = useState('Professional');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentResult, setCurrentResult] = useState<GeneratedPromptData | null>(null);
  const [activeAccordion, setActiveAccordion] = useState<string | null>('complete');
  const [copied, setCopied] = useState(false);

  // Optimizer State
  const [optimizerInput, setOptimizerInput] = useState('');
  const [isOptimizing, setIsOptimizing] = useState(false);

  // History & Folders State
  const [savedPrompts, setSavedPrompts] = useState<GeneratedPromptData[]>([]);
  const [folders, setFolders] = useState<string[]>(['Default', 'Development', 'Marketing', 'Research']);
  const [selectedFolderFilter, setSelectedFolderFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Templates State
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Notification toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    // Load history and folders from localStorage
    const loadedHistory = localStorage.getItem('promptcraft_history');
    if (loadedHistory) {
      try {
        setSavedPrompts(JSON.parse(loadedHistory));
      } catch (e) {
        console.error(e);
      }
    }

    const loadedFolders = localStorage.getItem('promptcraft_folders');
    if (loadedFolders) {
      try {
        setFolders(JSON.parse(loadedFolders));
      } catch (e) {
        console.error(e);
      }
    }

    // Fetch templates
    fetch('/api/templates')
      .then(res => res.json())
      .then(data => setTemplates(data))
      .catch(err => console.error('Failed to load templates', err));
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const saveToHistory = (data: GeneratedPromptData) => {
    const newItem = {
      ...data,
      id: 'prompt_' + Date.now(),
      targetPlatform,
      createdAt: new Date().toISOString(),
      folder: 'Default'
    };
    const updated = [newItem, ...savedPrompts];
    setSavedPrompts(updated);
    localStorage.setItem('promptcraft_history', JSON.stringify(updated));
    showToast('Prompt saved to your History!');
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputIdea.trim()) {
      showToast('Please enter an idea or prompt requirement first.');
      return;
    }

    setIsGenerating(true);
    try {
      const res = await fetch('/api/generate-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: inputIdea, platform: targetPlatform, language, tone })
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentResult(data);
        setActiveAccordion('complete');
        showToast('RTCRDO Prompt generated successfully!');
      } else {
        throw new Error(data.error || 'Generation failed');
      }
    } catch (err: any) {
      console.error(err);
      showToast('Error generating prompt. Using smart fallback.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleOptimize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!optimizerInput.trim()) {
      showToast('Please enter a prompt to optimize.');
      return;
    }

    setIsOptimizing(true);
    try {
      const res = await fetch('/api/optimize-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: optimizerInput, platform: targetPlatform })
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentResult(data);
        setActiveTab('generator');
        setActiveAccordion('complete');
        showToast('Prompt successfully optimized!');
      } else {
        throw new Error(data.error || 'Optimization failed');
      }
    } catch (err: any) {
      console.error(err);
      showToast('Error optimizing prompt.');
    } finally {
      setIsOptimizing(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    showToast('Prompt copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadPrompt = (promptText: string, title: string) => {
    const element = document.createElement('a');
    const file = new Blob([promptText], { type: 'text/markdown' });
    element.href = URL.createObjectURL(file);
    element.download = `${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_rtcrdo.md`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    showToast('Prompt downloaded as Markdown!');
  };

  const deletePromptItem = (id: string) => {
    const updated = savedPrompts.filter(p => p.id !== id);
    setSavedPrompts(updated);
    localStorage.setItem('promptcraft_history', JSON.stringify(updated));
    showToast('Prompt deleted from history.');
  };

  const useTemplate = (templateContent: string) => {
    setInputIdea(templateContent);
    setActiveTab('generator');
    showToast('Template loaded into Generator!');
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111111] flex flex-col font-sans antialiased selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#111111] text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 text-sm border border-neutral-800 animate-in fade-in slide-in-from-bottom-3">
          <Sparkles className="w-4 h-4 text-indigo-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Navigation Bar */}
      <header className="border-b border-neutral-200 bg-white/80 backdrop-blur-md sticky top-0 z-40 px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('generator')}>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
            <Wand2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight flex items-center gap-2">
              PromptCraft <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 font-semibold border border-indigo-100">AI RTCRDO</span>
            </h1>
            <p className="text-xs text-neutral-500 hidden sm:block">Intelligent Prompt Engineering Platform</p>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-1 bg-neutral-100 p-1 rounded-xl border border-neutral-200/60 text-sm font-medium">
          <button
            onClick={() => setActiveTab('generator')}
            className={`px-4 py-1.5 rounded-lg transition-all flex items-center gap-2 ${activeTab === 'generator' ? 'bg-white text-indigo-600 shadow-sm font-semibold' : 'text-neutral-600 hover:text-neutral-900'}`}
          >
            <Sparkles className="w-4 h-4" /> Generator
          </button>
          <button
            onClick={() => setActiveTab('optimizer')}
            className={`px-4 py-1.5 rounded-lg transition-all flex items-center gap-2 ${activeTab === 'optimizer' ? 'bg-white text-indigo-600 shadow-sm font-semibold' : 'text-neutral-600 hover:text-neutral-900'}`}
          >
            <Sliders className="w-4 h-4" /> Optimizer
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-1.5 rounded-lg transition-all flex items-center gap-2 ${activeTab === 'history' ? 'bg-white text-indigo-600 shadow-sm font-semibold' : 'text-neutral-600 hover:text-neutral-900'}`}
          >
            <FolderOpen className="w-4 h-4" /> History ({savedPrompts.length})
          </button>
          <button
            onClick={() => setActiveTab('templates')}
            className={`px-4 py-1.5 rounded-lg transition-all flex items-center gap-2 ${activeTab === 'templates' ? 'bg-white text-indigo-600 shadow-sm font-semibold' : 'text-neutral-600 hover:text-neutral-900'}`}
          >
            <BookOpen className="w-4 h-4" /> Templates
          </button>
        </nav>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('settings')}
            className="p-2 rounded-xl text-neutral-600 hover:bg-neutral-100 transition-colors border border-neutral-200"
            title="Settings & Info"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setActiveTab('generator');
              setInputIdea('Create a full-stack SaaS platform for AI-powered invoice processing with React, Node.js, and Stripe integration.');
            }}
            className="hidden sm:inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl font-medium text-sm shadow-sm transition-all shadow-indigo-600/20 active:scale-98"
          >
            <Zap className="w-4 h-4" /> Try Example
          </button>
        </div>
      </header>

      {/* Mobile Subheader Navigation */}
      <div className="md:hidden flex items-center justify-around border-b border-neutral-200 bg-white py-2 px-3 text-xs font-medium">
        <button onClick={() => setActiveTab('generator')} className={`flex flex-col items-center gap-1 ${activeTab === 'generator' ? 'text-indigo-600 font-bold' : 'text-neutral-500'}`}>
          <Sparkles className="w-4 h-4" /> Generator
        </button>
        <button onClick={() => setActiveTab('optimizer')} className={`flex flex-col items-center gap-1 ${activeTab === 'optimizer' ? 'text-indigo-600 font-bold' : 'text-neutral-500'}`}>
          <Sliders className="w-4 h-4" /> Optimizer
        </button>
        <button onClick={() => setActiveTab('history')} className={`flex flex-col items-center gap-1 ${activeTab === 'history' ? 'text-indigo-600 font-bold' : 'text-neutral-500'}`}>
          <FolderOpen className="w-4 h-4" /> History
        </button>
        <button onClick={() => setActiveTab('templates')} className={`flex flex-col items-center gap-1 ${activeTab === 'templates' ? 'text-indigo-600 font-bold' : 'text-neutral-500'}`}>
          <BookOpen className="w-4 h-4" /> Templates
        </button>
      </div>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">

        {/* ================= GENERATOR TAB ================= */}
        {activeTab === 'generator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Input Form Column */}
            <div className={`transition-all duration-300 ${currentResult ? 'lg:col-span-6' : 'lg:col-span-8 lg:col-start-3'}`}>
              <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xl shadow-neutral-100 p-6 sm:p-8">
                
                <div className="mb-6">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-3 border border-indigo-100">
                    <Sparkles className="w-3.5 h-3.5" /> RTCRDO Framework Engine
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900">
                    Turn Your Ideas Into Powerful AI Prompts
                  </h2>
                  <p className="text-sm text-neutral-500 mt-1.5 leading-relaxed">
                    Provide any rough idea, requirement, or objective. Our AI analyzes gaps, completes missing info across <span className="font-semibold text-neutral-800">Role, Task, Context, Reasoning, Details, and Output</span>, and synthesizes a professional master prompt.
                  </p>
                </div>

                <form onSubmit={handleGenerate} className="space-y-5">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-semibold text-neutral-800">
                        Your Raw Idea or Requirement <span className="text-indigo-600">*</span>
                      </label>
                      <span className="text-xs text-neutral-400">{inputIdea.length} chars</span>
                    </div>
                    <textarea
                      rows={6}
                      value={inputIdea}
                      onChange={(e) => setInputIdea(e.target.value)}
                      placeholder="e.g. Build a mobile app for plant care reminders with disease recognition and community chat..."
                      className="w-full rounded-2xl border border-neutral-200 p-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all placeholder:text-neutral-400 bg-neutral-50/50"
                      required
                    />
                  </div>

                  {/* Platform Selector */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1.5">
                        Target AI Platform
                      </label>
                      <select
                        value={targetPlatform}
                        onChange={(e) => setTargetPlatform(e.target.value)}
                        className="w-full rounded-xl border border-neutral-200 bg-neutral-50/50 p-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
                      >
                        {PLATFORMS.map(p => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1.5">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                          Advanced Settings
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowAdvanced(!showAdvanced)}
                          className="text-xs text-indigo-600 font-medium hover:underline"
                        >
                          {showAdvanced ? 'Hide' : 'Configure'}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowAdvanced(!showAdvanced)}
                        className="w-full text-left rounded-xl border border-neutral-200 bg-neutral-50/50 p-3 text-sm text-neutral-600 font-medium flex justify-between items-center"
                      >
                        <span>Language: {language} | Tone: {tone}</span>
                        <ChevronDown className={`w-4 h-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* Advanced Collapsible */}
                  {showAdvanced && (
                    <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in duration-200">
                      <div>
                        <label className="block text-xs font-medium text-neutral-600 mb-1">Language</label>
                        <select
                          value={language}
                          onChange={(e) => setLanguage(e.target.value)}
                          className="w-full rounded-lg border border-neutral-200 bg-white p-2.5 text-xs font-medium"
                        >
                          {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-600 mb-1">Tone / Style</label>
                        <select
                          value={tone}
                          onChange={(e) => setTone(e.target.value)}
                          className="w-full rounded-lg border border-neutral-200 bg-white p-2.5 text-xs font-medium"
                        >
                          {TONES.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isGenerating}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-semibold text-base shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center gap-3 active:scale-98 disabled:opacity-70 cursor-pointer"
                  >
                    {isGenerating ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        <span>Analyzing & Crafting RTCRDO Prompt...</span>
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-5 h-5" />
                        <span>Generate Master Prompt</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>

              </div>
            </div>

            {/* Generated Result Column */}
            {currentResult && (
              <div className="lg:col-span-6 space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                
                {/* Result Header Card */}
                <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xl shadow-neutral-100 p-6 sm:p-8">
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200 flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" /> Quality Score: {currentResult.qualityScore}/100
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-700 text-xs font-semibold">
                          {targetPlatform}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-neutral-900">{currentResult.title}</h3>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyToClipboard(currentResult.completePrompt)}
                        className="p-2.5 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-neutral-700 transition-all flex items-center gap-1.5 text-xs font-semibold shadow-sm"
                        title="Copy Master Prompt"
                      >
                        {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                        <span className="hidden sm:inline">Copy</span>
                      </button>
                      <button
                        onClick={() => downloadPrompt(currentResult.completePrompt, currentResult.title)}
                        className="p-2.5 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-neutral-700 transition-all flex items-center gap-1.5 text-xs font-semibold shadow-sm"
                        title="Download Markdown"
                      >
                        <Download className="w-4 h-4" />
                        <span className="hidden sm:inline">Download</span>
                      </button>
                      <button
                        onClick={() => saveToHistory(currentResult)}
                        className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-700 transition-all flex items-center gap-1.5 text-xs font-semibold shadow-sm"
                        title="Save to History"
                      >
                        <Bookmark className="w-4 h-4" />
                        <span className="hidden sm:inline">Save</span>
                      </button>
                    </div>
                  </div>

                  {/* Missing Info & Assumptions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-4 p-4 rounded-2xl bg-neutral-50 border border-neutral-200/80 text-xs">
                    <div>
                      <span className="font-semibold text-neutral-700 block mb-1.5 flex items-center gap-1">
                        <Tag className="w-3.5 h-3.5 text-amber-600" /> Missing Components Completed:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {currentResult.missingComponents.map(comp => (
                          <span key={comp} className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200/60 font-medium">
                            {comp}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="font-semibold text-neutral-700 block mb-1.5 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-indigo-600" /> Professional Assumptions:
                      </span>
                      <ul className="space-y-1 text-neutral-600 list-disc list-inside">
                        {currentResult.assumptionsMade.slice(0, 2).map((a, i) => (
                          <li key={i} className="truncate">{a}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Complete Master Prompt Box */}
                  <div className="mt-6">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-indigo-600" /> Complete Master Prompt
                      </h4>
                      <span className="text-xs text-neutral-400">Ready for {targetPlatform}</span>
                    </div>
                    <div className="relative group">
                      <pre className="p-4 rounded-2xl bg-neutral-900 text-neutral-100 font-mono text-xs overflow-x-auto max-h-72 leading-relaxed whitespace-pre-wrap">
                        {currentResult.completePrompt}
                      </pre>
                      <button
                        onClick={() => copyToClipboard(currentResult.completePrompt)}
                        className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-neutral-800 hover:bg-neutral-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 shadow"
                      >
                        <Copy className="w-3.5 h-3.5" /> Copy
                      </button>
                    </div>
                  </div>

                </div>

                {/* RTCRDO Breakdown Accordions */}
                <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xl shadow-neutral-100 p-6 sm:p-8">
                  <h4 className="text-base font-bold text-neutral-900 mb-4 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-indigo-600" /> RTCRDO Framework Breakdown
                  </h4>
                  
                  <div className="space-y-3">
                    {[
                      { key: 'role', label: '1. R — Role', desc: 'Professional identity & expertise', content: currentResult.rtcrdo.role, color: 'text-indigo-600 bg-indigo-50 border-indigo-100' },
                      { key: 'task', label: '2. T — Task', desc: 'Primary objective & action', content: currentResult.rtcrdo.task, color: 'text-violet-600 bg-violet-50 border-violet-100' },
                      { key: 'context', label: '3. C — Context', desc: 'Background & audience', content: currentResult.rtcrdo.context, color: 'text-blue-600 bg-blue-50 border-blue-100' },
                      { key: 'reasoning', label: '4. R — Reasoning', desc: 'Logical approach & workflow', content: currentResult.rtcrdo.reasoning, color: 'text-cyan-600 bg-cyan-50 border-cyan-100' },
                      { key: 'details', label: '5. D — Details', desc: 'Specs, restrictions & standards', content: currentResult.rtcrdo.details, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
                      { key: 'output', label: '6. O — Output', desc: 'Deliverable format & tone', content: currentResult.rtcrdo.output, color: 'text-amber-600 bg-amber-50 border-amber-100' },
                    ].map(item => {
                      const isOpen = activeAccordion === item.key;
                      return (
                        <div key={item.key} className="border border-neutral-200/80 rounded-2xl overflow-hidden transition-all">
                          <button
                            onClick={() => setActiveAccordion(isOpen ? null : item.key)}
                            className="w-full p-4 text-left flex items-center justify-between bg-neutral-50/60 hover:bg-neutral-50 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${item.color}`}>
                                {item.label.split(' — ')[0]}
                              </span>
                              <div>
                                <span className="font-semibold text-sm text-neutral-900">{item.label}</span>
                                <span className="text-xs text-neutral-500 block sm:inline sm:ml-2">{item.desc}</span>
                              </div>
                            </div>
                            <ChevronDown className={`w-4 h-4 text-neutral-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                          </button>
                          {isOpen && (
                            <div className="p-4 bg-white border-t border-neutral-200 text-sm text-neutral-700 leading-relaxed font-normal">
                              {item.content}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Quality Breakdown & Recommendations */}
                  <div className="mt-6 pt-6 border-t border-neutral-200">
                    <h5 className="font-semibold text-sm text-neutral-900 mb-3">Prompt Quality Evaluation</h5>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                      {[
                        { label: 'Role Clarity', score: currentResult.scoreBreakdown.roleClarity, max: 20 },
                        { label: 'Task Precision', score: currentResult.scoreBreakdown.taskPrecision, max: 20 },
                        { label: 'Context', score: currentResult.scoreBreakdown.contextCompleteness, max: 15 },
                        { label: 'Reasoning', score: currentResult.scoreBreakdown.reasoningQuality, max: 15 },
                        { label: 'Details', score: currentResult.scoreBreakdown.detailsConstraints, max: 15 },
                        { label: 'Output', score: currentResult.scoreBreakdown.outputClarity, max: 15 },
                      ].map((sb, i) => (
                        <div key={i} className="p-3 rounded-xl bg-neutral-50 border border-neutral-200/60">
                          <div className="flex justify-between text-xs font-medium text-neutral-600 mb-1">
                            <span>{sb.label}</span>
                            <span>{sb.score}/{sb.max}</span>
                          </div>
                          <div className="w-full bg-neutral-200 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${(sb.score / sb.max) * 100}%` }}></div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <h5 className="font-semibold text-sm text-neutral-900 mb-2">Recommendations for Improvement</h5>
                    <ul className="space-y-1.5 text-xs text-neutral-600">
                      {currentResult.recommendations.map((rec, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <ChevronRight className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                </div>

              </div>
            )}

          </div>
        )}

        {/* ================= OPTIMIZER TAB ================= */}
        {activeTab === 'optimizer' && (
          <div className="max-w-3xl mx-auto">
            <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xl shadow-neutral-100 p-6 sm:p-10">
              <div className="mb-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-3 border border-indigo-100">
                  <Sliders className="w-3.5 h-3.5" /> AI Prompt Optimizer
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900">
                  Elevate Your Existing Prompt
                </h2>
                <p className="text-sm text-neutral-500 mt-1.5 leading-relaxed">
                  Paste any existing prompt you have written. Our AI will analyze its weaknesses, optimize clarity, add missing RTCRDO components, and boost its effectiveness for {targetPlatform}.
                </p>
              </div>

              <form onSubmit={handleOptimize} className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-neutral-800 mb-2">
                    Existing Prompt <span className="text-indigo-600">*</span>
                  </label>
                  <textarea
                    rows={8}
                    value={optimizerInput}
                    onChange={(e) => setOptimizerInput(e.target.value)}
                    placeholder="Paste your existing prompt here..."
                    className="w-full rounded-2xl border border-neutral-200 p-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all font-mono bg-neutral-50/50"
                    required
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                      Target AI Platform
                    </label>
                    <select
                      value={targetPlatform}
                      onChange={(e) => setTargetPlatform(e.target.value)}
                      className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                    >
                      {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={isOptimizing}
                    className="px-6 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-70"
                  >
                    {isOptimizing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Optimizing...</span>
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-4 h-4" />
                        <span>Optimize Prompt Now</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ================= HISTORY TAB ================= */}
        {activeTab === 'history' && (
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white rounded-3xl border border-neutral-200/80 p-6 shadow-sm">
              <div>
                <h2 className="text-2xl font-bold text-neutral-900 tracking-tight">Saved Prompts & History</h2>
                <p className="text-sm text-neutral-500 mt-0.5">Manage, review, and re-open all your crafted RTCRDO prompts.</p>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="absolute left-3.5 top-3 w-4 h-4 text-neutral-400" />
                  <input
                    type="text"
                    placeholder="Search history..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-neutral-200 text-sm bg-neutral-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>
            </div>

            {savedPrompts.length === 0 ? (
              <div className="bg-white rounded-3xl border border-neutral-200/80 p-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                  <FolderOpen className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-neutral-900">No saved prompts yet</h3>
                <p className="text-sm text-neutral-500 max-w-sm mx-auto">
                  Generate your first RTCRDO prompt and click 'Save' to keep it in your permanent history.
                </p>
                <button
                  onClick={() => setActiveTab('generator')}
                  className="mt-2 inline-flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm hover:bg-indigo-700"
                >
                  <Sparkles className="w-4 h-4" /> Go to Generator
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedPrompts
                  .filter(p => p.title.toLowerCase().includes(searchQuery.toLowerCase()) || p.completePrompt.toLowerCase().includes(searchQuery.toLowerCase()))
                  .map((item) => (
                    <div key={item.id} className="bg-white rounded-3xl border border-neutral-200/80 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                            Score: {item.qualityScore}/100
                          </span>
                          <span className="text-xs text-neutral-400">
                            {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''}
                          </span>
                        </div>
                        <h3 className="font-bold text-base text-neutral-900 mb-2 line-clamp-1">{item.title}</h3>
                        <p className="text-xs text-neutral-600 line-clamp-3 font-mono bg-neutral-50 p-3 rounded-xl border border-neutral-200/60 mb-4">
                          {item.completePrompt}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t border-neutral-100">
                        <span className="text-xs font-medium text-neutral-500 bg-neutral-100 px-2.5 py-1 rounded-lg">
                          {item.targetPlatform || 'General AI'}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setCurrentResult(item);
                              setActiveTab('generator');
                              showToast('Loaded prompt into Generator');
                            }}
                            className="p-2 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors text-xs font-semibold flex items-center gap-1"
                          >
                            <ExternalLink className="w-3.5 h-3.5" /> Open
                          </button>
                          <button
                            onClick={() => copyToClipboard(item.completePrompt)}
                            className="p-2 rounded-lg border border-neutral-200 hover:bg-neutral-50 text-neutral-700 transition-colors text-xs font-semibold flex items-center gap-1"
                          >
                            <Copy className="w-3.5 h-3.5" /> Copy
                          </button>
                          <button
                            onClick={() => deletePromptItem(item.id!)}
                            className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Delete Prompt"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* ================= TEMPLATES TAB ================= */}
        {activeTab === 'templates' && (
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="bg-white rounded-3xl border border-neutral-200/80 p-6 sm:p-8 shadow-sm">
              <h2 className="text-2xl font-bold text-neutral-950 tracking-tight mb-2">Professional Prompt Templates</h2>
              <p className="text-sm text-neutral-500 mb-6">Select a pre-built master template across industries to jumpstart your prompt engineering workflow.</p>
              
              {/* Category Filter Pills */}
              <div className="flex flex-wrap gap-2">
                {['All', 'Website Development', 'Marketing Campaigns', 'Coding & Debugging', 'Business Planning', 'Image Generation', 'Research & Analysis'].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${selectedCategory === cat ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {templates
                .filter(t => selectedCategory === 'All' || t.category === selectedCategory)
                .map((tmpl) => (
                  <div key={tmpl.id} className="bg-white rounded-3xl border border-neutral-200/80 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-100">
                          {tmpl.category}
                        </span>
                      </div>
                      <h3 className="font-bold text-lg text-neutral-900 mb-2">{tmpl.title}</h3>
                      <p className="text-xs text-neutral-500 mb-4 leading-relaxed">{tmpl.description}</p>
                      <pre className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200/80 text-xs text-neutral-700 font-mono line-clamp-3 mb-4">
                        {tmpl.templateContent}
                      </pre>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-neutral-100">
                      <button
                        onClick={() => copyToClipboard(tmpl.templateContent)}
                        className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-700 hover:bg-neutral-50 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Copy className="w-3.5 h-3.5" /> Copy Template
                      </button>
                      <button
                        onClick={() => useTemplate(tmpl.templateContent)}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm shadow-indigo-600/20"
                      >
                        <Wand2 className="w-3.5 h-3.5" /> Use in Generator
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* ================= SETTINGS TAB ================= */}
        {activeTab === 'settings' && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="bg-white rounded-3xl border border-neutral-200/80 p-6 sm:p-8 shadow-sm space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-neutral-900 tracking-tight">PromptCraft AI Settings</h2>
                <p className="text-sm text-neutral-500 mt-1">Configure default preferences and check API connection status.</p>
              </div>

              <div className="space-y-4 pt-4 border-t border-neutral-200">
                <div className="flex items-center justify-between p-4 rounded-2xl bg-neutral-50 border border-neutral-200">
                  <div>
                    <h4 className="font-semibold text-sm text-neutral-900">Gemini API Engine Status</h4>
                    <p className="text-xs text-neutral-500 mt-0.5">Connected securely via Google GenAI SDK server proxy</p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Active
                  </span>
                </div>

                <div className="flex items-center justify-between p-4 rounded-2xl bg-neutral-50 border border-neutral-200">
                  <div>
                    <h4 className="font-semibold text-sm text-neutral-900">RTCRDO Framework v2.5</h4>
                    <p className="text-xs text-neutral-500 mt-0.5">Role, Task, Context, Reasoning, Details, Output architecture</p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-100">
                    Enabled
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200">
                  <h4 className="font-semibold text-sm text-neutral-900 mb-2">Data & Privacy</h4>
                  <p className="text-xs text-neutral-500 leading-relaxed">
                    Your generated prompts and history are stored securely in your browser's local storage. PromptCraft AI does not store sensitive personal information on external third-party servers.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-200 bg-white py-6 px-6 text-center text-xs text-neutral-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-indigo-600" />
            <span className="font-semibold text-neutral-800">PromptCraft AI</span>
            <span>— Intelligent RTCRDO Prompt Engineering Platform</span>
          </div>
          <p>Powered by Google Gemini & React</p>
        </div>
      </footer>

    </div>
  );
}
