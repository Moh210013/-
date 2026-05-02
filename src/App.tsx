import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  Calendar, 
  Users, 
  FileText, 
  Mic, 
  MicOff, 
  Send, 
  Settings, 
  CheckCircle2, 
  Clock,
  Plus,
  Trash2,
  Image as ImageIcon,
  Menu,
  X
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { cn, formatDate } from './lib/utils';
import { processAdminRequest } from './services/geminiService';
import { Task, Meeting, Schedule, SchoolConfig } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'schedule' | 'meetings' | 'templates' | 'settings'>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'model', text: string }[]>([
    { role: 'model', text: 'مرحباً بك يا حضرة المدير. كيف يمكنني مساعدتك اليوم؟ يمكنك التحدث إليّ أو الكتابة.' }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  
  // App State
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem('school_tasks');
    return saved ? JSON.parse(saved) : [
      { id: '1', title: 'مراجعة طلبات التوظيف الجديدة', status: 'pending', dueDate: '2026-05-10' },
      { id: '2', title: 'تجهيز جدول الاختبارات الفصلية', status: 'completed', dueDate: '2026-05-02' }
    ];
  });
  
  const [schoolConfig, setSchoolConfig] = useState<SchoolConfig>(() => {
    const saved = localStorage.getItem('school_config');
    return saved ? JSON.parse(saved) : { name: 'مدرسة التميز التعليمية', logo: '' };
  });

  const chatEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    localStorage.setItem('school_tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('school_config', JSON.stringify(schoolConfig));
  }, [schoolConfig]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Speech Recognition Setup
  useEffect(() => {
    if ('webkitSpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.lang = 'ar-SA';
      
      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setChatInput(transcript);
        handleSendMessage(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => {
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  const handleSendMessage = async (text: string = chatInput) => {
    if (!text.trim()) return;
    
    const userMessage = { role: 'user' as const, text };
    setMessages(prev => [...prev, userMessage]);
    setChatInput('');
    setIsLoading(true);

    const history = messages.map(m => ({
      role: m.role,
      parts: [{ text: m.text }]
    }));

    const response = await processAdminRequest(text, history);
    setMessages(prev => [...prev, { role: 'model', text: response || '' }]);
    setIsLoading(false);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView tasks={tasks} setTasks={setTasks} config={schoolConfig} />;
      case 'schedule':
        return <ScheduleView />;
      case 'meetings':
        return <MeetingsView />;
      case 'templates':
        return <TemplatesView />;
      case 'settings':
        return <SettingsView config={schoolConfig} setConfig={setSchoolConfig} />;
      default:
        return <DashboardView tasks={tasks} setTasks={setTasks} config={schoolConfig} />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden text-slate-900">
      <button 
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className="fixed top-4 right-4 z-50 p-2 glass rounded-lg lg:hidden"
      >
        {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 280 : 0, opacity: isSidebarOpen ? 1 : 0 }}
        className="glass border-l h-full overflow-hidden shrink-0 hidden lg:block"
      >
        <div className="p-6">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white shrink-0">
              {schoolConfig.logo ? (
                <img src={schoolConfig.logo} alt="Logo" className="w-full h-full object-cover rounded-xl" />
              ) : (
                <LayoutDashboard size={24} />
              )}
            </div>
            <div className="overflow-hidden">
              <h1 className="font-bold text-lg truncate">{schoolConfig.name}</h1>
              <p className="text-xs text-slate-500">النظام الإداري الذكي</p>
            </div>
          </div>

          <nav className="space-y-2">
            <NavItem 
              active={activeTab === 'dashboard'} 
              onClick={() => setActiveTab('dashboard')} 
              icon={<LayoutDashboard size={20} />} 
              label="لوحة القيادة" 
            />
            <NavItem 
              active={activeTab === 'schedule'} 
              onClick={() => setActiveTab('schedule')} 
              icon={<Calendar size={20} />} 
              label="جداول الحصص" 
            />
            <NavItem 
              active={activeTab === 'meetings'} 
              onClick={() => setActiveTab('meetings')} 
              icon={<Users size={20} />} 
              label="الاجتماعات" 
            />
            <NavItem 
              active={activeTab === 'templates'} 
              onClick={() => setActiveTab('templates')} 
              icon={<FileText size={20} />} 
              label="النماذج والتقارير" 
            />
            <div className="pt-10">
              <NavItem 
                active={activeTab === 'settings'} 
                onClick={() => setActiveTab('settings')} 
                icon={<Settings size={20} />} 
                label="الإعدادات" 
              />
            </div>
          </nav>
        </div>
      </motion.aside>

      <main className="flex-1 flex flex-col h-full bg-slate-50/50">
        <header className="h-16 border-b glass flex items-center px-8 justify-between shrink-0">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-bold text-slate-800">
              {activeTab === 'dashboard' && 'لوحة القيادة'}
              {activeTab === 'schedule' && 'الجداول المدرسية'}
              {activeTab === 'meetings' && 'إدارة الاجتماعات'}
              {activeTab === 'templates' && 'المساعد الذكي'}
              {activeTab === 'settings' && 'إعدادات النظام'}
            </h2>
            <div className="h-4 w-px bg-slate-300 mx-2" />
            <p className="text-sm text-slate-500">{formatDate(new Date())}</p>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-4 lg:p-8 space-y-8 pb-40">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className={cn(
          "fixed bottom-8 left-1/2 -translate-x-1/2 w-full max-w-3xl px-4 z-40 transition-all duration-300",
          activeTab === 'templates' ? "bottom-4 max-w-4xl" : "opacity-90"
        )}>
          <div className={cn(
            "glass rounded-2xl p-4 shadow-xl border bg-white/90 backdrop-blur-xl",
            activeTab === 'templates' ? "h-[60vh] flex flex-col" : "h-auto"
          )}>
            {activeTab === 'templates' && (
              <div className="flex-1 overflow-auto space-y-4 mb-4 p-2 custom-scrollbar">
                {messages.map((m, i) => (
                  <div key={i} className={cn(
                    "flex flex-col max-w-[85%] rounded-2xl p-4",
                    m.role === 'user' 
                      ? "bg-primary text-white mr-auto rounded-tl-none" 
                      : "bg-slate-100 text-slate-800 ml-auto rounded-tr-none"
                  )}>
                    <div className="markdown-body">
                      <ReactMarkdown>{m.text}</ReactMarkdown>
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="bg-slate-100 text-slate-800 ml-auto rounded-2xl rounded-tr-none p-4 max-w-xs flex gap-2">
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            )}

            <div className="flex items-end gap-3">
              <div className="relative flex-1">
                <textarea
                  rows={activeTab === 'templates' ? 2 : 1}
                  placeholder="كيف يمكنني مساعدتك؟ (مثلاً: ولد لي محضر اجتماع...)"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none transition-all text-sm lg:text-base"
                />
              </div>
              
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={toggleListening}
                  className={cn(
                    "p-3 rounded-xl transition-all flex items-center justify-center",
                    isListening 
                      ? "bg-red-500 text-white animate-pulse" 
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                  title="تحدث"
                >
                  {isListening ? <MicOff size={22} /> : <Mic size={22} />}
                </button>
                <button
                  onClick={() => handleSendMessage()}
                  disabled={!chatInput.trim() || isLoading}
                  className="p-3 bg-primary text-white rounded-xl hover:opacity-90 disabled:opacity-50 transition-all flex items-center justify-center"
                >
                  <Send size={22} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function NavItem({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
        active 
          ? "bg-primary text-white shadow-lg shadow-primary/20" 
          : "text-slate-600 hover:bg-slate-100"
      )}
    >
      {icon}
      <span className="font-medium text-sm">{label}</span>
    </button>
  );
}

function DashboardView({ tasks, config }: { tasks: Task[], setTasks: any, config: SchoolConfig }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard icon={<Users className="text-blue-500" />} label="إجمالي المعلمين" value="48" trend="+2" />
        <StatCard icon={<Users className="text-emerald-500" />} label="إجمالي الطلاب" value="642" trend="+15" />
        <StatCard icon={<Clock className="text-amber-500" />} label="الاجتماعات القادمة" value="3" />
        <StatCard icon={<CheckCircle2 className="text-indigo-500" />} label="المهام المنجزة" value="85%" />
      </div>

      <div className="lg:col-span-2 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">المهام اليومية</h3>
          <button className="text-sm text-primary font-medium hover:underline flex items-center gap-1">
            <Plus size={16} /> إضافة مهمة
          </button>
        </div>
        <div className="glass rounded-2xl overflow-hidden border">
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="px-6 py-4 text-sm font-semibold text-slate-500">المهمة</th>
                  <th className="px-6 py-4 text-sm font-semibold text-slate-500">الحالة</th>
                  <th className="px-6 py-4 text-sm font-semibold text-slate-500">التاريخ</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {tasks.map(task => (
                  <tr key={task.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 text-sm font-medium">{task.title}</td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2 py-1 rounded-lg text-xs font-medium",
                        task.status === 'completed' ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                      )}>
                        {task.status === 'completed' ? 'مكتمل' : 'معلق'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">{task.dueDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-bold">إجراءات سريعة</h3>
        <div className="space-y-3">
          <QuickActionBtn icon={<FileText size={18} />} label="توليد تقرير غياب" />
          <QuickActionBtn icon={<Calendar size={18} />} label="تحديث جدول الأسبوع" />
          <QuickActionBtn icon={<Users size={18} />} label="دعوة لاجتماع طارئ" />
          <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10">
            <div className="flex items-center gap-3 mb-2">
              <Mic size={18} className="text-primary" />
              <p className="text-sm font-bold text-primary">المساعد الصوتي</p>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              يمكنك قول: "ولد لي نموذج إجازة مرضية لمحضرة المختبر" وسأقوم بتجهيزه فوراً.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, trend }: any) {
  return (
    <div className="glass p-6 rounded-2xl border">
      <div className="flex items-center justify-between mb-4">
        <div className="p-2 bg-slate-100 rounded-lg">{icon}</div>
        {trend && <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full font-bold">{trend}</span>}
      </div>
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <h4 className="text-2xl font-bold">{value}</h4>
    </div>
  );
}

function QuickActionBtn({ icon, label }: any) {
  return (
    <button className="w-full flex items-center gap-3 p-4 glass rounded-2xl border text-sm font-medium hover:bg-slate-50 transition-colors">
      <span className="text-slate-400">{icon}</span>
      {label}
    </button>
  );
}

function ScheduleView() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold">جدول الحصص الأسبوعي</h3>
        <div className="flex gap-2">
          <select className="glass rounded-lg px-4 py-2 text-sm border focus:outline-none">
            <option>الفصل الدراسي الأول</option>
            <option>الفصل الدراسي الثاني</option>
          </select>
          <button className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium">حفظ التغييرات</button>
        </div>
      </div>
      
      <div className="glass rounded-2xl border overflow-hidden">
        <div className="grid grid-cols-6 border-b bg-slate-50">
          <div className="p-4 text-center border-l font-bold text-xs">الحصة / اليوم</div>
          {['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'].map(day => (
            <div key={day} className="p-4 text-center border-l font-bold text-xs">{day}</div>
          ))}
        </div>
        {[1, 2, 3, 4, 5, 6].map(period => (
          <div key={period} className="grid grid-cols-6 border-b last:border-0 h-24">
            <div className="p-4 flex items-center justify-center border-l bg-slate-50 text-xs font-bold shrink-0">{period}</div>
            {[1, 2, 3, 4, 5].map(day => (
              <div key={day} className="p-2 border-l last:border-l-0 hover:bg-primary/5 transition-colors group cursor-pointer relative">
                <div className="text-[10px] font-bold text-primary mb-1">اللغة العربية</div>
                <div className="text-[10px] text-slate-500">أ/ أحمد الصاوي</div>
                <div className="text-[9px] text-slate-400 mt-1">القاعة 4</div>
                <button className="absolute top-1 left-1 opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-opacity">
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function MeetingsView() {
  const meetings: Meeting[] = [
    { id: '1', title: 'اجتماع مجلس الآباء السنوي', date: '2026-05-15', time: '10:00 ص', participants: ['المدير', 'وكلاء الفروع'] },
    { id: '2', title: 'مراجعة أداء المعلمين الجدد', date: '2026-05-18', time: '01:00 م', participants: ['المدير', 'رئيس الشؤون التعليمية'] },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold">سجل الاجتماعات</h3>
        <button className="bg-primary text-white px-6 py-2 rounded-xl text-sm font-bold shadow-lg flex items-center gap-2">
          <Plus size={18} /> اجتماع جديد
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {meetings.map(m => (
          <div key={m.id} className="glass p-6 rounded-3xl border hover:shadow-lg transition-all">
            <div className="flex justify-between items-start mb-6">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-600">
                <Clock size={24} />
              </div>
            </div>
            <h4 className="text-lg font-bold mb-2">{m.title}</h4>
            <div className="flex items-center gap-4 text-xs text-slate-500 mb-6">
              <div className="flex items-center gap-1"><Calendar size={14} /> {m.date}</div>
              <div className="flex items-center gap-1"><Clock size={14} /> {m.time}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TemplatesView() {
  const templates = [
    { name: 'طلب إجازة رسمية', description: 'نموذج للمعلمين والموظفين لطلب إجازات بكافة أنواعها.' },
    { name: 'محضر اجتماع مجلس إدارة', description: 'توثيق القرارات والمناقشات في اجتماعات الإدارة.' },
    { name: 'تقرير أداء شهري', description: 'تقييم شامل لأداء القسم أو المعلم خلال الشهر.' },
    { name: 'دعوة حضور للمدرسة', description: 'خطاب رسمي لأولياء الأمور لحضور مناسبة أو اجتماع.' },
  ];

  return (
    <div className="space-y-6">
      <div className="p-8 bg-primary rounded-3xl text-white relative overflow-hidden mb-10">
        <div className="relative z-10">
          <h3 className="text-2xl font-bold mb-2">كيف حالك اليوم يا حضرة المدير؟</h3>
          <p className="text-primary-foreground/80 max-w-lg mb-6">
            استخدم المساعد الذكي في الأسفل لتوليد أي نموذج إداري تحتاجه. سأطلب منك الحقول الناقصة بنفسي.
          </p>
        </div>
        <FileText size={180} className="absolute -bottom-10 -left-10 text-white/10 rotate-12" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {templates.map(t => (
          <div key={t.name} className="glass p-5 rounded-2xl border hover:border-primary/30 transition-colors">
            <h4 className="font-bold text-sm mb-2">{t.name}</h4>
            <p className="text-xs text-slate-500 leading-relaxed mb-4">{t.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function SettingsView({ config, setConfig }: { config: SchoolConfig, setConfig: any }) {
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setConfig({ ...config, logo: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="max-w-2xl space-y-8">
      <div className="glass p-8 rounded-3xl border space-y-6">
        <h3 className="text-lg font-bold">إعدادات المدرسة</h3>
        <div className="space-y-4">
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-600">اسم المجمع التعليمي</span>
            <input 
              type="text" 
              value={config.name}
              onChange={(e) => setConfig({ ...config, name: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </label>
          <div className="space-y-2">
            <span className="text-sm font-medium text-slate-600">شعار المدرسة</span>
            <div className="flex items-center gap-6">
              <div className="w-24 h-24 rounded-2xl bg-slate-100 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                {config.logo ? (
                  <img src={config.logo} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="text-slate-300" size={32} />
                )}
              </div>
              <div className="flex-1">
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleLogoUpload}
                  className="hidden" 
                  id="logo-upload" 
                />
                <label 
                  htmlFor="logo-upload"
                  className="inline-block px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                >
                  اختيار صورة
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
