import React, { useState } from 'react';
import { FileText, Sparkles, Wand2, Users, MessageSquare, TrendingUp, Languages, Copy, Download, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { GoogleGenerativeAI } from '@google/generative-ai';

type AnalysisType = 'scene' | 'dialog' | 'character' | 'tone' | 'language' | 'structure';

interface AnalysisResult {
  type: AnalysisType;
  title: string;
  content: string;
  suggestions: string[];
}

function App() {
  const [manusText, setManusText] = useState('');
  const [language, setLanguage] = useState<'bokmal' | 'nynorsk'>('bokmal');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<AnalysisResult[]>([]);
  const [apiKey, setApiKey] = useState('');

  const analyzeManus = async (type: AnalysisType) => {
    if (!manusText.trim()) {
      alert('Vennligst skriv inn manustekst først');
      return;
    }

    if (!apiKey) {
      alert('Vennligst legg til din Gemini API-nøkkel i innstillingene');
      return;
    }

    setLoading(true);
    
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const prompt = getAnalysisPrompt(type, manusText, language);
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      const parsed = parseAIResponse(text, type);
      setResults(prev => [...prev.filter(r => r.type !== type), parsed]);
    } catch (error) {
      console.error('Analysis error:', error);
      alert('Feil under analyse. Sjekk API-nøkkelen og prøv igjen.');
    } finally {
      setLoading(false);
    }
  };

  const getAnalysisPrompt = (type: AnalysisType, text: string, lang: string): string => {
    const langInstruction = lang === 'nynorsk' 
      ? 'Skriv analysen på nynorsk.' 
      : 'Skriv analysen på bokmål.';

    const basePrompt = `Du er en ekspert på norsk manusutvikling. Analyser følgende manustekst og gi detaljert, handlingsrettet feedback. ${langInstruction}

Unngå klisjeer som "dykke ned i", "et rikt teppe av", "veve sammen". Vær konkret og direkte.

MANUSTEKST:
${text}

`;

    switch (type) {
      case 'scene':
        return basePrompt + `ANALYSE AV SCENE:
- Beskriv hvordan scenen er bygget opp
- Vurder setting, atmosfære og visuelle elementer
- Gi 3 konkrete forslag til forbedringer
- Forklar hvordan scenen kan styrkes dramaturgisk`;

      case 'dialog':
        return basePrompt + `ANALYSE AV DIALOG:
- Vurder om dialogen høres naturlig ut på norsk
- Sjekk om karakterene har distinkte stemmer
- Gi 3 konkrete forslag til bedre dialog
- Påpek eventuelle utenlandske uttrykk som bør endres`;

      case 'character':
        return basePrompt + `KARAKTERANALYSE:
- Beskriv hovedkarakterene som fremgår
- Vurder karakterutvikling og motivasjon
- Gi 3 forslag til å gjøre karakterene mer nyanserte
- Forklar hvordan karakterene kan drives bedre`;

      case 'tone':
        return basePrompt + `TONALITETSANALYSE:
- Beskriv stemningen og tonen i teksten
- Vurder om tonen er konsistent gjennom teksten
- Gi 3 forslag til å forsterke den ønskede stemningen
- Påpek eventuelle tonebrudd`;

      case 'language':
        return basePrompt + `SPRÅKANALYSE:
- Vurder språklig kvalitet og flyt
- Sjekk for gjentakelser, klisjeer og svake formuleringer
- Gi 5 konkrete forslag til bedre språk
- Påpek setninger som kan strammes opp`;

      case 'structure':
        return basePrompt + `STRUKTURANALYSE:
- Vurder den dramaturgiske strukturen
- Sjekk pacing og rytme
- Gi 3 forslag til bedre flyt
- Forklar hvordan scenene kan omorganiseres for bedre effekt`;

      default:
        return basePrompt;
    }
  };

  const parseAIResponse = (text: string, type: AnalysisType): AnalysisResult => {
    const lines = text.split('\n').filter(l => l.trim());
    const suggestions = lines
      .filter(l => l.match(/^\d+[\.\)]/))
      .map(l => l.replace(/^\d+[\.\)]\s*/, ''));

    return {
      type,
      title: getTypeTitle(type),
      content: text,
      suggestions
    };
  };

  const getTypeTitle = (type: AnalysisType): string => {
    const titles: Record<AnalysisType, string> = {
      scene: 'Sceneanalyse',
      dialog: 'Dialoganalyse',
      character: 'Karakteranalyse',
      tone: 'Tone & Stemning',
      language: 'Språk & Stil',
      structure: 'Struktur'
    };
    return titles[type];
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Kopiert til utklippstavlen!');
  };

  const exportResults = () => {
    const content = results.map(r => 
      `=== ${r.title} ===\n\n${r.content}\n\n`
    ).join('\n');
    
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'manus-analyse.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Norsk Manusredaktør</h1>
                <p className="text-sm text-slate-600">AI-drevet analyse for norske manuskript</p>
              </div>
            </div>
            <button
              onClick={() => {
                const key = prompt('Skriv inn din Gemini API-nøkkel:');
                if (key) setApiKey(key);
              }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium text-slate-700 transition-colors"
            >
              {apiKey ? '✓ API-nøkkel satt' : 'Sett API-nøkkel'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Panel */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900">Manustekst</h2>
              <div className="flex items-center gap-2">
                <Languages className="w-4 h-4 text-slate-500" />
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'bokmal' | 'nynorsk')}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="bokmal">Bokmål</option>
                  <option value="nynorsk">Nynorsk</option>
                </select>
              </div>
            </div>
            <textarea
              value={manusText}
              onChange={(e) => setManusText(e.target.value)}
              placeholder="Lim inn eller skriv din manustekst her..."
              className="w-full h-96 p-4 border border-slate-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
            />
            <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
              <span>{manusText.length} tegn</span>
              <button
                onClick={() => setManusText('')}
                className="text-slate-500 hover:text-slate-700 transition-colors"
              >
                Tøm
              </button>
            </div>
          </div>

          {/* Analysis Buttons */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Analyseverktøy</h2>
            <div className="grid grid-cols-2 gap-3">
              <AnalysisButton
                icon={<Sparkles className="w-5 h-5" />}
                label="Sceneanalyse"
                onClick={() => analyzeManus('scene')}
                loading={loading}
                color="blue"
              />
              <AnalysisButton
                icon={<MessageSquare className="w-5 h-5" />}
                label="Dialog"
                onClick={() => analyzeManus('dialog')}
                loading={loading}
                color="green"
              />
              <AnalysisButton
                icon={<Users className="w-5 h-5" />}
                label="Karakterer"
                onClick={() => analyzeManus('character')}
                loading={loading}
                color="purple"
              />
              <AnalysisButton
                icon={<TrendingUp className="w-5 h-5" />}
                label="Tone & Stemning"
                onClick={() => analyzeManus('tone')}
                loading={loading}
                color="orange"
              />
              <AnalysisButton
                icon={<Wand2 className="w-5 h-5" />}
                label="Språk & Stil"
                onClick={() => analyzeManus('language')}
                loading={loading}
                color="pink"
              />
              <AnalysisButton
                icon={<FileText className="w-5 h-5" />}
                label="Struktur"
                onClick={() => analyzeManus('structure')}
                loading={loading}
                color="indigo"
              />
            </div>

            {results.length > 0 && (
              <div className="mt-6 flex gap-3">
                <button
                  onClick={exportResults}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium text-slate-700 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Eksporter alle
                </button>
                <button
                  onClick={() => setResults([])}
                  className="px-4 py-2 bg-red-50 hover:bg-red-100 rounded-lg text-sm font-medium text-red-700 transition-colors"
                >
                  Tøm resultater
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Results */}
        <AnimatePresence>
          {results.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mt-6 space-y-4"
            >
              {results.map((result) => (
                <motion.div
                  key={result.type}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-white rounded-xl shadow-sm border border-slate-200 p-6"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-slate-900">{result.title}</h3>
                    <button
                      onClick={() => copyToClipboard(result.content)}
                      className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium text-slate-700 transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                      Kopier
                    </button>
                  </div>
                  <div className="prose prose-sm max-w-none text-slate-700 whitespace-pre-wrap">
                    {result.content}
                  </div>
                  {result.suggestions.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-200">
                      <h4 className="text-sm font-semibold text-slate-900 mb-2">Forslag:</h4>
                      <ul className="space-y-1">
                        {result.suggestions.map((suggestion, i) => (
                          <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
                            <span className="text-blue-600 font-semibold">•</span>
                            {suggestion}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading Overlay */}
        <AnimatePresence>
          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
            >
              <div className="bg-white rounded-xl p-8 flex flex-col items-center gap-4">
                <Loader2 className="w-12 h-12 animate-spin text-blue-600" />
                <p className="text-lg font-medium text-slate-900">Analyserer manus...</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

interface AnalysisButtonProps {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  loading: boolean;
  color: string;
}

function AnalysisButton({ icon, label, onClick, loading, color }: AnalysisButtonProps) {
  const colorClasses: Record<string, string> = {
    blue: 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200',
    green: 'bg-green-50 hover:bg-green-100 text-green-700 border-green-200',
    purple: 'bg-purple-50 hover:bg-purple-100 text-purple-700 border-purple-200',
    orange: 'bg-orange-50 hover:bg-orange-100 text-orange-700 border-orange-200',
    pink: 'bg-pink-50 hover:bg-pink-100 text-pink-700 border-pink-200',
    indigo: 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
  };

  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg border font-medium transition-all ${colorClasses[color]} ${
        loading ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

export default App;
