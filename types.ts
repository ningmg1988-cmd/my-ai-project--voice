
export interface BRollScene {
  prompt: string;
  keywords: string[];
  url: string | null;
  isGenerating: boolean;
  id: string;
  assignedCore: 'CPU' | 'GPU' | 'NPU';
  timestamp?: string; // Simulated script position
}

export interface PlotPoint {
  beat: string;
  description: string;
  significance: 'Minor' | 'Major' | 'Critical';
}

export interface CharacterArc {
  name: string;
  role: string;
  motivation: string;
  arcStatus: string;
  developmentLevel: number; // 0-100
}

export interface VoiceSettings {
  pitch: number;
  intensity: 'Natural' | 'Dramatic' | 'Whisper' | 'Shouting';
  pacing: 'Normal' | 'Fast' | 'Slow';
  articulation: 'Clear' | 'Colloquial';
}

export interface GeneratedBgm {
  id: string;
  name: string;
  url: string;
  emoji: string;
  prompt: string;
  isAIGenerated: boolean;
}

export interface AudioMasteringConfig {
  compressorThreshold: number;
  compressorRatio: number;
  eqHighGain: number;
  eqHighMidGain: number; // New
  eqLowMidGain: number;  // New
  eqLowGain: number;
  limiterThreshold: number;
  noiseGateThreshold: number;
  noiseGateRelease: number;
  saturationAmount: number;
  stereoWidth: number;
  transientAttack: number;
  transientSustain: number;
  reverbMix: number;      // New
  delayMix: number;       // New
  delayTime: number;      // New
  delayFeedback: number;  // New
}

export enum TransitionStyle {
  Cinematic = 'Cinematic',
  Dissolve = 'Dissolve',
  Morph = 'Morph',
  Cut = 'Cut'
}

export enum StoryTone {
  Dramatic = 'Dramatic',
  Suspense = 'Suspense',
  Comedy = 'Comedy',
  Action = 'Action'
}

export interface RecapState {
  transcript: string;
  title: string;
  script: string;
  hooks: string[];
  plotPoints: PlotPoint[];
  characters: CharacterArc[];
  bRollScenes: BRollScene[];
  generatedBgmList: GeneratedBgm[];
  isGeneratingScript: boolean;
  isGeneratingAudio: boolean;
  isGeneratingMusic: boolean;
  isAnalyzingStory: boolean;
  isFullProducing: boolean;
  audioUrl: string | null;
  error: string | null;
  narrationSpeed: number;
  voiceSettings: VoiceSettings;
  enableMastering: boolean;
  masteringConfig: AudioMasteringConfig;
  selectedTone: StoryTone;
  backgroundImageUrl: string | null;
  introImage: { data: string; mimeType: string } | null;
  outroImage: { data: string; mimeType: string } | null;
  transitionStyle: TransitionStyle;
  selectedBgmUrl: null | string;
  bgmVolume: number;
  systemCore: 'Auto' | 'CPU' | 'GPU' | 'NPU';
  gpuBoost: boolean;
}

export const ToneDescriptions: Record<StoryTone, { label: string; description: string; emoji: string; suggestedBg: string; cinematicStyle: string }> = {
  [StoryTone.Dramatic]: {
    label: "Dramatic",
    description: "လေးနက်ဆွဲဆောင်မှုရှိသော ဒရမ်မာပုံစံ",
    emoji: "🎭",
    suggestedBg: 'drama',
    cinematicStyle: "High contrast chiaroscuro lighting, slow dolly-in shots, shallow depth of field, warm amber hues."
  },
  [StoryTone.Suspense]: {
    label: "Suspense",
    description: "သည်းထိတ်ရင်ဖို လျှို့ဝှက်ဆန်းကြယ်ပုံစံ",
    emoji: "🔍",
    suggestedBg: 'horror',
    cinematicStyle: "Low-key blue lighting, dutch angles, long shadows, handheld camera tension, fog and silhouettes."
  },
  [StoryTone.Comedy]: {
    label: "Comedy",
    description: "ပေါ့ပေါ့ပါးပါးနှင့် ဟာသနှောသောပုံစံ",
    emoji: "🤣",
    suggestedBg: 'drama',
    cinematicStyle: "High-key bright lighting, vibrant saturation, wide-angle lenses, static balanced framing, cheerful palette."
  },
  [StoryTone.Action]: {
    label: "Action",
    description: "မြန်ဆန်တက်ကြွလှုပ်ရှားမှုပုံစံ",
    emoji: "💥",
    suggestedBg: 'action',
    cinematicStyle: "Fast motion blur, aggressive rack focus, blue and orange color grading, low angle power shots, debris and particle effects."
  }
};

export enum VoiceName {
  Achernar = 'Achernar',
  Achird = 'Achird',
  Algenib = 'Algenib',
  Algieba = 'Algieba',
  Alnilam = 'Alnilam',
  Aoede = 'Aoede',
  Autonoe = 'Autonoe',
  Callirrhoe = 'Callirrhoe',
  Charon = 'Charon',
  Despina = 'Despina',
  Enceladus = 'Enceladus',
  Erinome = 'Erinome',
  Fenrir = 'Fenrir',
  Gacrux = 'Gacrux',
  Iapetus = 'Iapetus',
  Kore = 'Kore',
  Laomedeia = 'Laomedeia',
  Leda = 'Leda',
  Orus = 'Orus',
  Pulcherrima = 'Pulcherrima',
  Puck = 'Puck',
  Rasalgethi = 'Rasalgethi',
  Sadachbia = 'Sadachbia',
  Sadaltager = 'Sadaltager',
  Schedar = 'Schedar',
  Sulafat = 'Sulafat',
  Umbriel = 'Umbriel',
  Vindemiatrix = 'Vindemiatrix',
  Zephyr = 'Zephyr',
  Zubenelgenubi = 'Zubenelgenubi'
}

export const VoiceDescriptions: Record<VoiceName, { gender: 'Male' | 'Female'; category: 'News' | 'Cinematic' | 'Commercial' | 'Documentary' | 'Storyteller'; icon: string; tags: string[] }> = {
  [VoiceName.Achernar]: { gender: 'Female', category: 'News', icon: '🎙️', tags: ['Clear', 'Authoritative', 'Professional'] },
  [VoiceName.Achird]: { gender: 'Male', category: 'News', icon: '📡', tags: ['Deep', 'Professional', 'Steady'] },
  [VoiceName.Algenib]: { gender: 'Male', category: 'Commercial', icon: '🏷️', tags: ['Friendly', 'Upbeat', 'Energetic'] },
  [VoiceName.Algieba]: { gender: 'Male', category: 'Cinematic', icon: '🎬', tags: ['Epic', 'Narrative', 'Dramatic'] },
  [VoiceName.Alnilam]: { gender: 'Male', category: 'Documentary', icon: '📰', tags: ['Calm', 'Informative', 'Educational'] },
  [VoiceName.Aoede]: { gender: 'Female', category: 'Storyteller', icon: '🎼', tags: ['Poetic', 'Soft', 'Gentle'] },
  [VoiceName.Autonoe]: { gender: 'Female', category: 'Commercial', icon: '🛒', tags: ['Bright', 'Persuasive', 'Active'] },
  [VoiceName.Callirrhoe]: { gender: 'Female', category: 'News', icon: '📺', tags: ['Steady', 'Newsroom', 'Formal'] },
  [VoiceName.Charon]: { gender: 'Male', category: 'Cinematic', icon: '💀', tags: ['Dark', 'Mysterious', 'Deep'] },
  [VoiceName.Despina]: { gender: 'Female', category: 'Commercial', icon: '💎', tags: ['Elegant', 'Luxury', 'Smooth'] },
  [VoiceName.Enceladus]: { gender: 'Male', category: 'Documentary', icon: '⚖️', tags: ['Formal', 'Serious', 'Objective'] },
  [VoiceName.Erinome]: { gender: 'Female', category: 'Storyteller', icon: '🧚', tags: ['Whimsical', 'Light', 'Magical'] },
  [VoiceName.Fenrir]: { gender: 'Male', category: 'Cinematic', icon: '🏛️', tags: ['Gravelly', 'Powerful', 'Ancient'] },
  [VoiceName.Gacrux]: { gender: 'Female', category: 'News', icon: '📇', tags: ['Business', 'Efficient', 'Direct'] },
  [VoiceName.Iapetus]: { gender: 'Male', category: 'Documentary', icon: '📻', tags: ['Classic', 'Radio', 'Vintage'] },
  [VoiceName.Kore]: { gender: 'Female', category: 'News', icon: '👩‍💼', tags: ['Modern', 'Relatable', 'Daily'] },
  [VoiceName.Laomedeia]: { gender: 'Female', category: 'Cinematic', icon: '🌊', tags: ['Breathy', 'Atmospheric', 'Haunting'] },
  [VoiceName.Leda]: { gender: 'Female', category: 'Commercial', icon: '🦢', tags: ['Graceful', 'Smooth', 'Calming'] },
  [VoiceName.Orus]: { gender: 'Male', category: 'News', icon: '👔', tags: ['Trustworthy', 'Direct', 'Solid'] },
  [VoiceName.Pulcherrima]: { gender: 'Female', category: 'Storyteller', icon: '🌺', tags: ['Vivid', 'Expressive', 'Warm'] },
  [VoiceName.Puck]: { gender: 'Male', category: 'Commercial', icon: '🎙️', tags: ['Playful', 'High-energy', 'Youthful'] },
  [VoiceName.Rasalgethi]: { gender: 'Male', category: 'Cinematic', icon: '🌋', tags: ['Intense', 'Rugged', 'Action'] },
  [VoiceName.Sadachbia]: { gender: 'Male', category: 'Documentary', icon: '♟️', tags: ['Calculated', 'Steady', 'Analytical'] },
  [VoiceName.Sadaltager]: { gender: 'Male', category: 'Commercial', icon: '🏢', tags: ['Urban', 'Corporate', 'Modern'] },
  [VoiceName.Schedar]: { gender: 'Male', category: 'Cinematic', icon: '🌌', tags: ['Awe-inspiring', 'Deep', 'Cosmic'] },
  [VoiceName.Sulafat]: { gender: 'Female', category: 'Documentary', icon: '⚖️', tags: ['Balanced', 'Nuanced', 'Thoughtful'] },
  [VoiceName.Umbriel]: { gender: 'Male', category: 'Storyteller', icon: '🕯️', tags: ['Quiet', 'Introspective', 'Moody'] },
  [VoiceName.Vindemiatrix]: { gender: 'Female', category: 'Commercial', icon: '🍇', tags: ['Fruity', 'Rich', 'Inviting'] },
  [VoiceName.Zephyr]: { gender: 'Female', category: 'Storyteller', icon: '🍃', tags: ['Airy', 'Dreamy', 'Ethereal'] },
  [VoiceName.Zubenelgenubi]: { gender: 'Male', category: 'News', icon: '⚖️', tags: ['Commanding', 'Clear', 'Strong'] },
};

export const GlossaryTerms = [
  { term: "CPU", category: "Hardware", definition: "Central Processing Unit. ကွန်ပျူတာ၏ အဓိက တွက်ချက်မှု ဗဟိုဌာနဖြစ်ပြီး အထွေထွေ လုပ်ငန်းဆောင်တာများကို လုပ်ဆောင်ပါသည်။", icon: "📟" },
  { term: "NPU", category: "Hardware", definition: "Neural Processing Unit. AI လုပ်ငန်းစဉ်များကို အထူးမြန်ဆန်စေရန် ပြုလုပ်ထားသော Hardware ဖြစ်ပါသည်။", icon: "🧠" },
  { term: "GPU", category: "Hardware", definition: "Graphics Processing Unit. ဗီဒီယိုနှင့် ပုံရိပ်များကို တွက်ချက်ဖန်တီးရာတွင် အဓိကအသုံးပြုပါသည်။", icon: "🎮" },
  { term: "B-Roll", category: "Cinematic", definition: "ဇာတ်လမ်းပြောပြနေစဉ် နောက်ခံတွင်ပြသသော ရုပ်ပုံလွှာများဖြစ်ပါသည်။", icon: "📽️" },
  { term: "Compressor", category: "Audio", definition: "အသံ၏ အကျယ်ဆုံးနှင့် အတိုးဆုံးအပိုင်းများကို ညီညာအောင် ညှိပေးသော စနစ်ဖြစ်ပါသည်။", icon: "🔈" },
  { term: "Transients", category: "Audio", definition: "အသံ၏ အစပိုင်းတွင် ပါဝင်သော ပြင်းထန်သော အရှိန် (ဥပမာ - ဗျည်းသံများ၏ စတင်မှု) ကို ဆိုလိုပါသည်။", icon: "⚡" },
  { term: "Chiaroscuro", category: "Lighting", definition: "အလင်းနှင့် အမှောင်ကို အားကောင်းစွာ ခြားနားစေခြင်းဖြင့် ဒရမ်မာဆန်သော ခခံစားမှုကို ဖန်တီးသော အလင်းပေးစနစ်ဖြစ်ပါသည်။", icon: "💡" },
  { term: "Saturation", category: "Color/Audio", definition: "အရောင် (သို့) အသံ၏ စိုပြေနွေးထွေးမှုကို တိုးမြှင့်ပေးသော လုပ်ဆောင်ချက်ဖြစ်ပါသည်။", icon: "🍷" },
  { term: "WAV", category: "Audio", definition: "Waveform Audio File Format. အသံအရည်အသွေး မကျဆင်းစေဘဲ သိမ်းဆည်းနိုင်သော အသံဖိုင် အမျိုးအစား ဖြစ်ပါသည်။", icon: "🎵" },
  { term: "Narrator", category: "Production", definition: "ဇာတ်လမ်းကို အသံဖြင့် ပြန်လည်ပြောပြပေးသော အသံရှင် (သို့မဟုတ်) AI အသံစနစ် ဖြစ်ပါသည်။", icon: "🎙️" },
  { term: "TTS", category: "AI", definition: "Text-to-Speech. စာသားများကို လူသားအသံကဲ့သို့ အသံအဖြစ် ပြောင်းလဲပေးသော နည်းပညာဖြစ်ပါသည်။", icon: "🗣️" }
];

export const BackgroundLibrary = [
  { id: 'noir', name: 'Dark Mystery', url: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&q=80&w=1200' },
  { id: 'action', name: 'Fire & Steel', url: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&q=80&w=1200' },
  { id: 'scifi', name: 'Cyber City', url: 'https://images.unsplash.com/photo-1605806616949-1e87b487fc2f?auto=format&fit=crop&q=80&w=1200' },
  { id: 'drama', name: 'Golden Hour', url: 'https://images.unsplash.com/photo-1492446845049-9c50cc313f00?auto=format&fit=crop&q=80&w=1200' },
  { id: 'horror', name: 'Foggy Woods', url: 'https://images.unsplash.com/photo-1505833115364-e28c42cbb528?auto=format&fit=crop&q=80&w=1200' },
  { id: 'thriller', name: 'Urban Shadows', url: 'https://images.unsplash.com/photo-1514539079130-25950c84af65?auto=format&fit=crop&q=80&w=1200' },
];

export const BgmLibrary = [
  { id: 'epic', name: 'Epic Journey', url: 'https://cdn.pixabay.com/audio/2022/03/10/audio_c36f065360.mp3', emoji: '⚔️' },
  { id: 'mystery', name: 'Deep Mystery', url: 'https://cdn.pixabay.com/audio/2022/10/14/audio_9939f992f7.mp3', emoji: '🕵️' },
  { id: 'thrill', name: 'Fast Thriller', url: 'https://cdn.pixabay.com/audio/2021/11/25/audio_10672e6b20.mp3', emoji: '🏃' },
  { id: 'emotion', name: 'Emotional Piano', url: 'https://cdn.pixabay.com/audio/2022/08/04/audio_2dbc14a60e.mp3', emoji: '🎹' },
  { id: 'cyber', name: 'Cyberpunk Pulse', url: 'https://cdn.pixabay.com/audio/2023/05/20/audio_f523f669e4.mp3', emoji: '🌃' },
  { id: 'horror-bgm', name: 'Ambient Horror', url: 'https://cdn.pixabay.com/audio/2022/03/15/audio_9247d5267b.mp3', emoji: '👻' },
  { id: 'pop-bgm', name: 'Upbeat Recap', url: 'https://cdn.pixabay.com/audio/2022/01/18/audio_d0a13af6d8.mp3', emoji: '✨' },
];
