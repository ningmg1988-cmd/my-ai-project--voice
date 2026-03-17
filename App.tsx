
import React, { useState, useRef, useEffect } from 'react';
import { GeminiService } from './services/geminiService';
import { RecapState, VoiceName, VoiceDescriptions, StoryTone, ToneDescriptions, BackgroundLibrary, AudioMasteringConfig, TransitionStyle, BgmLibrary, BRollScene, GeneratedBgm, GlossaryTerms, PlotPoint, CharacterArc, VoiceSettings } from './types';
import { decode, decodeAudioData, audioBufferToWav, applyEffects } from './utils/audioUtils';

const PRODUCTION_MESSAGES = [
  "Director's Log: Analyzing plot for key frames...",
  "Director's Log: Simulating cinematic lighting...",
  "Director's Log: Rendering high-fidelity textures...",
  "Director's Log: Applying tone-specific color grading...",
  "Director's Log: Fine-tuning camera motion paths...",
  "Director's Log: Finalizing frame-by-frame details...",
  "Almost there: Wrapping up production..."
];

type IngestSource = 'youtube' | 'upload';

// Glossary Term Component with Tooltip behavior
const Term: React.FC<{ name: string; children?: React.ReactNode }> = ({ name, children }) => {
  const termData = GlossaryTerms.find(t => t.term.toUpperCase() === name.toUpperCase());
  if (!termData) return <>{children || name}</>;

  return (
    <div className="group relative inline-block">
      <span className="cursor-help border-b border-dotted border-slate-500/50 hover:text-amber-400 hover:border-amber-400 transition-all">
        {children || name}
      </span>
      <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-64 p-4 bg-slate-900 border border-slate-700 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] opacity-0 group-hover:opacity-100 transition-all duration-200 z-[100] transform translate-y-2 group-hover:translate-y-0 backdrop-blur-xl">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-lg">{termData.icon}</span>
          <span className="text-[10px] font-black text-amber-500 uppercase tracking-widest">{termData.term}</span>
          <span className="ml-auto text-[8px] px-1.5 py-0.5 bg-slate-800 rounded-md text-slate-500 font-bold uppercase">{termData.category}</span>
        </div>
        <p className="text-[11px] text-slate-300 leading-relaxed myanmar-font">{termData.definition}</p>
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-slate-900"></div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [state, setState] = useState<RecapState>({
    transcript: '',
    title: '',
    script: '',
    hooks: [],
    plotPoints: [],
    characters: [],
    bRollScenes: [],
    generatedBgmList: [],
    isGeneratingScript: false,
    isGeneratingAudio: false,
    isGeneratingMusic: false,
    isAnalyzingStory: false,
    isFullProducing: false,
    audioUrl: null,
    error: null,
    narrationSpeed: 1.05,
    voiceSettings: {
      pitch: 0,
      intensity: 'Natural',
      pacing: 'Normal',
      articulation: 'Clear'
    },
    enableMastering: true,
    masteringConfig: {
      compressorThreshold: -18,
      compressorRatio: 4,
      eqHighGain: 4,
      eqHighMidGain: 2,
      eqLowMidGain: 2,
      eqLowGain: 2,
      limiterThreshold: -1,
      noiseGateThreshold: -40,
      noiseGateRelease: 150,
      saturationAmount: 10,
      stereoWidth: 1.0,
      transientAttack: 0,
      transientSustain: 0,
      reverbMix: 0.1,
      delayMix: 0,
      delayTime: 0.3,
      delayFeedback: 0.2
    },
    selectedTone: StoryTone.Dramatic,
    backgroundImageUrl: BackgroundLibrary[0].url,
    introImage: null,
    outroImage: null,
    transitionStyle: TransitionStyle.Cinematic,
    selectedBgmUrl: null,
    bgmVolume: 0.15,
    systemCore: 'Auto',
    gpuBoost: false
  });

  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [ingestSource, setIngestSource] = useState<IngestSource>('youtube');
  const [isAnalyzingScenes, setIsAnalyzingScenes] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<VoiceName>(VoiceName.Kore);
  const [demoLoadingVoice, setDemoLoadingVoice] = useState<VoiceName | null>(null);
  const [showMasteringPanel, setShowMasteringPanel] = useState(false);
  
  // Voice Filtering State
  const [voiceFilterGender, setVoiceFilterGender] = useState<'All' | 'Male' | 'Female'>('All');
  const [voiceFilterCategory, setVoiceFilterCategory] = useState<'All' | 'News' | 'Cinematic' | 'Commercial' | 'Documentary' | 'Storyteller'>('All');
  const [voiceSearchQuery, setVoiceSearchQuery] = useState('');
  const [isVoiceDropdownOpen, setIsVoiceDropdownOpen] = useState(false);
  const voiceDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (voiceDropdownRef.current && !voiceDropdownRef.current.contains(event.target as Node)) {
        setIsVoiceDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  
  // Mandatory API Key Selection for Veo
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);

  // Hardware/Performance simulation state
  const [hwStatus, setHwStatus] = useState({ cpu: 12, gpu: 8, npu: 0 });

  // Video specific state
  const [isVideoGenerating, setIsVideoGenerating] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [currentProdMessage, setCurrentProdMessage] = useState(0);
  
  // Preview System State
  const [activePreviewId, setActivePreviewId] = useState<'trailer' | string>('trailer');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scriptTextareaRef = useRef<HTMLTextAreaElement>(null);
  const demoAudioRef = useRef<HTMLAudioElement | null>(null);

  // Check for API key on mount
  useEffect(() => {
    const checkKey = async () => {
      const selected = await (window as any).aistudio.hasSelectedApiKey();
      setHasApiKey(selected);
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    await (window as any).aistudio.openSelectKey();
    setHasApiKey(true);
  };

  useEffect(() => {
    let interval: any;
    const isAnyActive = isVideoGenerating || state.isFullProducing || state.isGeneratingAudio || state.bRollScenes.some(s => s.isGenerating) || state.isGeneratingScript || isAnalyzingScenes || state.isGeneratingMusic || demoLoadingVoice !== null || state.isAnalyzingStory;
    
    if (isAnyActive) {
      interval = setInterval(() => {
        setCurrentProdMessage(prev => (prev + 1) % PRODUCTION_MESSAGES.length);
        
        let targetCpu = Math.floor(Math.random() * 10) + 5;
        let targetGpu = Math.floor(Math.random() * 10) + 5;
        let targetNpu = Math.floor(Math.random() * 5);

        if (state.gpuBoost) {
          targetGpu += 80;
          targetNpu += 40;
        }

        if (state.systemCore === 'CPU') {
          targetCpu += 85;
          targetGpu += 5;
        } else if (state.systemCore === 'GPU') {
          targetGpu += 92;
          targetCpu += 15;
        } else if (state.systemCore === 'NPU' || isAnalyzingScenes || state.isAnalyzingStory) {
          targetNpu += 96;
          targetCpu += 5;
          targetGpu += 15;
        } else {
          if (isVideoGenerating || state.bRollScenes.some(s => s.isGenerating)) {
            targetGpu += 50;
            targetNpu += 75;
            targetCpu += 10;
          }
          if (state.isFullProducing || state.isGeneratingAudio || state.isGeneratingScript || state.isGeneratingMusic) {
            targetCpu += 40;
            targetNpu += 35;
          }
        }

        setHwStatus({
          cpu: Math.min(99, targetCpu),
          gpu: Math.min(99, targetGpu),
          npu: Math.min(99, targetNpu)
        });
      }, 2000);
    } else {
      setHwStatus({ cpu: 5, gpu: 3, npu: 0 });
    }
    return () => clearInterval(interval);
  }, [isVideoGenerating, state.isFullProducing, state.isGeneratingAudio, state.bRollScenes, state.systemCore, state.isGeneratingScript, isAnalyzingScenes, state.isGeneratingMusic, state.gpuBoost, demoLoadingVoice, state.isAnalyzingStory]);

  const handleError = (err: any) => {
    console.error("Caught Error:", err);
    let message = "An error occurred.";
    if (typeof err === 'string') message = err;
    else if (err?.message) message = err.message;
    
    if (message.includes("Requested entity was not found")) {
      setHasApiKey(false);
      message = "High-quality video features require a paid project API key. Please select a key from a paid GCP project.";
    }

    if (message.includes("permission") || message.includes("403")) {
      message = "Access Denied for Video Generation. Please ensure you have selected a PAID Google Cloud Project API Key in the settings.";
    }

    setState(prev => ({ ...prev, error: message }));
  };

  const handlePlayVoiceDemo = async (voice: VoiceName) => {
    setDemoLoadingVoice(voice);
    try {
      const gemini = new GeminiService();
      const demoText = `Ready for production. This is the ${voice} narrator profile. Ready to recap.`;
      const base64Audio = await gemini.generateAudio(demoText, voice, state.voiceSettings);
      
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const rawBuffer = await decodeAudioData(decode(base64Audio), audioCtx, 24000, 1);
      const wavBlob = audioBufferToWav(rawBuffer);
      const url = URL.createObjectURL(wavBlob);
      
      if (demoAudioRef.current) {
        demoAudioRef.current.src = url;
        demoAudioRef.current.play();
      } else {
        const audio = new Audio(url);
        audio.play();
        (demoAudioRef as any).current = audio;
      }
    } catch (err) {
      handleError(err);
    } finally {
      setDemoLoadingVoice(null);
    }
  };

  const handleFetchUrl = async () => {
    if (!youtubeUrl.trim()) {
      setState(prev => ({ ...prev, error: "ကျေးဇူးပြု၍ YouTube URL ထည့်ပေးပါ။" }));
      return;
    }
    setState(prev => ({ ...prev, isGeneratingScript: true, error: null }));
    try {
      const gemini = new GeminiService();
      const transcript = await gemini.fetchTranscriptFromUrl(youtubeUrl);
      setState(prev => ({ ...prev, transcript, isGeneratingScript: false }));
    } catch (err: any) {
      handleError(err);
      setState(prev => ({ ...prev, isGeneratingScript: false }));
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setState(prev => ({ ...prev, isGeneratingScript: true, error: null }));
    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64Data = (e.target?.result as string).split(',')[1];
        const gemini = new GeminiService();
        const transcript = await gemini.processVideo(base64Data, file.type);
        setState(prev => ({ ...prev, transcript, isGeneratingScript: false }));
      };
      reader.onerror = () => {
        setState(prev => ({ ...prev, error: "ဖိုင်ဖတ်၍မရပါ။", isGeneratingScript: false }));
      };
      reader.readAsDataURL(file);
    } catch (err) {
      handleError(err);
      setState(prev => ({ ...prev, isGeneratingScript: false }));
    }
  };

  const handleGenerateFullTrailer = async () => {
    if (!state.title || !state.script) {
      setState(prev => ({ ...prev, error: "Please generate a script first." }));
      return;
    }
    setIsVideoGenerating(true);
    setState(prev => ({ ...prev, error: null }));
    try {
      const gemini = new GeminiService();
      const url = await gemini.generateVideo(`Epic cinematic trailer for "${state.title}". Tonality: ${state.selectedTone}.`, state.selectedTone);
      setVideoUrl(url);
      setActivePreviewId('trailer');
    } catch (err: any) {
      handleError(err);
    } finally {
      setIsVideoGenerating(false);
    }
  };

  const handleAnalyzeStory = async () => {
    if (!state.script) return;
    setState(prev => ({ ...prev, isAnalyzingStory: true, error: null }));
    try {
      const gemini = new GeminiService();
      const analysis = await gemini.analyzeStory(state.script);
      setState(prev => ({ ...prev, ...analysis, isAnalyzingStory: false }));
    } catch (err) {
      handleError(err);
      setState(prev => ({ ...prev, isAnalyzingStory: false }));
    }
  };

  const handleAnalyzeBrollStoryboards = async () => {
    if (!state.script) return;
    setIsAnalyzingScenes(true);
    try {
      const gemini = new GeminiService();
      const scenes = await gemini.analyzeScenes(state.script, state.selectedTone);
      const bRollScenes: BRollScene[] = scenes.map((s, idx) => ({
        id: `scene-${idx}`,
        prompt: s.prompt,
        keywords: s.keywords,
        timestamp: s.timestamp,
        url: null,
        isGenerating: false,
        assignedCore: state.systemCore === 'Auto' ? (idx % 2 === 0 ? 'GPU' : 'NPU') : state.systemCore
      }));
      setState(prev => ({ ...prev, bRollScenes }));
    } catch (err) {
      handleError(err);
    } finally {
      setIsAnalyzingScenes(false);
    }
  };

  const handleGenerateSingleBroll = async (sceneId: string) => {
    const sceneIndex = state.bRollScenes.findIndex(s => s.id === sceneId);
    if (sceneIndex === -1) return;
    const scene = state.bRollScenes[sceneIndex];

    setState(prev => {
      const newScenes = [...prev.bRollScenes];
      newScenes[sceneIndex] = { ...newScenes[sceneIndex], isGenerating: true };
      return { ...prev, bRollScenes: newScenes };
    });

    try {
      const gemini = new GeminiService();
      const url = await gemini.generateVideo(scene.prompt, state.selectedTone);
      setState(prev => {
        const newScenes = [...prev.bRollScenes];
        newScenes[sceneIndex] = { ...newScenes[sceneIndex], isGenerating: false, url };
        return { ...prev, bRollScenes: newScenes };
      });
      setActivePreviewId(sceneId);
    } catch (err) {
      handleError(err);
      setState(prev => {
        const newScenes = [...prev.bRollScenes];
        newScenes[sceneIndex] = { ...newScenes[sceneIndex], isGenerating: false };
        return { ...prev, bRollScenes: newScenes };
      });
    }
  };

  const handleGenerateScript = async () => {
    if (!state.transcript.trim()) return;
    setState(prev => ({ ...prev, isGeneratingScript: true, error: null }));
    try {
      const gemini = new GeminiService();
      const script = await gemini.generateRecapScript(state.transcript, state.selectedTone);
      const [hooks, title] = await Promise.all([gemini.extractHooks(script), gemini.generateTitle(script)]);
      setState(prev => ({ ...prev, script, hooks, title, isGeneratingScript: false }));
    } catch (err) {
      handleError(err);
      setState(prev => ({ ...prev, isGeneratingScript: false }));
    }
  };

  const handleGenerateAudio = async () => {
    if (!state.script) return;
    setState(prev => ({ ...prev, isGeneratingAudio: true, error: null }));
    try {
      const gemini = new GeminiService();
      const base64Audio = await gemini.generateAudio(state.script, selectedVoice, state.voiceSettings);
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const rawBuffer = await decodeAudioData(decode(base64Audio), audioCtx, 24000, 1);
      
      let bgmBuffer: AudioBuffer | undefined = undefined;
      if (state.selectedBgmUrl) {
         try {
           const bgmResp = await fetch(state.selectedBgmUrl);
           const bgmArrayBuffer = await bgmResp.arrayBuffer();
           bgmBuffer = await audioCtx.decodeAudioData(bgmArrayBuffer);
         } catch (e) {
           console.warn("BGM load failed:", e);
         }
      }

      const masteredBuffer = await applyEffects(
        rawBuffer,
        state.narrationSpeed,
        state.enableMastering,
        state.masteringConfig,
        bgmBuffer,
        state.bgmVolume
      );

      const wavBlob = audioBufferToWav(masteredBuffer);
      const url = URL.createObjectURL(wavBlob);
      setState(prev => ({ ...prev, audioUrl: url, isGeneratingAudio: false }));
    } catch (err) {
      handleError(err);
      setState(prev => ({ ...prev, isGeneratingAudio: false }));
    }
  };

  const updateMastering = (key: keyof AudioMasteringConfig, val: number) => {
      setState(prev => ({
          ...prev,
          masteringConfig: {
              ...prev.masteringConfig,
              [key]: val
          }
      }));
  };

  const getCurrentPreviewUrl = () => {
    if (activePreviewId === 'trailer') return videoUrl;
    const scene = state.bRollScenes.find(s => s.id === activePreviewId);
    return scene?.url || null;
  };

  // Mandatory Key Selection Screen
  if (hasApiKey === false) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 p-10 rounded-[2.5rem] text-center shadow-2xl backdrop-blur-xl">
          <div className="w-16 h-16 bg-amber-500/10 text-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-6 text-3xl">🔑</div>
          <h2 className="text-2xl font-black text-white mb-4 uppercase tracking-widest">Setup Required</h2>
          <p className="text-slate-400 text-sm mb-8 leading-relaxed myanmar-font">
            ဗီဒီယိုဖန်တီးမှု စနစ်များကို အသုံးပြုရန် Paid Project မှ API Key တစ်ခုကို ရွေးချယ်ပေးရန် လိုအပ်ပါသည်။
            <br/><br/>
            Please select an API key from a paid GCP project. Check the <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="text-amber-500 hover:underline">billing documentation</a>.
          </p>
          <button onClick={handleSelectKey} className="w-full py-4 bg-amber-500 text-slate-950 rounded-2xl font-black uppercase tracking-widest hover:bg-amber-400 transition-all shadow-[0_10px_30px_rgba(245,158,11,0.2)]">
            Select API Key
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col items-center max-w-6xl mx-auto">
      <header className="w-full text-center mb-12">
        <h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-amber-500 to-red-500 mb-2 animate-gradient-x">Recap Studio <span className="text-white">Pro</span></h1>
        <p className="text-slate-500 text-lg myanmar-font font-medium uppercase tracking-[0.2em]">Automated Production Workflow</p>
      </header>

      {state.error && (
        <div className="w-full mb-8 bg-red-500/10 border border-red-500/30 rounded-2xl p-4 flex items-center justify-between gap-4 animate-in fade-in slide-in-from-top-4">
          <div className="flex items-center gap-3">
            <span className="p-2 bg-red-500/20 text-red-500 rounded-xl">⚠️</span>
            <p className="text-sm font-medium text-red-200">{state.error}</p>
          </div>
          <button onClick={() => setState(p => ({ ...p, error: null }))} className="text-red-500 hover:text-red-400 p-2">✕</button>
        </div>
      )}
      
      <main className="w-full grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-8">
        <section className="space-y-8">
          <div className="bg-slate-900/40 rounded-3xl border border-slate-800 p-6 shadow-xl backdrop-blur-xl">
             <div className="flex gap-4 mb-6 bg-slate-950/40 p-1.5 rounded-2xl w-fit">
               <button onClick={() => setIngestSource('youtube')} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${ingestSource === 'youtube' ? 'bg-amber-500 text-slate-950' : 'text-slate-500 hover:text-slate-300'}`}>YouTube URL</button>
               <button onClick={() => setIngestSource('upload')} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${ingestSource === 'upload' ? 'bg-amber-500 text-slate-950' : 'text-slate-500 hover:text-slate-300'}`}>Video Upload</button>
             </div>

             {ingestSource === 'youtube' ? (
               <div className="flex flex-col md:flex-row gap-4">
                  <input type="text" value={youtubeUrl} onChange={e => setYoutubeUrl(e.target.value)} placeholder="Paste YouTube Video URL..." className="flex-grow bg-slate-950/60 border border-slate-700 rounded-2xl px-6 py-4 text-slate-200 outline-none focus:border-amber-500 transition-all font-medium" />
                  <button onClick={handleFetchUrl} disabled={state.isGeneratingScript} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-8 py-4 rounded-2xl transition-all disabled:opacity-50">Fetch</button>
               </div>
             ) : (
               <div onClick={() => fileInputRef.current?.click()} className="group border-2 border-dashed border-slate-700 rounded-3xl p-10 flex flex-col items-center justify-center gap-4 hover:border-amber-500/50 hover:bg-slate-950/60 cursor-pointer transition-all">
                 <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="video/*" className="hidden" />
                 <p className="text-sm font-black text-slate-200 uppercase tracking-widest">Upload Movie File</p>
               </div>
             )}
          </div>

          <div className="bg-slate-900/40 rounded-[2.5rem] border border-slate-800 p-8 shadow-2xl backdrop-blur-xl min-h-[500px] flex flex-col relative overflow-hidden">
             <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-black flex items-center gap-3">Script Editor</h2>
              <div className="flex gap-2">
                 <button onClick={handleGenerateScript} disabled={state.isGeneratingScript || !state.transcript} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-[9px] font-black uppercase tracking-widest disabled:opacity-50 transition-all">Rewrite Script</button>
                 <button onClick={handleAnalyzeStory} disabled={state.isAnalyzingStory || !state.script} className="px-4 py-2 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-400 border border-indigo-500/30 rounded-xl text-[9px] font-black uppercase tracking-widest disabled:opacity-50 transition-all">Analyze Plot & Arcs</button>
              </div>
            </div>
            <input type="text" className="w-full bg-transparent border-b border-slate-800 py-4 mb-6 text-2xl font-black text-slate-100 focus:border-amber-500 outline-none myanmar-font" value={state.title} onChange={e => setState(p => ({ ...p, title: e.target.value }))} placeholder="Movie Title..." />
            <textarea ref={scriptTextareaRef} className={`w-full flex-grow bg-transparent text-slate-300 text-lg leading-relaxed outline-none myanmar-font resize-none ${!state.script && !state.isGeneratingScript ? 'opacity-20' : ''}`} value={state.script} onChange={e => setState(p => ({ ...p, script: e.target.value }))} placeholder="Script content..." />
            {(state.isGeneratingScript || state.isAnalyzingStory) && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/60 backdrop-blur-sm">
                <div className="w-12 h-12 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin mb-4"></div>
                <span className="text-[10px] font-black text-amber-500 uppercase tracking-[0.4em] animate-pulse">Neural Insight Active...</span>
              </div>
            )}
          </div>

          <div className="bg-slate-900/40 rounded-[2.5rem] border border-slate-800 p-8 shadow-2xl backdrop-blur-xl">
             <h2 className="text-2xl font-black mb-8 flex items-center gap-3">
               <span className="p-2 bg-amber-500/10 text-amber-500 rounded-xl">🗣️</span>
               Myanmar Voice Calibration
             </h2>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                   <div className="space-y-2">
                      <div className="flex justify-between items-center">
                         <span className="text-[10px] font-black text-slate-500 uppercase">Vocal Pitch</span>
                         <span className="text-[10px] font-mono text-amber-500">{state.voiceSettings.pitch > 0 ? `+${state.voiceSettings.pitch}` : state.voiceSettings.pitch}</span>
                      </div>
                      <input type="range" min="-10" max="10" step="1" value={state.voiceSettings.pitch} onChange={e => setState(p => ({...p, voiceSettings: {...p.voiceSettings, pitch: parseInt(e.target.value)}}))} className="w-full accent-amber-500" />
                   </div>
                   <div className="space-y-2">
                      <span className="text-[10px] font-black text-slate-500 uppercase">Intensity Profile</span>
                      <div className="grid grid-cols-2 gap-2">
                         {['Natural', 'Dramatic', 'Whisper', 'Shouting'].map(level => (
                           <button key={level} onClick={() => setState(p => ({...p, voiceSettings: {...p.voiceSettings, intensity: level as any}}))} className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${state.voiceSettings.intensity === level ? 'bg-amber-500 border-amber-500 text-slate-950' : 'bg-slate-950/40 border-slate-800 text-slate-500 hover:border-slate-700'}`}>{level}</button>
                         ))}
                      </div>
                   </div>
                </div>
                <div className="space-y-6">
                   <div className="space-y-2">
                      <span className="text-[10px] font-black text-slate-500 uppercase">Pacing Strategy</span>
                      <div className="flex gap-2">
                         {['Slow', 'Normal', 'Fast'].map(speed => (
                           <button key={speed} onClick={() => setState(p => ({...p, voiceSettings: {...p.voiceSettings, pacing: speed as any}}))} className={`flex-grow px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${state.voiceSettings.pacing === speed ? 'bg-indigo-500 border-indigo-500 text-white' : 'bg-slate-950/40 border-slate-800 text-slate-500 hover:border-slate-700'}`}>{speed}</button>
                         ))}
                      </div>
                   </div>
                   <div className="space-y-2">
                      <span className="text-[10px] font-black text-slate-500 uppercase">Myanmar Articulation</span>
                      <div className="flex gap-2">
                         {['Clear', 'Colloquial'].map(style => (
                           <button key={style} onClick={() => setState(p => ({...p, voiceSettings: {...p.voiceSettings, articulation: style as any}}))} className={`flex-grow px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${state.voiceSettings.articulation === style ? 'bg-indigo-500 border-indigo-500 text-white' : 'bg-slate-950/40 border-slate-800 text-slate-500 hover:border-slate-700'}`}>{style}</button>
                         ))}
                      </div>
                      <p className="text-[9px] text-slate-600 mt-2 italic myanmar-font">"Colloquial" style uses common particles for a more natural YouTube feel.</p>
                   </div>
                </div>
             </div>
          </div>

          <div className="bg-slate-900/40 rounded-[2.5rem] border border-slate-800 p-8 shadow-2xl backdrop-blur-xl">
             <div className="flex items-center justify-between mb-8">
               <h2 className="text-2xl font-black flex items-center gap-3">
                 <span className="p-2 bg-violet-500/10 text-violet-400 rounded-xl">🎞️</span>
                 B-Roll Production Suite
               </h2>
               <div className="flex gap-2">
                 <button onClick={handleAnalyzeBrollStoryboards} disabled={isAnalyzingScenes || !state.script} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-[9px] font-black uppercase tracking-widest disabled:opacity-50 transition-all">Generate Storyboards</button>
               </div>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {state.bRollScenes.map((scene) => (
                 <div key={scene.id} className="p-5 bg-slate-950/40 border border-slate-800 rounded-2xl group hover:border-violet-500/50 transition-all">
                    <div className="flex justify-between items-start mb-4">
                       <div>
                         <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-1">Position: {scene.timestamp}</span>
                         <h4 className="text-[11px] font-black text-slate-200 uppercase leading-tight line-clamp-2">{scene.prompt}</h4>
                       </div>
                       <div className="flex flex-col items-end gap-2">
                          <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${scene.assignedCore === 'GPU' ? 'bg-amber-500/10 text-amber-500' : 'bg-violet-500/10 text-violet-400'}`}>{scene.assignedCore}</span>
                       </div>
                    </div>
                    
                    <div className="flex flex-wrap gap-1 mb-6">
                       {scene.keywords.map(kw => (
                         <span key={kw} className="text-[7px] px-1.5 py-0.5 bg-slate-800 text-slate-500 rounded font-bold uppercase">{kw}</span>
                       ))}
                    </div>

                    <div className="flex gap-2">
                       <button onClick={() => handleGenerateSingleBroll(scene.id)} disabled={scene.isGenerating} className={`flex-grow py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${scene.isGenerating ? 'bg-violet-500/20 text-violet-500 animate-pulse' : 'bg-violet-500 hover:bg-violet-400 text-white shadow-lg shadow-violet-500/20'}`}>
                          {scene.isGenerating ? 'Producing...' : scene.url ? 'Re-Produce' : 'Produce Clip'}
                       </button>
                       {scene.url && (
                         <button onClick={() => setActivePreviewId(scene.id)} className={`px-4 py-2.5 rounded-xl border transition-all ${activePreviewId === scene.id ? 'bg-white text-slate-950 border-white' : 'bg-transparent text-slate-400 border-slate-700 hover:border-slate-500'}`}>
                           {activePreviewId === scene.id ? '👁️' : '▶'}
                         </button>
                       )}
                    </div>
                 </div>
               ))}
               {state.bRollScenes.length === 0 && !isAnalyzingScenes && (
                 <div className="md:col-span-2 border-2 border-dashed border-slate-800 rounded-3xl p-12 text-center">
                    <p className="text-slate-600 font-black uppercase text-[10px] tracking-widest">Storyboards Empty</p>
                    <p className="text-slate-700 text-[9px] uppercase mt-1">Generate storyboards to start B-Roll production</p>
                 </div>
               )}
               {isAnalyzingScenes && (
                  <div className="md:col-span-2 flex flex-col items-center justify-center p-12 animate-in fade-in zoom-in-95">
                     <div className="w-10 h-10 border-4 border-violet-500/10 border-t-violet-500 rounded-full animate-spin mb-4"></div>
                     <p className="text-violet-400 text-[9px] font-black uppercase tracking-[0.2em]">Dreaming up scenes...</p>
                  </div>
               )}
             </div>
          </div>

          {(state.plotPoints.length > 0 || state.characters.length > 0) && (
            <div className="bg-slate-900/40 rounded-[2.5rem] border border-slate-800 p-8 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-black mb-8 flex items-center gap-3">
                <span className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl">🧠</span>
                Story Intelligence Dashboard
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-[1fr_2fr] gap-12">
                <div className="space-y-6">
                  <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-4">Plot Beats</h3>
                  <div className="relative pl-6 space-y-8 border-l border-slate-800">
                    {state.plotPoints.map((point, idx) => (
                      <div key={idx} className="relative">
                        <div className={`absolute -left-[1.85rem] top-1.5 w-3 h-3 rounded-full border-2 ${point.significance === 'Critical' ? 'bg-red-500 border-red-900' : point.significance === 'Major' ? 'bg-indigo-500 border-indigo-900' : 'bg-slate-700 border-slate-900'}`}></div>
                        <h4 className="text-xs font-black text-slate-200 uppercase mb-1 myanmar-font">{point.beat}</h4>
                        <p className="text-[11px] text-slate-500 myanmar-font leading-relaxed">{point.description}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-6">
                  <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-4">Character Dossiers</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {state.characters.map((char, idx) => (
                      <div key={idx} className="p-5 bg-slate-950/40 border border-slate-800 rounded-2xl group hover:border-indigo-500/50 transition-all duration-300">
                        <div className="flex justify-between items-start mb-3">
                           <div>
                             <h4 className="text-sm font-black text-indigo-400 uppercase myanmar-font">{char.name}</h4>
                             <span className="text-[9px] text-slate-600 font-bold uppercase tracking-wider">{char.role}</span>
                           </div>
                           <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 rounded text-[8px] font-black uppercase">{char.arcStatus}</span>
                        </div>
                        <p className="text-[10px] text-slate-400 myanmar-font mb-4 italic">"{char.motivation}"</p>
                        <div className="space-y-1.5">
                           <div className="flex justify-between text-[8px] font-black text-slate-600 uppercase">
                             <span>Development Arc</span>
                             <span>{char.developmentLevel}%</span>
                           </div>
                           <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                             <div className="h-full bg-indigo-500 transition-all duration-1000" style={{ width: `${char.developmentLevel}%` }}></div>
                           </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="bg-slate-900/40 rounded-[2.5rem] border border-slate-800 p-8 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-black flex items-center gap-3">Cinema Monitor</h2>
              <button onClick={handleGenerateFullTrailer} disabled={isVideoGenerating || !state.script} className="px-6 py-3 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl text-[10px] font-black uppercase tracking-widest disabled:opacity-50 transition-all">Render Preview</button>
            </div>
            <div className="aspect-video bg-black rounded-3xl border border-slate-800 overflow-hidden relative shadow-2xl">
               {isVideoGenerating ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-8 bg-slate-950/80">
                     <div className="w-16 h-16 border-4 border-indigo-500/10 border-t-indigo-500 rounded-full animate-spin mb-6"></div>
                     <p className="text-indigo-400 text-[10px] font-black uppercase tracking-[0.2em]">{PRODUCTION_MESSAGES[currentProdMessage]}</p>
                  </div>
               ) : getCurrentPreviewUrl() ? (
                  <video key={getCurrentPreviewUrl() || ''} src={getCurrentPreviewUrl() || ''} controls autoPlay loop className="w-full h-full object-contain" />
               ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-slate-900/40">
                    <p className="text-slate-600 font-black uppercase tracking-widest mb-2">Cinema Offline</p>
                    <p className="text-[10px] text-slate-700 uppercase">Wait for Render</p>
                  </div>
               )}
            </div>
          </div>
        </section>

        <aside className="space-y-8">
           <div className="bg-slate-900/40 rounded-3xl border border-slate-800 p-6 shadow-xl backdrop-blur-xl">
             <div className="flex justify-between items-center mb-6">
                <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest">System Load</h3>
                <button onClick={() => setState(p => ({...p, gpuBoost: !p.gpuBoost}))} className={`px-2 py-1 rounded text-[8px] font-black uppercase transition-all ${state.gpuBoost ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-500'}`}>
                  <Term name="GPU">GPU Turbo</Term>
                </button>
             </div>
             <div className="space-y-6">
                {['CPU', 'GPU', 'NPU'].map((core) => (
                  <div key={core} className="space-y-2">
                    <div className="flex justify-between items-center px-1">
                      <span className="text-[10px] font-black text-slate-400 uppercase"><Term name={core}>{core} Load</Term></span>
                      <span className="text-[10px] font-mono text-slate-500">{(hwStatus as any)[core.toLowerCase()]}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div className={`h-full transition-all duration-1000 ${core === 'CPU' ? 'bg-blue-500' : core === 'GPU' ? 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]' : 'bg-violet-500'}`} style={{ width: `${(hwStatus as any)[core.toLowerCase()]}%` }}></div>
                    </div>
                  </div>
                ))}
             </div>
             
             <div className="mt-8 pt-8 border-t border-slate-800">
                <h3 className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-4">Hardware Target</h3>
                <div className="grid grid-cols-2 gap-2">
                   {['Auto', 'CPU', 'GPU', 'NPU'].map(core => (
                     <button key={core} onClick={() => setState(p => ({...p, systemCore: core as any}))} className={`px-3 py-2 rounded-lg text-[8px] font-black uppercase border transition-all ${state.systemCore === core ? 'bg-slate-200 text-slate-950 border-white' : 'bg-slate-950/40 border-slate-800 text-slate-500 hover:border-slate-700'}`}>{core}</button>
                   ))}
                </div>
             </div>
           </div>

           <div className="bg-slate-900/40 rounded-3xl border border-slate-800 p-6 shadow-xl backdrop-blur-xl flex flex-col relative">
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-4"><Term name="Narrator">Narrator Profile</Term></h3>
              
              {/* Searchable Dropdown Trigger */}
              <div className="relative" ref={voiceDropdownRef}>
                <button 
                  onClick={() => setIsVoiceDropdownOpen(!isVoiceDropdownOpen)}
                  className="w-full p-4 bg-slate-950/60 border border-slate-800 rounded-2xl flex items-center justify-between group hover:border-amber-500/50 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{VoiceDescriptions[selectedVoice].icon}</span>
                    <div className="text-left">
                      <p className="text-[10px] font-black text-amber-400 uppercase tracking-wider">{selectedVoice}</p>
                      <p className="text-[8px] text-slate-500 uppercase font-bold">{VoiceDescriptions[selectedVoice].category} • {VoiceDescriptions[selectedVoice].gender}</p>
                    </div>
                  </div>
                  <span className={`text-slate-500 transition-transform duration-300 ${isVoiceDropdownOpen ? 'rotate-180' : ''}`}>▼</span>
                </button>

                {/* Dropdown Menu */}
                {isVoiceDropdownOpen && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-slate-900 border border-slate-800 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-[100] overflow-hidden animate-in fade-in slide-in-from-top-2">
                    <div className="p-4 border-b border-slate-800">
                      <input 
                        type="text" 
                        placeholder="Search voices by name or tag..." 
                        value={voiceSearchQuery}
                        onChange={e => setVoiceSearchQuery(e.target.value)}
                        autoFocus
                        className="w-full bg-slate-950/60 border border-slate-700 rounded-xl px-4 py-2 text-[10px] text-slate-300 outline-none focus:border-amber-500/50 transition-all"
                      />
                      
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {['All', 'Male', 'Female'].map(g => (
                          <button 
                            key={g} 
                            onClick={(e) => { e.stopPropagation(); setVoiceFilterGender(g as any); }}
                            className={`px-2 py-1 rounded-md text-[7px] font-black uppercase transition-all ${voiceFilterGender === g ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-500 hover:text-slate-300'}`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="max-h-[400px] overflow-y-auto p-2 custom-scrollbar">
                      {(Object.keys(VoiceDescriptions) as VoiceName[])
                        .filter(v => {
                          const info = VoiceDescriptions[v];
                          const matchesGender = voiceFilterGender === 'All' || info.gender === voiceFilterGender;
                          const matchesCategory = voiceFilterCategory === 'All' || info.category === voiceFilterCategory;
                          const matchesSearch = v.toLowerCase().includes(voiceSearchQuery.toLowerCase()) || 
                                              info.tags.some(t => t.toLowerCase().includes(voiceSearchQuery.toLowerCase()));
                          return matchesGender && matchesCategory && matchesSearch;
                        })
                        .map(v => {
                          const info = VoiceDescriptions[v];
                          const isSelected = selectedVoice === v;
                          const isDemoing = demoLoadingVoice === v;
                          return (
                            <div 
                              key={v} 
                              className={`group p-3 rounded-xl border mb-1 transition-all flex items-center justify-between cursor-pointer ${isSelected ? 'border-amber-500 bg-amber-500/10' : 'border-transparent bg-transparent hover:bg-slate-800/50'}`}
                              onClick={() => { setSelectedVoice(v); setIsVoiceDropdownOpen(false); }}
                            >
                              <div className="flex items-center gap-3 flex-grow">
                                <span className="text-xl">{info.icon}</span>
                                <div className="flex flex-col">
                                   <div className="flex items-center gap-2">
                                     <p className={`text-[10px] font-black uppercase tracking-wider ${isSelected ? 'text-amber-400' : 'text-slate-200'}`}>{v}</p>
                                     <span className="text-[7px] px-1 bg-slate-800 text-slate-500 rounded font-bold uppercase">{info.category}</span>
                                   </div>
                                   <div className="flex flex-wrap gap-1 mt-1">
                                      {info.tags.slice(0, 2).map(tag => (
                                        <span key={tag} className="text-[6px] px-1 bg-slate-800 text-slate-400 rounded-sm font-black uppercase">{tag}</span>
                                      ))}
                                   </div>
                                </div>
                              </div>
                              <button 
                                onClick={(e) => { e.stopPropagation(); handlePlayVoiceDemo(v); }} 
                                disabled={isDemoing} 
                                className={`p-2 rounded-lg transition-all ${isDemoing ? 'bg-amber-500/20 text-amber-500 animate-pulse' : 'bg-slate-800 text-slate-500 hover:bg-amber-500 hover:text-slate-950'}`}
                              >
                                {isDemoing ? <div className="w-3 h-3 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div> : "▶"}
                              </button>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>
           </div>

           <div className="bg-slate-900/40 rounded-3xl border border-slate-800 p-6 shadow-xl backdrop-blur-xl flex flex-col">
              <div className="flex justify-between items-center mb-4">
                 <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest">Mastering Suite</h3>
                 <button onClick={() => setShowMasteringPanel(!showMasteringPanel)} className="text-[9px] font-black text-amber-500 uppercase tracking-widest hover:text-amber-400 transition-colors">
                   {showMasteringPanel ? 'Hide Controls' : 'Show Controls'}
                 </button>
              </div>
              
              {showMasteringPanel && (
                <div className="space-y-4 mb-6 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="p-3 bg-slate-950/40 rounded-xl border border-slate-800 space-y-3">
                        <p className="text-[8px] font-black text-slate-600 uppercase">Multi-Band EQ</p>
                        {[
                            { key: 'eqLowGain', label: 'Low (150Hz)' },
                            { key: 'eqLowMidGain', label: 'L-Mid (600Hz)' },
                            { key: 'eqHighMidGain', label: 'H-Mid (2.5k)' },
                            { key: 'eqHighGain', label: 'High (6k)' }
                        ].map((eq) => (
                            <div key={eq.key} className="space-y-1">
                                <div className="flex justify-between text-[7px] font-bold text-slate-500 uppercase">
                                    <span>{eq.label}</span>
                                    <span className="text-amber-500">{state.masteringConfig[eq.key as keyof AudioMasteringConfig]}dB</span>
                                </div>
                                <input type="range" min="-12" max="12" step="0.5" value={state.masteringConfig[eq.key as keyof AudioMasteringConfig]} onChange={(e) => updateMastering(eq.key as any, parseFloat(e.target.value))} className="w-full accent-amber-500 h-1" />
                            </div>
                        ))}
                    </div>

                    <div className="p-3 bg-slate-950/40 rounded-xl border border-slate-800 space-y-3">
                        <p className="text-[8px] font-black text-slate-600 uppercase">Spatial & Time Effects</p>
                        {[
                            { key: 'reverbMix', label: 'Reverb Mix', min: 0, max: 1, step: 0.01 },
                            { key: 'delayMix', label: 'Delay Mix', min: 0, max: 1, step: 0.01 },
                            { key: 'delayTime', label: 'Delay Time (s)', min: 0.1, max: 1.5, step: 0.05 },
                            { key: 'delayFeedback', label: 'Feedback', min: 0, max: 0.9, step: 0.05 }
                        ].map((fx) => (
                            <div key={fx.key} className="space-y-1">
                                <div className="flex justify-between text-[7px] font-bold text-slate-500 uppercase">
                                    <span>{fx.label}</span>
                                    <span className="text-indigo-400">{state.masteringConfig[fx.key as keyof AudioMasteringConfig]}</span>
                                </div>
                                <input type="range" min={fx.min} max={fx.max} step={fx.step} value={state.masteringConfig[fx.key as keyof AudioMasteringConfig]} onChange={(e) => updateMastering(fx.key as any, parseFloat(e.target.value))} className="w-full accent-indigo-500 h-1" />
                            </div>
                        ))}
                    </div>
                </div>
              )}

              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-4">Soundtrack</h3>
              <div className="space-y-2 max-h-[150px] overflow-y-auto pr-2 custom-scrollbar">
                {BgmLibrary.map(track => (
                  <button key={track.id} onClick={() => setState(p => ({ ...p, selectedBgmUrl: track.url }))} className={`w-full p-2.5 rounded-xl border flex items-center gap-3 transition-all ${state.selectedBgmUrl === track.url ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-800 bg-slate-950/20 hover:border-slate-700'}`}>
                    <span className="text-sm">{track.emoji}</span>
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-300">{track.name}</span>
                  </button>
                ))}
              </div>
              <button onClick={handleGenerateAudio} disabled={state.isGeneratingAudio || !state.script} className="w-full mt-6 py-4 bg-amber-500 text-slate-950 rounded-2xl font-black uppercase tracking-widest transition-all disabled:opacity-50">Render Narration</button>
              {state.audioUrl && (
                <div className="mt-4 p-4 bg-slate-950/60 rounded-2xl border border-slate-800">
                  <audio src={state.audioUrl} controls className="w-full h-8 invert brightness-100" />
                  <a href={state.audioUrl} download={`${state.title}.wav`} className="block mt-2 text-center text-[9px] font-black text-amber-500 uppercase tracking-widest">Export <Term name="WAV">WAV</Term></a>
                </div>
              )}
           </div>
        </aside>
      </main>

      <audio ref={demoAudioRef} className="hidden" />
    </div>
  );
};

export default App;
