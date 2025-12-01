const fs = require("fs");
const path = require("path");

// --- 1. Project Configuration ---
const projectName = ".";

const files = {
  "package.json": `{
  "name": "nutriscan",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@google/generative-ai": "^0.1.3",
    "lucide-react": "^0.454.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.4.19",
    "postcss": "^8.4.38",
    "tailwindcss": "^3.4.4",
    "typescript": "^5.5.3",
    "vite": "^5.4.1"
  }
}`,

  "vite.config.ts": `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
})`,

  "index.html": `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>NutriScan AI</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
      @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      .animate-spin { animation: spin 1s linear infinite; }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`,

  ".gitignore": `# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
node_modules/
dist/
.DS_Store
.env
`,

  "src/main.tsx": `import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)`,

  // This is the FULL App code we generated
  "src/App.tsx": `import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Camera, Upload, Loader2, ChefHat, AlertCircle, CheckCircle2, 
  PieChart, Flame, Droplet, Wheat, Plus, ArrowRight, ArrowLeft, 
  Target, Activity, Scale, ruler, X, Save, Edit3, Calendar, 
  ChevronLeft, ChevronRight, LogOut, User, Mail, Info,
  MessageCircle, Send, Sparkles, Bot, Type
} from 'lucide-react';
import { GoogleGenerativeAI } from "@google/generative-ai";

const GEMINI_API_KEY = "YOUR_GEMINI_API_KEY"; 

interface MacroNutrients {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface FoodItem extends MacroNutrients {
  name: string;
  portion: string; 
  weight_g: number; 
  caloriesPer100g?: number;
  proteinPer100g?: number;
  carbsPer100g?: number;
  fatPer100g?: number;
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

interface MealLog {
  id: string;
  timestamp: Date;
  dateStr: string;
  items: FoodItem[];
  total: MacroNutrients;
  image?: string;
  notes?: string;
  healthTips?: string[]; 
}

interface UserProfile {
  fullName: string;
  email: string;
  avatar?: string;
  gender: 'male' | 'female';
  age: number;
  height: number;
  weight: number;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  goal: 'lose' | 'maintain' | 'gain';
  dailyCalorieTarget: number;
}

type ViewState = 'onboarding' | 'dashboard' | 'history' | 'scan' | 'edit_scan' | 'view_meal' | 'chat';

const formatDate = (date: Date) => date.toISOString().split('T')[0];

const getStartOfDay = (date: Date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getInitials = (name: string) => {
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};

const calculateTDEE = (p: Partial<UserProfile>) => {
  if (!p.weight || !p.height || !p.age || !p.gender || !p.activityLevel) return 2000;
  let bmr = (10 * p.weight) + (6.25 * p.height) - (5 * p.age);
  bmr += p.gender === 'male' ? 5 : -161;
  const multipliers = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9 };
  let tdee = bmr * multipliers[p.activityLevel];
  if (p.goal === 'lose') tdee -= 500;
  if (p.goal === 'gain') tdee += 500;
  return Math.round(tdee);
};

const NutritionistChat = ({ messages, onSendMessage, loading, onBack }: { messages: ChatMessage[], onSendMessage: (text: string) => void, loading: boolean, onBack: () => void }) => {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <div className="bg-white p-4 shadow-sm flex items-center gap-3 sticky top-0 z-10">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-slate-100"><ArrowLeft size={20} /></button>
        <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600"><Bot size={18} /></div>
        <div><h1 className="font-bold text-slate-800">AI Nutritionist</h1><p className="text-xs text-slate-500">Ask about your diet & goals</p></div>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && <div className="text-center py-10 opacity-50"><Sparkles className="w-12 h-12 mx-auto mb-3 text-emerald-400" /><p className="text-sm">Ask me anything! <br/> "How much protein do I have left?"</p></div>}
        {messages.map((msg, idx) => (
          <div key={idx} className={\`flex \${msg.role === 'user' ? 'justify-end' : 'justify-start'}\`}>
            <div className={\`max-w-[80%] p-3 rounded-2xl text-sm \${msg.role === 'user' ? 'bg-emerald-600 text-white rounded-tr-none' : 'bg-white border border-slate-100 text-slate-700 rounded-tl-none shadow-sm'}\`}>{msg.text}</div>
          </div>
        ))}
        {loading && <div className="flex justify-start"><div className="bg-white border border-slate-100 p-3 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2"><Loader2 size={14} className="animate-spin text-emerald-600" /><span className="text-xs text-slate-400">Thinking...</span></div></div>}
        <div ref={bottomRef} />
      </div>
      <div className="p-4 bg-white border-t border-slate-100">
        <form onSubmit={(e) => { e.preventDefault(); if (input.trim()) { onSendMessage(input); setInput(''); } }} className="flex gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type a message..." className="flex-1 bg-slate-100 border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" />
          <button type="submit" disabled={!input.trim() || loading} className="bg-emerald-600 text-white p-3 rounded-xl hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"><Send size={20} /></button>
        </form>
      </div>
    </div>
  );
};

const CalorieRing = ({ consumed, target }: { consumed: number; target: number }) => {
  const radius = 60; const stroke = 10; const normalizedRadius = radius - stroke * 2; const circumference = normalizedRadius * 2 * Math.PI;
  const percentage = Math.min((consumed / target) * 100, 100); const strokeDashoffset = circumference - (percentage / 100) * circumference;
  const remaining = Math.max(target - consumed, 0); const isOver = consumed > target;
  return (
    <div className="relative flex items-center justify-center">
      <svg height={radius * 2} width={radius * 2} className="transform -rotate-90">
        <circle stroke="#e2e8f0" strokeWidth={stroke} fill="transparent" r={normalizedRadius} cx={radius} cy={radius} />
        <circle stroke={isOver ? "#ef4444" : "#10b981"} strokeWidth={stroke} strokeDasharray={circumference + ' ' + circumference} style={{ strokeDashoffset, transition: 'stroke-dashoffset 1s ease-in-out' }} strokeLinecap="round" fill="transparent" r={normalizedRadius} cx={radius} cy={radius} />
      </svg>
      <div className="absolute text-center"><span className="block text-3xl font-bold text-slate-800">{remaining}</span><span className="text-[10px] text-slate-500 uppercase tracking-wide font-bold">Kcal Left</span></div>
    </div>
  );
};

const WeeklyChart = ({ meals, target, referenceDate }: { meals: MealLog[], target: number, referenceDate: Date }) => {
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(referenceDate); d.setDate(d.getDate() - (6 - i)); return { date: d, dateStr: formatDate(d), label: d.toLocaleDateString('en-US', { weekday: 'short' }) }; });
  const data = days.map(day => { const dayMeals = meals.filter(m => m.dateStr === day.dateStr); const total = dayMeals.reduce((acc, m) => acc + m.total.calories, 0); return { ...day, total }; });
  const maxVal = Math.max(...data.map(d => d.total), target * 1.2);
  return (
    <div className="h-48 flex items-end justify-between gap-2 pt-4 px-2">
      {data.map((day, i) => {
        const heightPct = (day.total / maxVal) * 100; const isToday = day.dateStr === formatDate(new Date()); const isOver = day.total > target;
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-2 group">
             <div className="relative w-full flex items-end justify-center h-full">
                <div className={\`w-full rounded-t-lg transition-all duration-500 \${isOver ? 'bg-red-400' : isToday ? 'bg-emerald-500' : 'bg-emerald-200'}\`} style={{ height: \`\${heightPct}%\`, minHeight: '4px' }}></div>
                <div className="absolute -top-8 bg-slate-800 text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">{Math.round(day.total)} kcal</div>
             </div>
             <span className={\`text-[10px] font-bold \${isToday ? 'text-emerald-600' : 'text-slate-400'}\`}>{day.label}</span>
          </div>
        );
      })}
    </div>
  );
};

const OnboardingFlow = ({ onComplete }: { onComplete: (profile: Partial<UserProfile>) => void }) => {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<Partial<UserProfile>>({ fullName: '', email: '', gender: 'male', activityLevel: 'moderate', goal: 'maintain', age: 25, height: 170, weight: 70 });
  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (file) { const reader = new FileReader(); reader.onloadend = () => { setForm({ ...form, avatar: reader.result as string }); }; reader.readAsDataURL(file); } };
  return (
    <div className="min-h-screen bg-slate-50 p-6 flex flex-col justify-center">
      <div className="max-w-md mx-auto w-full bg-white rounded-3xl shadow-xl p-8">
        <div className="mb-6 flex items-center gap-2 text-emerald-600"><ChefHat size={32} /><h1 className="text-2xl font-bold">Setup Profile</h1></div>
        {step === 1 && (
          <div className="space-y-6 animate-in slide-in-from-right fade-in"><h2 className="text-xl font-semibold">Personal Details</h2><div className="flex justify-center mb-6"><div className="relative"><div className="w-24 h-24 rounded-full bg-slate-100 overflow-hidden flex items-center justify-center border-2 border-dashed border-slate-300">{form.avatar ? <img src={form.avatar} alt="Avatar" className="w-full h-full object-cover" /> : <User size={32} className="text-slate-400" />}</div><label className="absolute bottom-0 right-0 bg-emerald-600 text-white p-2 rounded-full cursor-pointer hover:bg-emerald-700 shadow-md"><Camera size={14} /><input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} /></label></div></div><div className="space-y-4"><div><label className="text-sm font-medium text-slate-600 mb-1 block">Full Name</label><div className="relative"><User size={18} className="absolute left-3 top-3.5 text-slate-400" /><input type="text" value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})} placeholder="John Doe" className="w-full pl-10 p-3 bg-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500" /></div></div><div><label className="text-sm font-medium text-slate-600 mb-1 block">Email</label><div className="relative"><Mail size={18} className="absolute left-3 top-3.5 text-slate-400" /><input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="john@example.com" className="w-full pl-10 p-3 bg-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500" /></div></div></div><button onClick={() => { if (form.fullName && form.email) setStep(2); }} disabled={!form.fullName || !form.email} className="w-full bg-emerald-600 text-white py-3 rounded-xl font-semibold mt-4 disabled:opacity-50 disabled:cursor-not-allowed">Next</button></div>
        )}
        {step === 2 && (<div className="space-y-4 animate-in slide-in-from-right fade-in"><h2 className="text-xl font-semibold">About You</h2><div className="grid grid-cols-2 gap-4"><button onClick={() => setForm({...form, gender: 'male'})} className={\`p-4 rounded-xl border-2 text-center \${form.gender === 'male' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-100'}\`}>Male</button><button onClick={() => setForm({...form, gender: 'female'})} className={\`p-4 rounded-xl border-2 text-center \${form.gender === 'female' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-100'}\`}>Female</button></div><div><label className="text-sm font-medium text-slate-600">Age</label><input type="number" value={form.age} onChange={e => setForm({...form, age: Number(e.target.value)})} className="w-full p-3 bg-slate-100 rounded-xl mt-1" /></div><div className="flex gap-2 mt-4"><button onClick={() => setStep(1)} className="flex-1 bg-slate-200 text-slate-700 py-3 rounded-xl font-semibold">Back</button><button onClick={() => setStep(3)} className="flex-1 bg-emerald-600 text-white py-3 rounded-xl font-semibold">Next</button></div></div>)}
        {step === 3 && (<div className="space-y-4 animate-in slide-in-from-right fade-in"><h2 className="text-xl font-semibold">Body Stats</h2><div><label className="text-sm font-medium text-slate-600">Height (cm)</label><input type="number" value={form.height} onChange={e => setForm({...form, height: Number(e.target.value)})} className="w-full p-3 bg-slate-100 rounded-xl mt-1" /></div><div><label className="text-sm font-medium text-slate-600">Weight (kg)</label><input type="number" value={form.weight} onChange={e => setForm({...form, weight: Number(e.target.value)})} className="w-full p-3 bg-slate-100 rounded-xl mt-1" /></div><div className="flex gap-2 mt-4"><button onClick={() => setStep(2)} className="flex-1 bg-slate-200 text-slate-700 py-3 rounded-xl font-semibold">Back</button><button onClick={() => setStep(4)} className="flex-1 bg-emerald-600 text-white py-3 rounded-xl font-semibold">Next</button></div></div>)}
        {step === 4 && (<div className="space-y-4 animate-in slide-in-from-right fade-in"><h2 className="text-xl font-semibold">Your Goal</h2><select value={form.activityLevel} onChange={(e) => setForm({...form, activityLevel: e.target.value as any})} className="w-full p-3 bg-slate-100 rounded-xl mt-1"><option value="sedentary">Sedentary (Desk job)</option><option value="light">Lightly Active</option><option value="moderate">Moderately Active</option><option value="active">Active</option><option value="very_active">Very Active</option></select><div className="grid grid-cols-3 gap-2 mt-1">{['lose', 'maintain', 'gain'].map((g) => (<button key={g} onClick={() => setForm({...form, goal: g as any})} className={\`py-2 px-1 rounded-lg text-sm capitalize \${form.goal === g ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'}\`}>{g}</button>))}</div><div className="flex gap-2 mt-4"><button onClick={() => setStep(3)} className="flex-1 bg-slate-200 text-slate-700 py-3 rounded-xl font-semibold">Back</button><button onClick={() => onComplete(form)} className="flex-1 bg-emerald-600 text-white py-3 rounded-xl font-semibold">Finish</button></div></div>)}
      </div>
    </div>
  );
};

const Dashboard = ({ profile, todaysTotals, todaysMeals, onNavigate, onSignOut, onMealClick }: { profile: UserProfile | null, todaysTotals: MacroNutrients, todaysMeals: MealLog[], onNavigate: (v: ViewState) => void, onSignOut: () => void, onMealClick: (meal: MealLog) => void }) => {
  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <div className="bg-white rounded-b-3xl shadow-sm p-6 pb-8">
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center overflow-hidden border-2 border-white shadow-sm">{profile?.avatar ? <img src={profile.avatar} alt="Profile" className="w-full h-full object-cover" /> : <span className="font-bold text-emerald-700">{getInitials(profile?.fullName || 'Human')}</span>}</div>
            <div><h1 className="text-xl font-bold text-slate-800 line-clamp-1">{profile?.fullName}</h1><p className="text-slate-500 text-xs">Target: {profile?.dailyCalorieTarget} kcal</p></div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => onNavigate('chat')} className="bg-emerald-100 p-2 rounded-full text-emerald-600 hover:bg-emerald-200 transition-colors relative"><MessageCircle size={20} /><span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span></button>
            <button onClick={() => onNavigate('history')} className="bg-slate-100 p-2 rounded-full text-slate-600 hover:bg-slate-200 transition-colors"><Calendar size={20} /></button>
            <button onClick={onSignOut} className="bg-slate-100 p-2 rounded-full text-slate-600 hover:bg-slate-200 transition-colors"><LogOut size={20} /></button>
          </div>
        </div>
        <div className="flex justify-center mb-8"><CalorieRing consumed={todaysTotals.calories} target={profile?.dailyCalorieTarget || 2000} /></div>
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-blue-50 p-3 rounded-2xl text-center"><div className="text-blue-600 font-bold text-lg">{Math.round(todaysTotals.protein)}g</div><div className="text-xs text-blue-400">Protein</div></div>
          <div className="bg-yellow-50 p-3 rounded-2xl text-center"><div className="text-yellow-600 font-bold text-lg">{Math.round(todaysTotals.carbs)}g</div><div className="text-xs text-yellow-400">Carbs</div></div>
          <div className="bg-red-50 p-3 rounded-2xl text-center"><div className="text-red-600 font-bold text-lg">{Math.round(todaysTotals.fat)}g</div><div className="text-xs text-red-400">Fat</div></div>
        </div>
      </div>
      <div className="p-6">
        <h3 className="font-bold text-slate-800 mb-4 text-lg">Today's Meals</h3>
        {todaysMeals.length === 0 ? <div className="text-center py-10 bg-white rounded-3xl border border-dashed border-slate-200"><div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-400"><ChefHat size={24} /></div><p className="text-slate-400">No meals tracked today.</p></div> : (
          <div className="space-y-4">{todaysMeals.map(meal => (<div key={meal.id} onClick={() => onMealClick(meal)} className="bg-white p-4 rounded-2xl shadow-sm flex gap-4 items-center hover:bg-slate-50 transition-colors cursor-pointer active:scale-95"><div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-slate-100"><img src={meal.image} className="w-full h-full object-cover" alt="Meal" /></div><div className="flex-1"><div className="flex justify-between items-start"><h4 className="font-bold text-slate-800 line-clamp-1">{meal.items.map(i => i.name).join(', ')}</h4><span className="text-emerald-600 font-bold whitespace-nowrap">{Math.round(meal.total.calories)}</span></div><p className="text-xs text-slate-500 mt-1 line-clamp-1">{meal.notes || "No notes"}</p><div className="flex gap-2 mt-2 text-[10px] text-slate-400"><span>P: {Math.round(meal.total.protein)}g</span><span>C: {Math.round(meal.total.carbs)}g</span><span>F: {Math.round(meal.total.fat)}g</span></div></div></div>))}</div>
        )}
      </div>
      <div className="fixed bottom-6 left-0 right-0 flex justify-center z-50"><button onClick={() => onNavigate('scan')} className="bg-emerald-600 text-white p-4 rounded-full shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-transform active:scale-95 flex items-center gap-2 px-6"><Camera size={24} /><span className="font-bold">Scan Meal</span></button></div>
    </div>
  );
};

const HistoryView = ({ meals, target, onBack, onMealClick }: { meals: MealLog[], target: number, onBack: () => void, onMealClick: (meal: MealLog) => void }) => {
  const [graphDate, setGraphDate] = useState(new Date());
  const goBack = () => { const newDate = new Date(graphDate); newDate.setDate(newDate.getDate() - 7); setGraphDate(newDate); };
  const goForward = () => { const newDate = new Date(graphDate); newDate.setDate(newDate.getDate() + 7); if (newDate > new Date()) return; setGraphDate(newDate); };
  const isCurrentWeek = getStartOfDay(graphDate).getTime() >= getStartOfDay(new Date()).getTime();
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-white p-4 shadow-sm flex items-center justify-between sticky top-0 z-10"><button onClick={onBack} className="p-2 rounded-full hover:bg-slate-100"><ArrowLeft size={20} /></button><h1 className="font-bold text-lg">History & Trends</h1><div className="w-10"></div></div>
      <div className="p-6">
        <div className="bg-white rounded-3xl shadow-sm p-4 mb-6"><div className="flex justify-between items-center mb-4"><button onClick={goBack} className="p-2 hover:bg-slate-100 rounded-full"><ChevronLeft size={20} /></button><div className="text-sm font-semibold text-slate-600">Ending {graphDate.toLocaleDateString()}</div><button onClick={goForward} disabled={isCurrentWeek} className={\`p-2 rounded-full \${isCurrentWeek ? 'text-slate-300' : 'hover:bg-slate-100 text-slate-800'}\`}><ChevronRight size={20} /></button></div><WeeklyChart meals={meals} target={target} referenceDate={graphDate} /></div>
        <h3 className="font-bold text-slate-800 mb-4">Past Meals</h3>
        <div className="space-y-4">
           {meals.filter(m => new Date(m.dateStr) <= graphDate && new Date(m.dateStr) > new Date(new Date(graphDate).setDate(graphDate.getDate() - 7))).map(meal => (
             <div key={meal.id} onClick={() => onMealClick(meal)} className="bg-white p-4 rounded-2xl shadow-sm flex gap-4 items-center opacity-80 cursor-pointer active:scale-95"><div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-slate-100"><img src={meal.image} className="w-full h-full object-cover" alt="Meal" /></div><div className="flex-1"><div className="flex justify-between items-center"><span className="text-xs text-slate-500 font-medium">{meal.dateStr}</span><span className="font-bold text-emerald-600 text-sm">{Math.round(meal.total.calories)} kcal</span></div><p className="text-sm font-semibold text-slate-700 line-clamp-1">{meal.items.map(i => i.name).join(', ')}</p></div></div>
           ))}
           {meals.length === 0 && <p className="text-center text-slate-400 text-sm py-8">No history found.</p>}
        </div>
      </div>
    </div>
  );
};

const Scanner = ({ loading, onBack, onImageUpload, onTextLog }: { loading: boolean, onBack: () => void, onImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void, onTextLog: (text: string) => void }) => {
  const [mode, setMode] = useState<'camera' | 'text'>('camera');
  const [textInput, setTextInput] = useState('');
  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-6 relative">
      <button onClick={onBack} className="absolute top-6 left-6 text-white bg-white/20 p-2 rounded-full backdrop-blur-md"><ArrowLeft size={24} /></button>
      {loading ? (
        <div className="text-center text-white"><Loader2 size={48} className="animate-spin mx-auto mb-4 text-emerald-400" /><h2 className="text-2xl font-bold">Analyzing...</h2><p className="text-white/60 mt-2">AI is calculating nutrition facts</p></div>
      ) : (
        <div className="w-full max-w-md bg-white rounded-3xl p-8 text-center shadow-2xl transition-all">
          <div className="flex bg-slate-100 p-1 rounded-xl mb-6"><button onClick={() => setMode('camera')} className={\`flex-1 py-2 rounded-lg text-sm font-bold transition-colors \${mode === 'camera' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-400'}\`}>Photo</button><button onClick={() => setMode('text')} className={\`flex-1 py-2 rounded-lg text-sm font-bold transition-colors \${mode === 'text' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-400'}\`}>Text</button></div>
          {mode === 'camera' ? (
            <><div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6"><Camera size={40} /></div><h2 className="text-2xl font-bold text-slate-800 mb-2">Capture Meal</h2><p className="text-slate-500 mb-8">Take a photo to automatically calculate nutrition.</p><div className="space-y-3"><label className="block w-full cursor-pointer bg-emerald-600 text-white py-4 rounded-xl font-bold hover:bg-emerald-700 transition-colors">Take Photo <input type="file" accept="image/*" capture="environment" className="hidden" onChange={onImageUpload} /></label><label className="block w-full cursor-pointer bg-slate-100 text-slate-700 py-4 rounded-xl font-bold hover:bg-slate-200 transition-colors">Upload from Gallery <input type="file" accept="image/*" className="hidden" onChange={onImageUpload} /></label></div></>
          ) : (
            <><div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6"><Type size={40} /></div><h2 className="text-2xl font-bold text-slate-800 mb-2">Type it in</h2><p className="text-slate-500 mb-6">"I had 2 eggs and a slice of toast"</p><textarea value={textInput} onChange={e => setTextInput(e.target.value)} placeholder="Describe your meal..." className="w-full bg-slate-50 p-4 rounded-xl mb-4 text-left min-h-[100px] outline-none border-2 border-transparent focus:border-blue-500" /><button onClick={() => onTextLog(textInput)} disabled={!textInput.trim()} className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"><Sparkles size={20} /> Analyze Text</button></>
          )}
        </div>
      )}
    </div>
  );
};

const MealEditor = ({ editingMeal, setEditingMeal, image, onClose, onSave }: { editingMeal: { items: FoodItem[], notes: string, healthTips?: string[] }, setEditingMeal: (m: any) => void, image: string, onClose: () => void, onSave: () => void }) => {
  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...editingMeal.items]; const item = newItems[index];
    if (field === 'weight_g') {
       const newWeight = Number(value); item.weight_g = newWeight;
       if (item.caloriesPer100g !== undefined) { const ratio = newWeight / 100; item.calories = Math.round(item.caloriesPer100g * ratio); item.protein = Number((item.proteinPer100g! * ratio).toFixed(1)); item.carbs = Number((item.carbsPer100g! * ratio).toFixed(1)); item.fat = Number((item.fatPer100g! * ratio).toFixed(1)); }
    } else if (['calories', 'protein', 'carbs', 'fat'].includes(field)) { item[field as keyof FoodItem] = Number(value); if (item.weight_g > 0) { (item as any)[\`\${field}Per100g\`] = (Number(value) / item.weight_g) * 100; } } else { /* @ts-ignore */ item[field] = value; }
    setEditingMeal({ ...editingMeal, items: newItems });
  };
  const totalCals = Math.round(editingMeal.items.reduce((acc, i) => acc + Number(i.calories), 0));
  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <div className="relative h-64 bg-slate-900"><img src={image} alt="Meal" className="w-full h-full object-cover opacity-80" /><div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 to-transparent"></div><div className="absolute bottom-6 left-6 right-6 flex justify-between items-end text-white"><div><p className="text-emerald-400 font-bold text-sm uppercase tracking-wider mb-1">Detected</p><h2 className="text-3xl font-bold">{totalCals} <span className="text-lg font-normal opacity-80">kcal</span></h2></div><button onClick={onClose} className="bg-white/20 p-2 rounded-full backdrop-blur-md"><X size={20} /></button></div></div>
      <div className="px-4 -mt-4 relative z-10 space-y-4">
        {editingMeal.healthTips && editingMeal.healthTips.length > 0 && (<div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 shadow-sm"><div className="flex items-center gap-2 mb-2 text-blue-700 font-bold"><CheckCircle2 size={18} /><h3>Smart Analysis</h3></div><ul className="space-y-1">{editingMeal.healthTips.map((tip, idx) => (<li key={idx} className="text-xs text-blue-600 leading-relaxed list-disc list-inside">{tip}</li>))}</ul></div>)}
        <div className="bg-white rounded-2xl shadow-sm p-4"><label className="block text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">Add Notes</label><textarea value={editingMeal.notes} onChange={(e) => setEditingMeal({...editingMeal, notes: e.target.value})} placeholder="E.g. I only ate half..." className="w-full p-3 bg-slate-50 rounded-xl text-sm border-none focus:ring-2 focus:ring-emerald-500 outline-none" rows={2} /></div>
        <h3 className="font-bold text-slate-700 px-2">Edit Items</h3>
        {editingMeal.items.map((item, idx) => (
          <div key={idx} className="bg-white p-5 rounded-2xl shadow-sm space-y-4 border border-slate-100">
            <div className="flex justify-between items-center"><input value={item.name} onChange={(e) => updateItem(idx, 'name', e.target.value)} className="font-bold text-lg bg-transparent border-b border-dashed border-slate-300 focus:border-emerald-500 outline-none w-full mr-4" /><button onClick={() => { const newItems = editingMeal.items.filter((_, i) => i !== idx); setEditingMeal({...editingMeal, items: newItems}); }} className="text-slate-300 hover:text-red-500"><X size={18} /></button></div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-1"><label className="text-xs text-slate-400 block mb-1">Weight (g)</label><input type="number" value={item.weight_g || ''} onChange={(e) => updateItem(idx, 'weight_g', Number(e.target.value))} placeholder="e.g. 100" className="w-full bg-slate-100 p-2 rounded-lg text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500" /></div>
              <div className="col-span-1"><label className="text-xs text-slate-400 block mb-1">Portion Label</label><input value={item.portion} onChange={(e) => updateItem(idx, 'portion', e.target.value)} className="w-full bg-slate-50 p-2 rounded-lg text-sm text-slate-600 outline-none" /></div>
              <div className="col-span-1"><label className="text-xs text-slate-400 block mb-1">Calories</label><input type="number" value={Math.round(item.calories)} onChange={(e) => updateItem(idx, 'calories', Number(e.target.value))} className="w-full bg-emerald-50 p-2 rounded-lg text-sm font-bold text-emerald-600 outline-none focus:ring-2 focus:ring-emerald-500" /></div>
            </div>
            <div className="flex gap-2 text-[10px] text-slate-400 justify-between px-1"><span>Protein: {item.protein}g</span><span>Carbs: {item.carbs}g</span><span>Fat: {item.fat}g</span></div>
          </div>
        ))}
        <button onClick={() => setEditingMeal({ ...editingMeal, items: [...editingMeal.items, { name: "New Item", portion: "1 serving", weight_g: 100, calories: 0, caloriesPer100g: 0, protein: 0, carbs: 0, fat: 0 }] })} className="w-full py-3 border-2 border-dashed border-slate-200 text-slate-400 rounded-xl font-medium hover:border-emerald-500 hover:text-emerald-500 flex items-center justify-center gap-2"><Plus size={18} /> Add Item</button>
      </div>
      <div className="fixed bottom-0 left-0 right-0 bg-white p-4 border-t border-slate-100 z-20"><button onClick={onSave} className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold shadow-lg shadow-emerald-200 hover:bg-emerald-700 flex items-center justify-center gap-2"><Save size={20} /> Save to History</button></div>
    </div>
  );
};

const MealDetailView = ({ meal, onClose }: { meal: MealLog, onClose: () => void }) => {
  return (
    <div className="min-h-screen bg-slate-50 pb-6 relative animate-in slide-in-from-bottom-8 duration-300">
      <div className="relative h-72"><img src={meal.image} alt="Meal" className="w-full h-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent opacity-90"></div><button onClick={onClose} className="absolute top-6 left-6 text-white bg-white/20 p-2 rounded-full backdrop-blur-md hover:bg-white/30 transition-colors"><ArrowLeft size={24} /></button><div className="absolute bottom-0 left-0 right-0 p-6 text-white"><div className="flex justify-between items-end mb-2"><div><span className="bg-emerald-500/20 border border-emerald-500/30 text-emerald-200 px-2 py-1 rounded-md text-[10px] uppercase font-bold tracking-wider mb-2 inline-block">{meal.dateStr}</span><h1 className="text-3xl font-bold text-white mb-1">{Math.round(meal.total.calories)} <span className="text-lg font-normal opacity-80">kcal</span></h1></div><div className="flex gap-2"><div className="text-center"><div className="text-lg font-bold">{Math.round(meal.total.protein)}g</div><div className="text-[10px] opacity-70 uppercase">Protein</div></div><div className="text-center px-3 border-x border-white/20"><div className="text-lg font-bold">{Math.round(meal.total.carbs)}g</div><div className="text-[10px] opacity-70 uppercase">Carbs</div></div><div className="text-center"><div className="text-lg font-bold">{Math.round(meal.total.fat)}g</div><div className="text-[10px] opacity-70 uppercase">Fat</div></div></div></div></div></div>
      <div className="px-6 -mt-6 relative z-10 space-y-6">
        {meal.notes && <div className="bg-white p-5 rounded-2xl shadow-sm border-l-4 border-emerald-500"><h3 className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-1">My Notes</h3><p className="text-slate-700 italic">"{meal.notes}"</p></div>}
        {meal.healthTips && meal.healthTips.length > 0 && (<div className="bg-blue-50 p-5 rounded-2xl border border-blue-100"><h3 className="text-blue-800 font-bold mb-3 flex items-center gap-2"><CheckCircle2 size={18} /> Smart Analysis</h3><ul className="space-y-2">{meal.healthTips.map((tip, idx) => <li key={idx} className="text-sm text-blue-700 leading-relaxed flex items-start gap-2"><span className="block mt-1.5 w-1 h-1 rounded-full bg-blue-400 shrink-0"></span>{tip}</li>)}</ul></div>)}
        <div><h3 className="text-lg font-bold text-slate-800 mb-3 px-2">Ingredients</h3><div className="space-y-3">{meal.items.map((item, idx) => (<div key={idx} className="bg-white p-4 rounded-xl shadow-sm flex justify-between items-center border border-slate-100"><div><h4 className="font-bold text-slate-700">{item.name}</h4><p className="text-xs text-slate-400">{item.weight_g}g • {item.portion}</p></div><div className="text-right"><span className="block font-bold text-emerald-600">{Math.round(item.calories)} kcal</span><span className="text-[10px] text-slate-400">P:{item.protein} C:{item.carbs} F:{item.fat}</span></div></div>))}</div></div>
      </div>
    </div>
  );
};

export default function App() {
  const [view, setView] = useState<ViewState>('onboarding');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [selectedMeal, setSelectedMeal] = useState<MealLog | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [scannedResult, setScannedResult] = useState<{ items: FoodItem[], total: MacroNutrients } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editingMeal, setEditingMeal] = useState<{ items: FoodItem[], notes: string, healthTips?: string[] } | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  
  const genAI = useMemo(() => new GoogleGenerativeAI(GEMINI_API_KEY), []);

  const todaysMeals = useMemo(() => {
    const todayStr = formatDate(new Date());
    return meals.filter(m => m.dateStr === todayStr);
  }, [meals]);

  const todaysTotals = useMemo(() => {
    return todaysMeals.reduce((acc, meal) => ({
      calories: acc.calories + meal.total.calories,
      protein: acc.protein + meal.total.protein,
      carbs: acc.carbs + meal.total.carbs,
      fat: acc.fat + meal.total.fat
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
  }, [todaysMeals]);

  const handleSendMessage = async (text: string) => {
    const newMessages = [...messages, { role: 'user', text } as ChatMessage];
    setMessages(newMessages);
    setIsChatLoading(true);
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-preview-09-2025" });
      const prompt = \`You are a friendly, encouraging nutritionist AI for the app "NutriScan".\n\nUSER CONTEXT:\n- Age: \${profile?.age}, Gender: \${profile?.gender}, Goal: \${profile?.goal}\n- Daily Target: \${profile?.dailyCalorieTarget} kcal\n- Today's Intake: \${todaysTotals.calories} kcal (\${profile?.dailyCalorieTarget ? profile.dailyCalorieTarget - todaysTotals.calories : 0} remaining)\n- Today's Protein: \${todaysTotals.protein}g\n- Today's Meals: \${JSON.stringify(todaysMeals.map(m => ({ items: m.items.map(i => i.name), calories: m.total.calories })))}\n\nUSER QUESTION: "\${text}"\n\nKeep your answer short (under 100 words), helpful, and motivating. Use emojis.\`;
      const result = await model.generateContent(prompt);
      const response = await result.response;
      setMessages([...newMessages, { role: 'model', text: response.text() }]);
    } catch (err) { setMessages([...newMessages, { role: 'model', text: "Sorry, I'm having trouble connecting right now." }]); } finally { setIsChatLoading(false); }
  };

  const handleTextLog = async (text: string) => {
    setLoadingAI(true);
    setImage("https://placehold.co/600x400/e2e8f0/10b981?text=Text+Log");
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-preview-09-2025" });
      const prompt = \`Analyze this text description of a meal: "\${text}".\nEstimate calories, macros, and weight for each item mentioned.\nCRITICAL: Estimate the WEIGHT IN GRAMS (weight_g) for each item.\nReturn ONLY valid raw JSON (same schema as image analysis):\n{\n  "items": [\n    { "name": "Food Name", "portion": "approx qty", "weight_g": 0, "calories": 0, "protein": 0, "carbs": 0, "fat": 0 }\n  ],\n  "total": { "calories": 0, "protein": 0, "carbs": 0, "fat": 0 },\n  "healthTips": ["Tip 1", "Tip 2"]\n}\`;
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const cleanJson = response.text().replace(/\\\`\\\`\\\`json/g, '').replace(/\\\`\\\`\\\`/g, '').trim();
      const data = JSON.parse(cleanJson);
      const enhancedItems = data.items.map((item: any) => ({ ...item, weight_g: Number(item.weight_g) || 100, caloriesPer100g: (item.calories / (Number(item.weight_g) || 100)) * 100, proteinPer100g: (item.protein / (Number(item.weight_g) || 100)) * 100, carbsPer100g: (item.carbs / (Number(item.weight_g) || 100)) * 100, fatPer100g: (item.fat / (Number(item.weight_g) || 100)) * 100 }));
      setScannedResult(data);
      setEditingMeal({ items: enhancedItems, notes: text, healthTips: data.healthTips || [] });
      setView('edit_scan');
    } catch (err) { setError("Could not understand that meal."); } finally { setLoadingAI(false); }
  };

  const handleProfileSave = (tempProfile: any) => { const tdee = calculateTDEE(tempProfile); const finalProfile = { ...tempProfile, dailyCalorieTarget: tdee, createdAt: new Date() }; setProfile(finalProfile); setView('dashboard'); };
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (file) { const reader = new FileReader(); reader.onloadend = () => { setImage(reader.result as string); analyzeMeal(reader.result as string, file.type); }; reader.readAsDataURL(file); } };
  const analyzeMeal = async (base64Image: string, mimeType: string) => {
    setLoadingAI(true); setError(null);
    try {
      const base64Data = base64Image.split(',')[1];
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-preview-09-2025" });
      const prompt = \`Analyze this food image.\nCRITICAL: ONLY identify items clearly visible. Do not guess hidden ingredients.\nEstimate calories and macros (Protein/Carbs/Fat) for each item.\nCRITICAL: Estimate the WEIGHT IN GRAMS (weight_g) for each item. This is required.\nProvide 2-3 short, actionable health tips about this meal.\nReturn ONLY valid raw JSON (no markdown):\n{\n  "items": [\n    { "name": "Food Name", "portion": "approx qty", "weight_g": 0, "calories": 0, "protein": 0, "carbs": 0, "fat": 0 }\n  ],\n  "total": { "calories": 0, "protein": 0, "carbs": 0, "fat": 0 },\n  "healthTips": ["Tip 1", "Tip 2"]\n}\`;
      const result = await model.generateContent([prompt, { inlineData: { data: base64Data, mimeType: mimeType } }]);
      const response = await result.response;
      const cleanJson = response.text().replace(/\\\`\\\`\\\`json/g, '').replace(/\\\`\\\`\\\`/g, '').trim();
      const data = JSON.parse(cleanJson);
      const enhancedItems = data.items.map((item: any) => { const weight = Number(item.weight_g) || 100; return { ...item, weight_g: weight, caloriesPer100g: (item.calories / weight) * 100, proteinPer100g: (item.protein / weight) * 100, carbsPer100g: (item.carbs / weight) * 100, fatPer100g: (item.fat / weight) * 100 }; });
      setScannedResult(data);
      setEditingMeal({ items: enhancedItems, notes: '', healthTips: data.healthTips || [] });
      setView('edit_scan');
    } catch (err: any) { console.error(err); setError(err.message || "Analysis failed."); setImage(null); } finally { setLoadingAI(false); }
  };
  const saveMealToLocal = () => { if (!editingMeal || !image) return; const newTotal = editingMeal.items.reduce((acc, item) => ({ calories: acc.calories + Number(item.calories), protein: acc.protein + Number(item.protein), carbs: acc.carbs + Number(item.carbs), fat: acc.fat + Number(item.fat) }), { calories: 0, protein: 0, carbs: 0, fat: 0 }); const newLog: MealLog = { id: Date.now().toString(), timestamp: new Date(), dateStr: formatDate(new Date()), items: editingMeal.items, total: newTotal, image: image, notes: editingMeal.notes, healthTips: editingMeal.healthTips }; setMeals(prev => [newLog, ...prev]); setView('dashboard'); setImage(null); setScannedResult(null); setEditingMeal(null); };
  const handleMealClick = (meal: MealLog) => { setSelectedMeal(meal); setView('view_meal'); };

  if (view === 'onboarding') return <OnboardingFlow onComplete={handleProfileSave} />;

  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-50 font-sans text-slate-800 shadow-2xl overflow-hidden relative">
      {view === 'dashboard' && <Dashboard profile={profile} todaysTotals={todaysTotals} todaysMeals={todaysMeals} onNavigate={setView} onSignOut={() => { setProfile(null); setMeals([]); setView('onboarding'); }} onMealClick={handleMealClick} />}
      {view === 'chat' && <NutritionistChat messages={messages} onSendMessage={handleSendMessage} loading={isChatLoading} onBack={() => setView('dashboard')} />}
      {view === 'history' && <HistoryView meals={meals} target={profile?.dailyCalorieTarget || 2000} onBack={() => setView('dashboard')} onMealClick={handleMealClick} />}
      {view === 'view_meal' && selectedMeal && <MealDetailView meal={selectedMeal} onClose={() => setView('dashboard')} />}
      {view === 'scan' && <Scanner loading={loadingAI} onBack={() => setView('dashboard')} onImageUpload={handleImageUpload} onTextLog={handleTextLog} />}
      {view === 'edit_scan' && editingMeal && <MealEditor editingMeal={editingMeal} setEditingMeal={setEditingMeal} image={image!} onClose={() => setView('dashboard')} onSave={saveMealToLocal} />}
    </div>
  );
}`,
};

// --- 2. Setup Function ---
function setupProject() {
  console.log("🚀 Initializing NutriScan Project...");

  // Create folders
  const srcDir = path.join(projectName, "src");
  if (!fs.existsSync(srcDir)) {
    fs.mkdirSync(srcDir, { recursive: true });
  }

  // Create Files
  for (const [fileName, content] of Object.entries(files)) {
    const filePath = path.join(projectName, fileName);
    fs.writeFileSync(filePath, content);
    console.log(`✅ Created: ${fileName}`);
  }

  console.log("\n🎉 Project created successfully!");
  console.log("👉 Next Steps:");
  console.log("   1. npm install");
  console.log("   2. npm run dev");
}

setupProject();
