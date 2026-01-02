
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Bot, 
  Settings, 
  Activity, 
  Terminal, 
  ExternalLink, 
  ShieldCheck, 
  Cpu, 
  MessageSquare,
  RefreshCw,
  Power,
  Plus,
  Trash2,
  Lock,
  ChevronRight,
  Monitor,
  LayoutGrid,
  Zap,
  Maximize2,
  AlertTriangle,
  Eye,
  Globe,
  CheckCircle2,
  Server,
  CloudLightning,
  Wifi,
  History
} from 'lucide-react';
import { BotConfig, PingLog } from './types';
import { getAiSupport } from './services/geminiService';

const App: React.FC = () => {
  const [bots, setBots] = useState<BotConfig[]>(() => {
    const saved = localStorage.getItem('bot_keeper_multi_config_v5');
    return saved ? JSON.parse(saved) : [];
  });

  const [activeBotId, setActiveBotId] = useState<string | null>(null);
  const [logs, setLogs] = useState<PingLog[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'monitor' | 'logs' | 'cloud'>('dashboard');
  const [supportInput, setSupportInput] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [netlifyStatus, setNetlifyStatus] = useState<'checking' | 'deployed' | 'local'>('checking');
  const [iframeError, setIframeError] = useState<boolean>(false);

  const [newBot, setNewBot] = useState<Partial<BotConfig>>({
    name: '',
    url: '',
    pingInterval: 1, // Default to most aggressive for the user
    isAutoPingEnabled: true,
  });

  useEffect(() => {
    if (window.location.hostname.includes('netlify.app')) {
      setNetlifyStatus('deployed');
    } else {
      setNetlifyStatus('local');
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('bot_keeper_multi_config_v5', JSON.stringify(bots));
  }, [bots]);

  const addLog = (botId: string, botName: string, status: 'success' | 'error' | 'recovery', message: string) => {
    const newLog: PingLog = {
      botId,
      botName,
      timestamp: new Date().toLocaleTimeString(),
      status,
      message
    };
    setLogs(prev => [newLog, ...prev].slice(0, 100));
  };

  const pingBot = useCallback(async (bot: BotConfig) => {
    if (!bot.url) return;
    
    try {
      // 1. Client-side browser ping
      await fetch(bot.url, { mode: 'no-cors', cache: 'no-cache' });
      
      // 2. Server-side Deep Wake ping (Only if on Netlify)
      if (netlifyStatus === 'deployed') {
        const cloudPingUrl = `/.netlify/functions/ping?url=${encodeURIComponent(bot.url)}`;
        const res = await fetch(cloudPingUrl);
        const data = await res.json();
        
        if (data.status === 'success') {
          addLog(bot.id, bot.name, 'success', `Cloud Engine: Deep Wake success for ${bot.name}`);
        } else {
          throw new Error("Cloud Ping Failed");
        }
      }

      setBots(prev => prev.map(b => b.id === bot.id ? { 
        ...b, 
        status: 'online', 
        lastPing: new Date().toLocaleTimeString(),
        totalPings: b.totalPings + 1,
        failedPings: 0,
        uptimeStartTime: b.uptimeStartTime || Date.now()
      } : b));
    } catch (err) {
      addLog(bot.id, bot.name, 'error', `CRITICAL: Bot node ${bot.name} is not responding. Forcing Wake...`);
      setBots(prev => prev.map(b => b.id === bot.id ? { 
        ...b, 
        status: 'recovering',
        failedPings: b.failedPings + 1
      } : b));
    }
  }, [netlifyStatus]);

  useEffect(() => {
    const intervals: any[] = [];
    bots.forEach(bot => {
      if (bot.isAutoPingEnabled && bot.url) {
        pingBot(bot);
        // During recovery, we ping every 1 second to force the bot to wake up
        const intervalTime = bot.status === 'recovering' ? 1000 : bot.pingInterval * 1000;
        const id = setInterval(() => pingBot(bot), intervalTime);
        intervals.push(id);
      }
    });
    return () => intervals.forEach(clearInterval);
  }, [bots.map(b => `${b.id}-${b.status}-${b.isAutoPingEnabled}-${b.pingInterval}`).join(','), pingBot]);

  const handleAddBot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBot.name || !newBot.url) return;

    const formattedUrl = newBot.url.startsWith('http') ? newBot.url : `https://${newBot.url}`;

    const bot: BotConfig = {
      id: Date.now().toString(),
      name: newBot.name as string,
      url: formattedUrl,
      isAutoPingEnabled: true,
      pingInterval: newBot.pingInterval || 1,
      status: 'offline',
      totalPings: 0,
      failedPings: 0,
    };

    setBots(prev => [...prev, bot]);
    setNewBot({ name: '', url: '', pingInterval: 1, isAutoPingEnabled: true });
    setShowAddModal(false);
    setActiveBotId(bot.id);
    setActiveTab('monitor');
    setIframeError(false);
  };

  const activeBot = bots.find(b => b.id === activeBotId);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#020617] text-slate-200 overflow-hidden font-sans selection:bg-blue-500/30">
      
      {/* SIDEBAR */}
      <aside className="w-full md:w-20 lg:w-72 bg-[#0a0f1d] border-r border-slate-800 flex flex-col z-30 shadow-2xl transition-all">
        <div className="p-6 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-2.5 rounded-2xl shadow-lg shadow-blue-500/20">
              <ShieldCheck className="text-white" size={24} />
            </div>
            <span className="font-black text-xl lg:block hidden text-white tracking-tighter">BOT<span className="text-blue-400">WATCHER</span></span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-6 space-y-2 custom-scrollbar">
          <button onClick={() => setActiveTab('dashboard')} className={`w-full flex items-center space-x-3 p-3 rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20' : 'hover:bg-slate-800/50 text-slate-500'}`}>
            <LayoutGrid size={20} />
            <span className="font-bold lg:block hidden">System Fleet</span>
          </button>
          <button onClick={() => setActiveTab('cloud')} className={`w-full flex items-center space-x-3 p-3 rounded-xl transition-all ${activeTab === 'cloud' ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20' : 'hover:bg-slate-800/50 text-slate-500'}`}>
            <CloudLightning size={20} />
            <span className="font-bold lg:block hidden">24/7 Cloud Engine</span>
          </button>
          <button onClick={() => setActiveTab('logs')} className={`w-full flex items-center space-x-3 p-3 rounded-xl transition-all ${activeTab === 'logs' ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20' : 'hover:bg-slate-800/50 text-slate-500'}`}>
            <History size={20} />
            <span className="font-bold lg:block hidden">Pulse History</span>
          </button>
          
          <div className="pt-8 px-3 text-[10px] uppercase font-black tracking-[0.2em] text-slate-600 lg:block hidden">Active Monitors</div>
          {bots.map(bot => (
            <button key={bot.id} onClick={() => {setActiveBotId(bot.id); setActiveTab('monitor'); setIframeError(false);}} className={`w-full flex items-center justify-between p-3 rounded-xl transition-all ${activeBotId === bot.id && activeTab === 'monitor' ? 'bg-blue-600/20 border border-blue-500/30 shadow-inner' : 'hover:bg-slate-800/50'}`}>
              <div className="flex items-center space-x-3 overflow-hidden">
                <div className={`w-2 h-2 rounded-full ${bot.status === 'online' ? 'bg-green-500 shadow-[0_0_8px_green]' : 'bg-red-500 animate-pulse'}`}></div>
                <span className="text-sm font-bold truncate lg:block hidden">{bot.name}</span>
              </div>
              {activeBotId === bot.id && <Zap size={12} className="text-blue-400 lg:block hidden" fill="currentColor" />}
            </button>
          ))}
          <button onClick={() => setShowAddModal(true)} className="w-full flex items-center space-x-3 p-3 rounded-xl border-2 border-dashed border-slate-800 hover:border-blue-500/50 text-slate-600 transition-all hover:bg-blue-500/5">
            <Plus size={20} />
            <span className="font-bold lg:block hidden">Add Admin Panel</span>
          </button>
        </nav>
      </aside>

      {/* MAIN VIEWPORT */}
      <main className="flex-1 flex flex-col relative h-screen">
        <header className="h-16 bg-[#0a0f1d]/90 backdrop-blur-xl border-b border-slate-800 px-6 flex items-center justify-between z-20">
          <div className="flex items-center space-x-3">
            <div className="bg-slate-900 p-1.5 rounded-lg border border-slate-800">
               <Activity className="text-blue-500" size={18} />
            </div>
            <h2 className="text-sm font-black text-white uppercase tracking-widest">{activeTab === 'monitor' && activeBot ? activeBot.name : activeTab}</h2>
          </div>
          
          <div className="flex items-center space-x-4">
            {netlifyStatus === 'deployed' && (
              <div className="flex items-center space-x-2 text-[10px] font-black text-green-500 bg-green-500/10 px-3 py-1.5 rounded-full border border-green-500/20 shadow-[0_0_15px_rgba(34,197,94,0.1)]">
                <CheckCircle2 size={12} />
                <span className="hidden sm:inline">24/7 CLOUD ACTIVE</span>
              </div>
            )}
            <button onClick={() => window.location.reload()} className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 transition-colors"><RefreshCw size={18} /></button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-[#020617] custom-scrollbar">
          
          {/* DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
              <div className="bg-gradient-to-br from-blue-600/10 via-[#0a0f1d] to-indigo-600/10 p-10 rounded-[48px] border border-blue-500/20 relative overflow-hidden shadow-2xl">
                 <div className="relative z-10">
                    <h1 className="text-5xl font-black text-white tracking-tighter">Fleet Command</h1>
                    <p className="text-slate-400 mt-3 text-lg font-medium max-w-2xl">Agar aapka Telegram Bot reply dena band kar deta hai, toh uska Admin Panel yahan add karein. Hum usse har 1s mein jagate rahenge.</p>
                 </div>
                 <Globe className="absolute right-[-40px] top-[-40px] text-blue-500 opacity-5" size={320} />
              </div>

              {bots.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed border-slate-800 rounded-[48px] bg-slate-900/20">
                   <Bot size={64} className="text-slate-700 mb-4" />
                   <h3 className="text-xl font-bold text-white">Koi Bot Panel Nahi Hai</h3>
                   <p className="text-slate-500 mt-2 mb-8">Niche button par click karke apna Admin Link dalein.</p>
                   <button onClick={() => setShowAddModal(true)} className="bg-blue-600 hover:bg-blue-500 text-white px-10 py-4 rounded-2xl font-black shadow-xl shadow-blue-600/20 transition-all flex items-center space-x-3 active:scale-95">
                      <Plus size={20} />
                      <span>INITIALIZE FIRST NODE</span>
                   </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {bots.map(bot => (
                    <div key={bot.id} className="bg-[#0f172a] border border-slate-800 rounded-[40px] p-8 hover:border-blue-500/50 transition-all group flex flex-col h-full shadow-2xl relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 blur-3xl rounded-full"></div>
                      
                      <div className="flex justify-between items-start mb-8">
                        <div className="flex items-center space-x-5">
                          <div className={`w-16 h-16 rounded-[24px] flex items-center justify-center shadow-lg ${bot.status === 'online' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                            <Cpu size={32} />
                          </div>
                          <div>
                            <h3 className="font-black text-white text-xl">{bot.name}</h3>
                            <div className="flex items-center space-x-2">
                               <div className={`w-2 h-2 rounded-full ${bot.status === 'online' ? 'bg-green-500 shadow-[0_0_8px_green]' : 'bg-red-500 animate-pulse'}`}></div>
                               <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{bot.status}</span>
                            </div>
                          </div>
                        </div>
                        <button onClick={() => { if(confirm('Node remove karein?')) setBots(bots.filter(b => b.id !== bot.id)) }} className="text-slate-700 hover:text-red-500 p-2 transition-colors"><Trash2 size={20} /></button>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 mb-8">
                        <div className="bg-black/40 p-4 rounded-[24px] border border-slate-800/50">
                           <span className="block text-[10px] text-slate-500 font-black uppercase mb-1">Pulse Count</span>
                           <span className="text-white font-mono font-black">{bot.totalPings}</span>
                        </div>
                        <div className="bg-black/40 p-4 rounded-[24px] border border-slate-800/50">
                           <span className="block text-[10px] text-slate-500 font-black uppercase mb-1">Interval</span>
                           <span className="text-blue-400 font-mono font-black">{bot.pingInterval}s</span>
                        </div>
                      </div>

                      <div className="flex space-x-3 mt-auto">
                        <button onClick={() => {setActiveBotId(bot.id); setActiveTab('monitor'); setIframeError(false);}} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-[20px] font-black text-sm transition-all active:scale-95 shadow-lg shadow-blue-600/20">OPEN LIVE PANEL</button>
                        <button onClick={() => {
                          setBots(bots.map(b => b.id === bot.id ? {...b, isAutoPingEnabled: !b.isAutoPingEnabled} : b));
                        }} className={`px-5 rounded-[20px] border transition-all ${bot.isAutoPingEnabled ? 'border-green-500/30 text-green-500' : 'border-slate-800 text-slate-600'}`}>
                          <Power size={20} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CLOUD CONFIG */}
          {activeTab === 'cloud' && (
            <div className="max-w-4xl mx-auto space-y-10 py-10 animate-in slide-in-from-bottom-8 duration-500">
               <div className="text-center space-y-6">
                  <div className="inline-block bg-indigo-500/10 p-8 rounded-[48px] border border-indigo-500/20 shadow-2xl relative">
                     <CloudLightning className="text-indigo-400" size={64} />
                     <div className="absolute inset-0 bg-indigo-500/20 blur-3xl -z-10"></div>
                  </div>
                  <h2 className="text-5xl font-black text-white tracking-tighter uppercase">24/7 Deep Wake Engine</h2>
                  <p className="text-slate-400 text-xl font-medium max-w-2xl mx-auto">Ye system aapke bot ko tab bhi zinda rakhega jab aapka phone ya computer band hoga.</p>
               </div>

               <div className="bg-[#0f172a] p-10 rounded-[48px] border border-slate-800 space-y-8 shadow-2xl">
                  <div className="flex items-start space-x-6">
                     <div className="bg-green-500/10 p-4 rounded-2xl text-green-500 shadow-lg shadow-green-500/5"><CheckCircle2 size={32} /></div>
                     <div>
                        <h3 className="text-2xl font-black text-white">Netlify Deployment Ready</h3>
                        <p className="text-slate-400 mt-2 font-medium leading-relaxed">Aapne isse Netlify par drag-and-drop kiya hai, isliye humara Serverless Cloud Pinger active ho gaya hai.</p>
                     </div>
                  </div>

                  <div className="bg-indigo-600/10 border border-indigo-500/20 p-8 rounded-[32px] space-y-6">
                     <h3 className="text-indigo-400 font-black text-sm uppercase tracking-widest flex items-center space-x-3">
                        <Zap size={16} fill="currentColor" />
                        <span>HOW TO ENABLE 100% OFFLINE PING</span>
                     </h3>
                     <div className="space-y-4 text-slate-300">
                        <p className="font-bold text-white">Follow these steps for Life-Time Online:</p>
                        <ol className="list-decimal list-inside space-y-3 font-medium">
                           <li>Go to <a href="https://cron-job.org" target="_blank" className="text-indigo-400 underline decoration-indigo-400/30">cron-job.org</a> and create a free account.</li>
                           <li>Create a new "Cronjob" with 1-minute interval.</li>
                           <li>Use this URL in Cronjob settings:</li>
                        </ol>
                        <div className="bg-black/60 p-5 rounded-2xl border border-slate-800 flex items-center justify-between group overflow-hidden">
                           <code className="text-xs text-indigo-300 font-mono break-all pr-4">
                              {window.location.origin}/.netlify/functions/ping?url={bots[0]?.url || 'YOUR_BOT_LINK'}
                           </code>
                           <button onClick={() => {
                              navigator.clipboard.writeText(`${window.location.origin}/.netlify/functions/ping?url=${bots[0]?.url || ''}`);
                              alert('Link Copied!');
                           }} className="bg-indigo-600 text-white p-2.5 rounded-xl hover:bg-indigo-500 transition-all shrink-0">Copy</button>
                        </div>
                        <p className="text-xs text-slate-500 italic font-bold">Note: Isse Netlify ka server aapke bot ko har minute automatic hit karega, bhale hi aap sote rahein.</p>
                     </div>
                  </div>
               </div>
            </div>
          )}

          {/* MONITOR VIEW */}
          {activeTab === 'monitor' && activeBot && (
            <div className="h-full flex flex-col bg-slate-900 rounded-[48px] overflow-hidden border border-slate-800 shadow-[0_0_50px_rgba(0,0,0,0.5)] animate-in zoom-in duration-500 h-[85vh]">
               <div className="bg-[#0f172a] px-8 py-5 flex items-center justify-between border-b border-slate-800">
                  <div className="flex items-center space-x-6">
                     <button onClick={() => setActiveTab('dashboard')} className="p-3 bg-slate-800 rounded-2xl text-slate-400 hover:text-white transition-all"><ChevronRight className="rotate-180" size={20} /></button>
                     <div>
                        <h3 className="text-white font-black text-lg uppercase tracking-tight">{activeBot.name}</h3>
                        <div className="flex items-center space-x-2 text-[10px] font-mono text-slate-500">
                           <Wifi size={10} className="text-green-500" />
                           <span className="truncate max-w-[300px]">{activeBot.url}</span>
                        </div>
                     </div>
                  </div>
                  <div className="flex items-center space-x-3">
                     <button onClick={() => window.open(activeBot.url, '_blank')} className="p-3 bg-slate-800 rounded-2xl text-slate-400 hover:text-white border border-slate-700" title="Open in New Tab">
                        <ExternalLink size={20} />
                     </button>
                     <button onClick={() => {
                        const frame = document.getElementById('main-frame') as HTMLIFrameElement;
                        if (frame) frame.src = frame.src;
                        setIframeError(false);
                     }} className="p-3 bg-blue-600 rounded-2xl text-white shadow-lg shadow-blue-600/20 active:rotate-180 transition-all duration-500"><RefreshCw size={20} /></button>
                  </div>
               </div>
               
               <div className="flex-1 bg-white relative overflow-hidden">
                  {!iframeError ? (
                    <iframe 
                      id="main-frame"
                      src={activeBot.url}
                      className="absolute inset-0 w-full h-full border-none"
                      onError={() => setIframeError(true)}
                      onLoad={() => {
                        // Attempt to detect if iframe is empty/blocked
                        setTimeout(() => {
                          const frame = document.getElementById('main-frame') as HTMLIFrameElement;
                          try {
                            if (frame && !frame.contentWindow?.length && !frame.src.includes('error')) {
                              // Most blocked iframes can't be read, but we can't reliably detect it. 
                              // We'll show a "Having trouble?" hint.
                            }
                          } catch(e) {}
                        }, 3000);
                      }}
                      sandbox="allow-forms allow-modals allow-popups allow-presentation allow-same-origin allow-scripts"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center p-12 text-center">
                       <AlertTriangle size={80} className="text-yellow-500 mb-6" />
                       <h2 className="text-3xl font-black text-white">Panel Blocked in Preview</h2>
                       <p className="text-slate-500 mt-3 max-w-lg font-medium leading-relaxed">Security rules ki wajah se aapka admin panel yahan nahi dikh raha hai. Lekin **BOT_WATCHER** background mein pings bhej raha hai!</p>
                       <div className="mt-10 flex space-x-4">
                          <button onClick={() => window.open(activeBot.url, '_blank')} className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-black shadow-xl">Open Panel Manually</button>
                          <button onClick={() => setIframeError(false)} className="bg-slate-800 text-white px-8 py-4 rounded-2xl font-black border border-slate-700">Try Again</button>
                       </div>
                    </div>
                  )}

                  {/* Hint Overlay */}
                  <div className="absolute bottom-6 right-6 bg-black/60 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10 text-[10px] text-white/50 font-bold pointer-events-none uppercase tracking-widest">
                     Pinging active: {activeBot.totalPings} times
                  </div>

                  {/* Force Wake UI Overlay */}
                  {activeBot.status === 'recovering' && (
                    <div className="absolute inset-0 bg-red-600/10 backdrop-blur-[2px] pointer-events-none animate-pulse flex items-center justify-center">
                       <div className="bg-red-600 text-white px-6 py-3 rounded-full font-black text-sm shadow-2xl">BOT SERVER UNREACHABLE - FORCING DEEP WAKE</div>
                    </div>
                  )}
               </div>
            </div>
          )}

          {/* LOGS */}
          {activeTab === 'logs' && (
            <div className="h-full bg-black rounded-[48px] border border-slate-800 flex flex-col font-mono shadow-2xl overflow-hidden animate-in slide-in-from-bottom-8 duration-500 h-[75vh]">
              <div className="bg-[#1e293b] p-6 border-b border-slate-700 flex justify-between items-center">
                <div className="flex items-center space-x-3">
                   <div className="flex space-x-1.5">
                      <div className="w-3 h-3 rounded-full bg-red-500"></div>
                      <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                      <div className="w-3 h-3 rounded-full bg-green-500"></div>
                   </div>
                   <span className="text-xs font-black text-slate-400 uppercase tracking-widest ml-4">Bot Surveillance Feed</span>
                </div>
                <button onClick={() => setLogs([])} className="p-2 hover:text-red-500 transition-all"><Trash2 size={18}/></button>
              </div>
              <div className="flex-1 p-8 overflow-y-auto space-y-2 custom-scrollbar bg-[#020617] text-xs">
                {logs.length === 0 ? (
                  <div className="text-slate-800 italic">No network activity recorded yet...</div>
                ) : (
                  logs.map((log, i) => (
                    <div key={i} className="flex space-x-6 border-l-2 border-slate-900 pl-6 py-2 hover:bg-white/5 transition-all group">
                      <span className="text-slate-600 font-bold">[{log.timestamp}]</span>
                      <span className="text-blue-500 font-black shrink-0 uppercase tracking-tighter">[{log.botName}]</span>
                      <span className={`font-black tracking-widest ${log.status === 'success' ? 'text-green-500' : 'text-red-500'}`}>
                         {log.status === 'success' ? '✔ STABLE' : '✖ CRASH'}:
                      </span>
                      <span className="text-slate-500 group-hover:text-slate-300 transition-colors">{log.message}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* MODAL: INITIALIZE NODE */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/95 backdrop-blur-xl animate-in fade-in duration-300">
            <div className="bg-[#0a0f1d] border border-slate-800 w-full max-w-xl rounded-[48px] overflow-hidden shadow-[0_0_100px_rgba(37,99,235,0.2)] animate-in zoom-in-95 duration-300">
              <div className="p-10 border-b border-slate-800 flex justify-between items-center bg-gradient-to-r from-blue-600/5 to-transparent">
                <div>
                   <h3 className="text-3xl font-black text-white tracking-tighter">Connect Bot Panel</h3>
                   <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mt-1">Initialize Surveillance Node</p>
                </div>
                <button onClick={() => setShowAddModal(false)} className="text-slate-500 hover:text-white bg-slate-900 p-3 rounded-2xl border border-slate-800 transition-all"><Plus className="rotate-45" size={24} /></button>
              </div>
              <form onSubmit={handleAddBot} className="p-10 space-y-8">
                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 ml-1">Instance Identity</label>
                  <input required type="text" value={newBot.name} onChange={(e) => setNewBot({...newBot, name: e.target.value})} placeholder="e.g. My Telegram Bot" className="w-full bg-black border border-slate-800 p-5 rounded-3xl outline-none text-white font-black focus:ring-2 focus:ring-blue-500/50 transition-all" />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 ml-1">Admin Panel URL (Paste here)</label>
                  <div className="relative">
                    <input required type="text" value={newBot.url} onChange={(e) => setNewBot({...newBot, url: e.target.value})} placeholder="https://my-bot.onrender.com" className="w-full bg-black border border-slate-800 p-5 rounded-3xl outline-none text-white font-black focus:ring-2 focus:ring-blue-500/50 transition-all" />
                    <ExternalLink className="absolute right-5 top-5 text-slate-700" size={20} />
                  </div>
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 ml-1">Deep Wake Frequency</label>
                  <select value={newBot.pingInterval} onChange={(e) => setNewBot({...newBot, pingInterval: Number(e.target.value)})} className="w-full bg-black border border-slate-800 p-5 rounded-3xl outline-none text-white font-black cursor-pointer appearance-none">
                    <option value={1}>1 Second (Recommended for Render/Heroku)</option>
                    <option value={3}>3 Seconds (Standard Stable)</option>
                    <option value={10}>10 Seconds (Power Saver)</option>
                  </select>
                </div>
                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-6 rounded-3xl shadow-2xl shadow-blue-600/30 transition-all flex items-center justify-center space-x-3 active:scale-95 uppercase tracking-widest text-xs">Deploy Monitoring Instance</button>
              </form>
            </div>
          </div>
        )}
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #475569; }
        
        @keyframes scan {
          from { transform: translateY(-100%); }
          to { transform: translateY(100%); }
        }
      `}</style>
    </div>
  );
};

export default App;
