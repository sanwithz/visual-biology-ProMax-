import React, { useState, useEffect, useMemo } from 'react';
import { GraphNode, QuizQuestion } from '../types';
import { getGroupColor } from '../constants';
import { Network, Sparkles, X, Info, Search, FlaskConical, BookOpen, Menu, ChevronLeft, ChevronRight, Settings, NotebookPen, GraduationCap, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';
import { explainNode, generateLectureNotes, generateQuiz } from '../services/geminiService';
import { BIOLOGY_CHAPTERS } from '../data/biologyData';
import { ChapterData } from '../utils/dataTransformers';

interface SidebarProps {
  selectedNode: GraphNode | null;
  onGenerate: (topic: string) => void;
  onSelectChapter: (chapter: ChapterData) => void;
  isGenerating: boolean;
  topic: string;
  data?: { nodes: GraphNode[] };
  apiKey: string;
  onSaveApiKey: (key: string) => void;
}

type Tab = 'explore' | 'notes' | 'quiz';

const Sidebar: React.FC<SidebarProps> = ({ selectedNode, onGenerate, onSelectChapter, isGenerating, topic: currentTopic, data, apiKey, onSaveApiKey }) => {
  const [activeTab, setActiveTab] = useState<Tab>('explore');
  const [inputTopic, setInputTopic] = useState("");
  const [explanation, setExplanation] = useState<string | null>(null);
  const [isLoadingExplanation, setIsLoadingExplanation] = useState(false);
  const [isOpen, setIsOpen] = useState(true);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [tempKey, setTempKey] = useState(apiKey);

  // Notes State
  const [notes, setNotes] = useState<string | null>(null);
  const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);

  // Quiz State
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[] | null>(null);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<{[key: number]: number}>({}); // qId -> optionIndex
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputTopic.trim()) {
      onGenerate(inputTopic);
    }
  };

  const handleChapterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const chapterTitle = e.target.value;
    const chapter = BIOLOGY_CHAPTERS.find(c => c.title === chapterTitle);
    if (chapter) {
      onSelectChapter(chapter);
    }
  };
  
  const handleSaveConfig = () => {
    onSaveApiKey(tempKey);
    setIsConfigOpen(false);
  };

  // Reset derived content when topic changes
  useEffect(() => {
    setNotes(null);
    setQuizQuestions(null);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizScore(0);
  }, [currentTopic, data]); // Reset when data/topic changes

  // Sync temp key if prop changes
  useEffect(() => {
    setTempKey(apiKey);
  }, [apiKey]);

  // Dynamically extract unique groups for the legend
  const uniqueGroups = useMemo(() => {
     if (!data?.nodes) return ["ตัวอย่าง"]; 
     return Array.from(new Set(data.nodes.map(n => n.group))).sort();
  }, [data]);

  useEffect(() => {
    if (selectedNode) {
      if (!isOpen) setIsOpen(true);
      // Switch to explore tab to show details
      setActiveTab('explore');

      setExplanation(null);
      setIsLoadingExplanation(true);
      if (selectedNode.description) {
        setExplanation(selectedNode.description);
        setIsLoadingExplanation(false);
      } else {
        explainNode(selectedNode.id, currentTopic || "General Biology", apiKey).then(text => {
            setExplanation(text);
            setIsLoadingExplanation(false);
        });
      }
    } else {
      setExplanation(null);
    }
  }, [selectedNode, currentTopic, apiKey]);

  // Generators
  const handleGenerateNotes = async () => {
    if (!apiKey) {
      setIsConfigOpen(true);
      return;
    }
    setIsGeneratingNotes(true);
    try {
      const nodeNames = data?.nodes.map(n => n.id) || [];
      const result = await generateLectureNotes(currentTopic, nodeNames, apiKey);
      setNotes(result);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingNotes(false);
    }
  };

  const handleGenerateQuiz = async () => {
    if (!apiKey) {
        setIsConfigOpen(true);
        return;
      }
    setIsGeneratingQuiz(true);
    setQuizSubmitted(false);
    setQuizAnswers({});
    try {
      const nodeNames = data?.nodes.map(n => n.id) || [];
      const result = await generateQuiz(currentTopic, nodeNames, apiKey);
      setQuizQuestions(result);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const handleQuizOptionSelect = (qId: number, optionIdx: number) => {
    if (quizSubmitted) return;
    setQuizAnswers(prev => ({...prev, [qId]: optionIdx}));
  };

  const handleSubmitQuiz = () => {
    if (!quizQuestions) return;
    let score = 0;
    quizQuestions.forEach(q => {
      if (quizAnswers[q.id] === q.answerIndex) score++;
    });
    setQuizScore(score);
    setQuizSubmitted(true);
  };

  return (
    <>
      {/* Floating Toggle Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`absolute top-8 left-8 z-30 p-4 bg-slate-900/90 text-slate-200 rounded-full shadow-2xl border border-slate-700/50 hover:bg-rose-500 hover:text-white hover:border-rose-500 transition-all duration-300 backdrop-blur-md ${isOpen ? 'opacity-0 pointer-events-none scale-75' : 'opacity-100 scale-100'}`}
        aria-label="Open Sidebar"
      >
        <Menu className="w-6 h-6" />
      </button>

      {/* Sidebar Container */}
      <div 
        className={`fixed inset-y-0 left-0 z-20 w-[34rem] bg-slate-900/95 backdrop-blur-2xl border-r border-slate-800 shadow-2xl transform transition-transform duration-500 cubic-bezier(0.16, 1, 0.3, 1) ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Close Button */}
        <button 
          onClick={() => setIsOpen(false)}
          className="absolute -right-14 top-8 p-3 bg-slate-900/90 border border-slate-700/50 text-slate-400 hover:text-white rounded-r-2xl shadow-lg backdrop-blur-md transition-colors"
          aria-label="Close Sidebar"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <div className="h-full flex flex-col overflow-hidden">
          
          {/* Header */}
          <div className="pt-10 pb-6 px-10 border-b border-slate-800/60 bg-slate-900/50 flex justify-between items-start shrink-0">
            <div className="flex items-center gap-4">
              <div className="p-2.5 bg-rose-500/10 rounded-2xl border border-rose-500/20">
                <FlaskConical className="w-6 h-6 text-rose-500" />
              </div>
              <div>
                <h1 className="font-bold text-2xl text-slate-100 tracking-tight">Visual Biology</h1>
                <p className="text-sm text-slate-500 font-medium">Interactive Graph Explorer</p>
              </div>
            </div>
            
            <button 
              onClick={() => setIsConfigOpen(true)}
              className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all"
              title="API Configuration"
            >
              <Settings className="w-6 h-6" />
            </button>
          </div>

          {/* Tab Bar */}
          <div className="px-6 pt-4 pb-2 flex gap-2 shrink-0">
            <button 
              onClick={() => setActiveTab('explore')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'explore' ? 'bg-slate-800 text-rose-400 shadow-lg' : 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-300'}`}
            >
              <Network className="w-4 h-4" /> Explore
            </button>
            <button 
              onClick={() => setActiveTab('notes')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'notes' ? 'bg-slate-800 text-rose-400 shadow-lg' : 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-300'}`}
            >
              <NotebookPen className="w-4 h-4" /> Notes
            </button>
            <button 
              onClick={() => setActiveTab('quiz')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'quiz' ? 'bg-slate-800 text-rose-400 shadow-lg' : 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-300'}`}
            >
              <GraduationCap className="w-4 h-4" /> Quiz
            </button>
          </div>

          {/* Main Content Scroll Area */}
          <div className="flex-1 overflow-y-auto custom-scrollbar px-10 py-8 space-y-12">
            
            {/* --- EXPLORE TAB --- */}
            {activeTab === 'explore' && (
              <div className="space-y-10 animate-in fade-in slide-in-from-right-4 duration-300">
                 {/* Curriculum Section */}
                <div className="space-y-5">
                  <label className="flex items-center gap-3 text-xs font-bold text-slate-400 uppercase tracking-widest opacity-80">
                    <BookOpen className="w-4 h-4 text-rose-400" /> 
                    Curriculum Module
                  </label>
                  <div className="relative group">
                    <select 
                      onChange={handleChapterChange}
                      className="w-full appearance-none bg-slate-800/50 border border-slate-700 hover:border-slate-600 rounded-2xl px-6 py-4 text-sm text-slate-200 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all cursor-pointer shadow-sm pr-12"
                      defaultValue=""
                    >
                      <option value="" disabled>Select a Learning Chapter...</option>
                      {BIOLOGY_CHAPTERS.map((c, idx) => (
                        <option key={idx} value={c.title}>
                          {c.chapter}: {c.title}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 group-hover:text-slate-300 transition-colors">
                      <ChevronRight className="w-5 h-5 rotate-90" />
                    </div>
                  </div>
                </div>

                {/* AI Search Section */}
                <div className="space-y-5">
                  <label className="flex items-center gap-3 text-xs font-bold text-slate-400 uppercase tracking-widest opacity-80">
                    <Search className="w-4 h-4 text-rose-400" />
                    AI Investigation
                  </label>
                  <form onSubmit={handleGenerate} className="flex gap-3">
                    <input
                      type="text"
                      value={inputTopic}
                      onChange={(e) => setInputTopic(e.target.value)}
                      placeholder="E.g., Photosynthesis pathways..."
                      className="flex-1 bg-slate-800/50 border border-slate-700 rounded-2xl px-6 py-4 text-sm text-slate-200 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all placeholder:text-slate-600 shadow-inner"
                    />
                    <button
                      type="submit"
                      disabled={isGenerating}
                      className="bg-rose-600 hover:bg-rose-500 disabled:bg-slate-700 disabled:cursor-not-allowed text-white p-4 rounded-2xl transition-all shadow-lg shadow-rose-900/20 active:scale-95 flex items-center justify-center min-w-[3.5rem]"
                    >
                      {isGenerating ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Sparkles className="w-5 h-5" />
                      )}
                    </button>
                  </form>
                </div>

                {/* Entity Details Section */}
                <div className="space-y-5">
                  <label className="flex items-center gap-3 text-xs font-bold text-slate-400 uppercase tracking-widest opacity-80">
                    <Info className="w-4 h-4 text-rose-400" />
                    Entity Details
                  </label>
                  
                  {selectedNode ? (
                    <div className="animate-in fade-in slide-in-from-bottom-6 duration-500 space-y-6">
                      <div className="flex items-start gap-5">
                        <div 
                          className="w-12 h-12 rounded-2xl shadow-lg flex-shrink-0 flex items-center justify-center ring-2 ring-white/5" 
                          style={{ backgroundColor: getGroupColor(selectedNode.group) }}
                        >
                          <Network className="w-6 h-6 text-white/80" />
                        </div>
                        <div>
                          <h2 className="text-2xl font-bold text-white break-words leading-tight">{selectedNode.id}</h2>
                          <div className="flex items-center gap-2 mt-2">
                             <span 
                                className="inline-block px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider text-white shadow-sm"
                                style={{ backgroundColor: getGroupColor(selectedNode.group) + 'CC' }}
                              >
                              {selectedNode.group}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-slate-800/40 rounded-3xl p-6 border border-slate-700/50 backdrop-blur-sm relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                           <Sparkles className="w-12 h-12 text-rose-500" />
                        </div>
                        
                        <h3 className="text-[10px] font-bold text-rose-400 mb-3 uppercase tracking-wide flex items-center gap-2">
                          AI Analysis
                        </h3>
                        
                        {isLoadingExplanation ? (
                          <div className="space-y-3 animate-pulse py-1">
                            <div className="h-2 bg-slate-700/50 rounded-full w-3/4"></div>
                            <div className="h-2 bg-slate-700/50 rounded-full w-full"></div>
                            <div className="h-2 bg-slate-700/50 rounded-full w-5/6"></div>
                          </div>
                        ) : (
                          <p className="text-sm text-slate-300 leading-relaxed font-light">
                            {explanation}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-600 py-12 border-2 border-dashed border-slate-800/50 rounded-3xl bg-slate-800/20">
                      <Network className="w-12 h-12 mb-4 opacity-30" />
                      <p className="text-sm font-medium opacity-60">Select a node to inspect</p>
                    </div>
                  )}
                </div>

                {/* Legend */}
                <div className="pt-6 border-t border-slate-800/60">
                   <div className="grid grid-cols-2 gap-y-4 gap-x-6">
                    {uniqueGroups.map((group) => {
                      const color = getGroupColor(group);
                      return (
                        <div key={group} className="flex items-center gap-3 group cursor-help">
                          <div className="w-2.5 h-2.5 rounded-full ring-2 ring-transparent group-hover:ring-white/10 transition-all duration-300" style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}60` }} />
                          <span className="text-xs font-medium text-slate-400 group-hover:text-slate-200 transition-colors capitalize tracking-wide truncate">{group}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* --- NOTES TAB --- */}
            {activeTab === 'notes' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300 min-h-[50vh]">
                 <div className="flex items-center justify-between">
                   <h2 className="text-xl font-bold text-slate-200">Lecture Summary</h2>
                   <span className="text-xs font-medium text-slate-500 px-3 py-1 bg-slate-800 rounded-full truncate max-w-[150px]">{currentTopic}</span>
                 </div>

                 {!notes ? (
                    <div className="flex flex-col items-center justify-center text-center py-10 space-y-6">
                       <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center text-rose-500/50">
                          <NotebookPen className="w-10 h-10" />
                       </div>
                       <div className="max-w-xs">
                          <p className="text-slate-400 mb-6">Generate a comprehensive take-home note summary based on the current biological network.</p>
                          <button 
                            onClick={handleGenerateNotes}
                            disabled={isGeneratingNotes}
                            className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold py-3 px-6 rounded-xl shadow-lg shadow-rose-900/20 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                          >
                             {isGeneratingNotes ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                             Generate Notes
                          </button>
                       </div>
                    </div>
                 ) : (
                    <div className="space-y-6">
                        <div className="prose prose-invert prose-sm max-w-none text-slate-300 prose-headings:text-rose-400 prose-strong:text-white prose-a:text-rose-400">
                          {/* Simple Markdown Rendering - Header/Bold/List handling */}
                          {notes.split('\n').map((line, i) => {
                             if (line.startsWith('# ')) return <h1 key={i} className="text-2xl font-bold mt-6 mb-4 pb-2 border-b border-slate-700">{line.replace('# ', '')}</h1>;
                             if (line.startsWith('## ')) return <h2 key={i} className="text-xl font-bold mt-6 mb-3 text-rose-400">{line.replace('## ', '')}</h2>;
                             if (line.startsWith('### ')) return <h3 key={i} className="text-lg font-bold mt-4 mb-2 text-rose-300">{line.replace('### ', '')}</h3>;
                             if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc marker:text-rose-500 pl-1 py-1">{line.replace(/^[-*] /, '')}</li>;
                             return <p key={i} className="my-2 leading-relaxed opacity-90">{line}</p>
                          })}
                        </div>
                        <button 
                            onClick={handleGenerateNotes}
                            disabled={isGeneratingNotes}
                            className="w-full mt-8 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-3 px-6 rounded-xl border border-slate-700 transition-all flex items-center justify-center gap-2"
                          >
                             <RefreshCw className={`w-4 h-4 ${isGeneratingNotes ? "animate-spin" : ""}`} />
                             Regenerate
                          </button>
                    </div>
                 )}
              </div>
            )}

            {/* --- QUIZ TAB --- */}
            {activeTab === 'quiz' && (
               <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300 min-h-[50vh]">
                 <div className="flex items-center justify-between">
                   <h2 className="text-xl font-bold text-slate-200">Knowledge Check</h2>
                   <span className="text-xs font-medium text-slate-500 px-3 py-1 bg-slate-800 rounded-full truncate max-w-[150px]">{currentTopic}</span>
                 </div>

                 {!quizQuestions ? (
                     <div className="flex flex-col items-center justify-center text-center py-10 space-y-6">
                       <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center text-rose-500/50">
                          <GraduationCap className="w-10 h-10" />
                       </div>
                       <div className="max-w-xs">
                          <p className="text-slate-400 mb-6">Test your understanding of {currentTopic} with a quick AI-generated mini quiz.</p>
                          <button 
                            onClick={handleGenerateQuiz}
                            disabled={isGeneratingQuiz}
                            className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold py-3 px-6 rounded-xl shadow-lg shadow-rose-900/20 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                          >
                             {isGeneratingQuiz ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                             Start Quiz
                          </button>
                       </div>
                    </div>
                 ) : (
                    <div className="space-y-8">
                       {/* Score Header */}
                       {quizSubmitted && (
                          <div className={`p-4 rounded-2xl flex items-center justify-between ${quizScore >= 3 ? 'bg-emerald-500/10 border border-emerald-500/30' : 'bg-rose-500/10 border border-rose-500/30'}`}>
                             <div className="flex items-center gap-3">
                                {quizScore >= 3 ? <CheckCircle2 className="text-emerald-500 w-6 h-6" /> : <Info className="text-rose-500 w-6 h-6" />}
                                <div className="font-bold text-lg text-slate-200">
                                   Score: <span className={quizScore >= 3 ? 'text-emerald-400' : 'text-rose-400'}>{quizScore}</span> / {quizQuestions.length}
                                </div>
                             </div>
                             <div className="text-xs font-medium text-slate-500">
                                {quizScore === 5 ? 'Perfect!' : quizScore >= 3 ? 'Good Job!' : 'Keep Studying!'}
                             </div>
                          </div>
                       )}

                       {/* Questions */}
                       <div className="space-y-8">
                          {quizQuestions.map((q, idx) => {
                             const isAnswered = quizAnswers[q.id] !== undefined;
                             const isCorrect = isAnswered && quizAnswers[q.id] === q.answerIndex;
                             const userSelected = quizAnswers[q.id];

                             return (
                                <div key={q.id} className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-6 transition-all hover:border-slate-600/80">
                                   <h3 className="text-base font-semibold text-slate-200 mb-4 flex gap-3">
                                      <span className="text-rose-500 font-bold">{idx + 1}.</span> {q.question}
                                   </h3>
                                   <div className="space-y-3">
                                      {q.options.map((opt, optIdx) => {
                                         let btnClass = "w-full text-left p-3 rounded-xl text-sm font-medium transition-all border ";
                                         
                                         if (quizSubmitted) {
                                            if (optIdx === q.answerIndex) {
                                               btnClass += "bg-emerald-500/20 border-emerald-500/50 text-emerald-200";
                                            } else if (optIdx === userSelected && optIdx !== q.answerIndex) {
                                               btnClass += "bg-rose-500/20 border-rose-500/50 text-rose-200";
                                            } else {
                                               btnClass += "bg-slate-800/50 border-transparent text-slate-500 opacity-50";
                                            }
                                         } else {
                                            if (userSelected === optIdx) {
                                               btnClass += "bg-rose-500 text-white border-rose-600 shadow-lg shadow-rose-900/20";
                                            } else {
                                               btnClass += "bg-slate-900/50 border-slate-700/50 text-slate-400 hover:bg-slate-800 hover:text-slate-200 hover:border-slate-600";
                                            }
                                         }

                                         return (
                                            <button 
                                              key={optIdx}
                                              onClick={() => handleQuizOptionSelect(q.id, optIdx)}
                                              disabled={quizSubmitted}
                                              className={btnClass}
                                            >
                                               {opt}
                                            </button>
                                         )
                                      })}
                                   </div>
                                   
                                   {/* Explanation (Show after submit) */}
                                   {quizSubmitted && (
                                      <div className={`mt-4 pt-4 border-t ${isCorrect ? 'border-emerald-500/20' : 'border-rose-500/20'}`}>
                                         <p className="text-xs text-slate-400">
                                            <span className="font-bold uppercase tracking-wider text-[10px] mr-2">Explanation:</span>
                                            {q.explanation}
                                         </p>
                                      </div>
                                   )}
                                </div>
                             )
                          })}
                       </div>

                       {!quizSubmitted ? (
                          <button 
                            onClick={handleSubmitQuiz}
                            disabled={Object.keys(quizAnswers).length !== quizQuestions.length}
                            className="w-full bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-600 disabled:cursor-not-allowed text-white font-bold py-4 px-6 rounded-xl shadow-lg transition-all active:scale-95"
                          >
                             Submit Answers
                          </button>
                       ) : (
                          <button 
                            onClick={handleGenerateQuiz}
                            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-3 px-6 rounded-xl border border-slate-700 transition-all flex items-center justify-center gap-2"
                          >
                             <RefreshCw className="w-4 h-4" />
                             Try New Quiz
                          </button>
                       )}
                    </div>
                 )}
               </div>
            )}
            
          </div>
        </div>
      </div>

      {/* API Config Modal */}
      {isConfigOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-6 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-10 w-full max-w-lg shadow-2xl relative animate-in zoom-in-95 duration-200">
            <button 
              onClick={() => setIsConfigOpen(false)} 
              className="absolute right-6 top-6 text-slate-500 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
            
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-rose-500/10 rounded-2xl border border-rose-500/20">
                <Settings className="w-8 h-8 text-rose-500" />
              </div>
              <h3 className="text-2xl font-bold text-white">API Configuration</h3>
            </div>
            
            <p className="text-slate-400 mb-8 text-base leading-relaxed">
              To use AI Investigation and Analysis features, please provide your Google Gemini API Key. This key is stored locally on your device.
            </p>
            
            <div className="space-y-3 mb-8">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Gemini API Key</label>
              <input 
                type="password" 
                value={tempKey} 
                onChange={e => setTempKey(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-rose-500/50 focus:border-rose-500 outline-none transition-all placeholder:text-slate-600"
                placeholder="AIzaSy..."
              />
            </div>
            
            <div className="flex justify-end gap-4">
              <button 
                onClick={() => setIsConfigOpen(false)} 
                className="px-6 py-3 text-slate-400 hover:text-white font-medium transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveConfig} 
                className="px-8 py-3 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold shadow-lg shadow-rose-900/20 hover:shadow-rose-900/40 transition-all active:scale-95"
              >
                Save Configuration
              </button>
            </div>
            
             <p className="mt-6 text-center text-xs text-slate-600">
              Don't have a key? <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-rose-400 hover:underline">Get one from Google AI Studio</a>
            </p>
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;