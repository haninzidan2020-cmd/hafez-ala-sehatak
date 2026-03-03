/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Droplets, 
  Plus, 
  Settings, 
  History, 
  ChevronRight, 
  Trash2, 
  Bell, 
  BellOff,
  RefreshCw,
  User,
  Activity,
  Thermometer,
  Clock,
  BarChart3,
  TrendingUp,
  Award,
  Calendar,
  Volume2,
  Phone
} from 'lucide-react';
import { 
  format, 
  isToday, 
  isAfter, 
  parse, 
  isBefore, 
  subDays, 
  startOfDay, 
  eachDayOfInterval, 
  isSameDay
} from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';

import { UserProfile, DrinkLog, ActivityLevel, Climate, Gender } from './types';
import { 
  CALCULATE_WATER, 
  ACTIVITY_OPTIONS, 
  CLIMATE_OPTIONS, 
  GENDER_OPTIONS,
  DEFAULT_REMINDER_INTERVAL 
} from './constants';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// خيارات الصوت
const SOUND_OPTIONS_LOCAL = [
  { value: 'simple', label: 'صوت بسيط (مرة واحدة)' },
  { value: 'loud', label: 'عالي ومستمر (يتطلب إيقاف)' }
];

export default function App() {
  // --- State ---
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('water_profile');
    return saved ? JSON.parse(saved) : null;
  });
  const [logs, setLogs] = useState<DrinkLog[]>(() => {
    const saved = localStorage.getItem('water_logs');
    return saved ? JSON.parse(saved) : [];
  });
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [lastReminderTime, setLastReminderTime] = useState<number | null>(null);
  
  // حالة تشغيل المنبه المستمر
  const [activeAlarm, setActiveAlarm] = useState<HTMLAudioElement | null>(null);

  // --- Onboarding State ---
  const [step, setStep] = useState(1);
  const [tempWeight, setTempWeight] = useState<number>(70);
  const [tempAge, setTempAge] = useState<number>(25);
  const [tempGender, setTempGender] = useState<Gender>('male');
  const [tempActivity, setTempActivity] = useState<ActivityLevel>('medium');
  const [tempClimate, setTempClimate] = useState<Climate>('moderate');
  const [tempWakeUp, setTempWakeUp] = useState('07:00');
  const [tempSleep, setTempSleep] = useState('23:00');

  // --- Effects ---
  useEffect(() => {
    localStorage.setItem('water_profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('water_logs', JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    if ('Notification' in window) {
      setNotificationsEnabled(Notification.permission === 'granted');
    }
  }, []);

  // Reminder Logic
  useEffect(() => {
    if (!profile) return;

    const interval = setInterval(() => {
      const now = new Date();
      const wakeTime = parse(profile.wakeUpTime, 'HH:mm', now);
      const sleepTime = parse(profile.sleepTime, 'HH:mm', now);

      if (isAfter(now, wakeTime) && isBefore(now, sleepTime)) {
        const lastLog = logs.length > 0 ? logs[logs.length - 1].timestamp : 0;
        const timeSinceLastLog = (now.getTime() - lastLog) / (1000 * 60);
        const timeSinceLastReminder = lastReminderTime ? (now.getTime() - lastReminderTime) / (1000 * 60) : Infinity;

        if (timeSinceLastLog >= profile.reminderInterval && timeSinceLastReminder >= profile.reminderInterval) {
          triggerReminder();
        }
      }
    }, 60000); 

    return () => clearInterval(interval);
  }, [profile, logs, lastReminderTime]);

  // --- Handlers ---
  const triggerReminder = () => {
    setLastReminderTime(Date.now());
    
    const isLoud = profile?.notificationSound === 'loud';

    if (notificationsEnabled) {
      new Notification('حان وقت شرب الماء!', {
        body: isLoud ? 'المنبه شغال! افتح البرنامج لإيقاف الصوت.' : 'حافظ على رطوبة جسمك واشرب كوباً من الماء الآن.',
        icon: 'https://cdn-icons-png.flaticon.com/512/3105/3105807.png',
        requireInteraction: isLoud 
      });
    }

    if (isLoud) {
      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
      audio.loop = true;
      audio.play().catch(() => {});
      setActiveAlarm(audio);
    } else {
      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3');
      audio.play().catch(() => {});
    }
  };

  const stopAlarm = () => {
    if (activeAlarm) {
      activeAlarm.pause();
      activeAlarm.currentTime = 0;
      setActiveAlarm(null);
    }
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setNotificationsEnabled(permission === 'granted');
    }
  };

  const handleOnboardingComplete = () => {
    const dailyGoal = CALCULATE_WATER(tempWeight, tempAge, tempGender, tempActivity, tempClimate);
    const newProfile: UserProfile = {
      weight: tempWeight,
      age: tempAge,
      gender: tempGender,
      activityLevel: tempActivity,
      climate: tempClimate,
      dailyGoal,
      wakeUpTime: tempWakeUp,
      sleepTime: tempSleep,
      reminderInterval: DEFAULT_REMINDER_INTERVAL,
      notificationSound: 'simple'
    };
    setProfile(newProfile);
  };

  const addLog = (amount: number) => {
    const newLog: DrinkLog = {
      id: Math.random().toString(36).substr(2, 9),
      amount,
      timestamp: Date.now()
    };
    setLogs(prev => [...prev, newLog]);
  };

  const deleteLog = (id: string) => {
    setLogs(prev => prev.filter(l => l.id !== id));
  };

  const resetToday = () => {
    if (confirm('هل أنت متأكد من مسح سجل اليوم؟')) {
      setLogs(prev => prev.filter(l => !isToday(l.timestamp)));
    }
  };

  // --- Derived Data ---
  const todayLogs = logs.filter(l => isToday(l.timestamp));
  const totalToday = todayLogs.reduce((sum, l) => sum + l.amount, 0);
  const progress = profile ? Math.min(100, (totalToday / profile.dailyGoal) * 100) : 0;

  // Streak Calculation
  const streak = useMemo(() => {
    if (logs.length === 0 || !profile) return 0;
    
    let currentStreak = 0;
    let checkDate = startOfDay(new Date());
    
    while (true) {
      const dayLogs = logs.filter(l => isSameDay(l.timestamp, checkDate));
      const dayTotal = dayLogs.reduce((sum, l) => sum + l.amount, 0);
      
      if (dayTotal >= profile.dailyGoal) {
        currentStreak++;
        checkDate = subDays(checkDate, 1);
      } else {
        if (isToday(checkDate)) {
          checkDate = subDays(checkDate, 1);
          continue;
        }
        break;
      }
    }
    return currentStreak;
  }, [logs, profile]);

  // Chart Data (Last 7 Days)
  const chartData = useMemo(() => {
    if (!profile) return [];
    const last7Days = eachDayOfInterval({
      start: subDays(new Date(), 6),
      end: new Date()
    });

    return last7Days.map(day => {
      const dayLogs = logs.filter(l => isSameDay(l.timestamp, day));
      const total = dayLogs.reduce((sum, l) => sum + l.amount, 0);
      return {
        name: format(day, 'EEE', { locale: undefined }),
        total,
        goal: profile.dailyGoal,
        date: format(day, 'MMM dd')
      };
    });
  }, [logs, profile]);

  // --- Render Helpers ---
  if (!profile) {
    return (
      <div className="min-h-screen bg-[#F0F4F8] flex items-center justify-center p-4 font-sans" dir="rtl">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white w-full max-w-md rounded-3xl shadow-xl overflow-hidden"
        >
          <div className="bg-blue-600 p-8 text-white text-center">
            <Droplets className="w-16 h-16 mx-auto mb-4 animate-pulse" />
            <h1 className="text-3xl font-bold mb-1">أهلاً بك في حافظ علي صحتك</h1>
            <p className="text-sm opacity-90 mb-4 font-medium">مقدم البرنامج المهندس مصطفي</p>
            <p className="opacity-80">لنبدأ بحساب احتياجك اليومي من الماء</p>
          </div>

          <div className="p-8">
            {step === 1 && (
              <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <User className="w-4 h-4" /> الجنس
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {GENDER_OPTIONS.map(opt => (
                        <button
                          key={opt.value}
                          onClick={() => setTempGender(opt.value as Gender)}
                          className={cn(
                            "p-3 rounded-xl border-2 text-center transition-all",
                            tempGender === opt.value ? "border-blue-500 bg-blue-50 text-blue-700 font-bold" : "border-gray-100"
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <Calendar className="w-4 h-4" /> العمر
                    </label>
                    <input 
                      type="number" 
                      value={tempAge}
                      onChange={(e) => setTempAge(Number(e.target.value))}
                      className="w-full p-3 bg-gray-50 rounded-xl border-none outline-none focus:ring-2 ring-blue-500 text-center font-bold text-xl"
                    />
                  </div>
                </div>
                <button 
                  onClick={() => setStep(2)}
                  className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold mt-8 hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                >
                  التالي <ChevronRight className="w-5 h-5 rotate-180" />
                </button>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
                <label className="block text-sm font-medium text-gray-700 mb-4 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" /> كم وزنك الحالي؟ (كجم)
                </label>
                <input 
                  type="number" 
                  value={tempWeight}
                  onChange={(e) => setTempWeight(Number(e.target.value))}
                  className="w-full text-4xl font-bold text-center border-b-2 border-blue-200 focus:border-blue-500 outline-none pb-2 mb-8"
                />
                <div className="flex gap-3">
                  <button onClick={() => setStep(1)} className="flex-1 bg-gray-100 py-4 rounded-2xl font-bold">رجوع</button>
                  <button onClick={() => setStep(3)} className="flex-[2] bg-blue-600 text-white py-4 rounded-2xl font-bold">التالي</button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
                <label className="block text-sm font-medium text-gray-700 mb-4 flex items-center gap-2">
                  <Activity className="w-4 h-4" /> ما هو مستوى نشاطك؟
                </label>
                <div className="space-y-3 mb-8">
                  {ACTIVITY_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => setTempActivity(opt.value as ActivityLevel)}
                      className={cn(
                        "w-full p-4 rounded-xl border-2 text-right transition-all",
                        tempActivity === opt.value ? "border-blue-500 bg-blue-50 text-blue-700 font-bold" : "border-gray-100 hover:border-blue-200"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setStep(2)} className="flex-1 bg-gray-100 py-4 rounded-2xl font-bold">رجوع</button>
                  <button onClick={() => setStep(4)} className="flex-[2] bg-blue-600 text-white py-4 rounded-2xl font-bold">التالي</button>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
                <label className="block text-sm font-medium text-gray-700 mb-4 flex items-center gap-2">
                  <Thermometer className="w-4 h-4" /> كيف هو المناخ حولك؟
                </label>
                <div className="space-y-3 mb-8">
                  {CLIMATE_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => setTempClimate(opt.value as Climate)}
                      className={cn(
                        "w-full p-4 rounded-xl border-2 text-right transition-all",
                        tempClimate === opt.value ? "border-blue-500 bg-blue-50 text-blue-700 font-bold" : "border-gray-100 hover:border-blue-200"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setStep(3)} className="flex-1 bg-gray-100 py-4 rounded-2xl font-bold">رجوع</button>
                  <button onClick={() => setStep(5)} className="flex-[2] bg-blue-600 text-white py-4 rounded-2xl font-bold">التالي</button>
                </div>
              </motion.div>
            )}

            {step === 5 && (
              <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
                <label className="block text-sm font-medium text-gray-700 mb-4 flex items-center gap-2">
                  <Clock className="w-4 h-4" /> متى تستيقظ وتنام؟
                </label>
                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">الاستيقاظ</label>
                    <input 
                      type="time" 
                      value={tempWakeUp}
                      onChange={(e) => setTempWakeUp(e.target.value)}
                      className="w-full p-3 bg-gray-50 rounded-xl border-none outline-none focus:ring-2 ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">النوم</label>
                    <input 
                      type="time" 
                      value={tempSleep}
                      onChange={(e) => setTempSleep(e.target.value)}
                      className="w-full p-3 bg-gray-50 rounded-xl border-none outline-none focus:ring-2 ring-blue-500"
                    />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setStep(4)} className="flex-1 bg-gray-100 py-4 rounded-2xl font-bold">رجوع</button>
                  <button onClick={handleOnboardingComplete} className="flex-[2] bg-blue-600 text-white py-4 rounded-2xl font-bold">ابدأ الآن</button>
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F0F4F8] font-sans pb-24" dir="rtl">
      
      {/* شاشة المنبه المستمر (تظهر فقط عند الرنين) */}
      <AnimatePresence>
        {activeAlarm && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-red-600/95 z-[100] flex flex-col items-center justify-center p-6 text-white"
          >
            <Bell className="w-32 h-32 mb-8 animate-bounce" />
            <h2 className="text-5xl font-black mb-4 text-center">حان وقت الماء!</h2>
            <p className="text-2xl mb-12 text-center opacity-90">جسمك يحتاج للترطيب الآن</p>
            
            <div className="w-full max-w-sm space-y-4">
              <button 
                onClick={() => { stopAlarm(); addLog(250); }}
                className="w-full bg-white text-red-600 py-5 rounded-2xl font-black text-xl hover:bg-gray-100 shadow-xl transition-all active:scale-95"
              >
                شربت (250 مل) وأوقف الصوت
              </button>
              
              <button 
                onClick={stopAlarm}
                className="w-full bg-red-800 text-white py-4 rounded-2xl font-bold text-lg hover:bg-red-900 transition-all active:scale-95"
              >
                إيقاف الصوت فقط
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="bg-white px-6 py-4 flex items-center justify-between shadow-sm sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 p-2 rounded-xl">
            <Droplets className="w-6 h-6 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-xl text-gray-800 leading-tight">حافظ علي صحتك</span>
            <span className="text-[10px] text-gray-500 font-bold">تصميم وبرمجة م. مصطفى</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowStats(true)}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-full"
          >
            <BarChart3 className="w-6 h-6" />
          </button>
          <button 
            onClick={requestNotificationPermission}
            className={cn(
              "p-2 rounded-full transition-colors",
              notificationsEnabled ? "text-blue-600 bg-blue-50" : "text-gray-400 bg-gray-100"
            )}
          >
            {notificationsEnabled ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
          </button>
          <button onClick={() => setShowSettings(true)} className="p-2 text-gray-600 hover:bg-gray-100 rounded-full">
            <Settings className="w-6 h-6" />
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto p-6 space-y-6">
        {/* Streak & Status */}
        <div className="flex gap-4">
          <div className="flex-1 bg-orange-50 p-4 rounded-3xl flex items-center gap-3 border border-orange-100">
            <div className="bg-orange-500 p-2 rounded-xl">
              <Award className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-xs text-orange-600 font-bold">سلسلة النجاح</div>
              <div className="text-xl font-black text-orange-700">{streak} يوم</div>
            </div>
          </div>
          <div className="flex-1 bg-blue-50 p-4 rounded-3xl flex items-center gap-3 border border-blue-100">
            <div className="bg-blue-500 p-2 rounded-xl">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-xs text-blue-600 font-bold">الحالة</div>
              <div className="text-sm font-black text-blue-700">{progress >= 100 ? 'عاش يا بطل' : 'تحتاج للمزيد'}</div>
            </div>
          </div>
        </div>

        {/* Progress Card */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-[2rem] p-8 shadow-lg text-center relative overflow-hidden"
        >
          <div 
            className="absolute bottom-0 left-0 right-0 bg-blue-500/10 transition-all duration-1000 ease-in-out"
            style={{ height: `${progress}%` }}
          />

          <div className="relative z-10">
            <h2 className="text-gray-500 font-medium mb-2">شربت اليوم</h2>
            <div className="text-6xl font-black text-blue-600 mb-2 flex items-baseline justify-center gap-2">
              {(totalToday / 1000).toFixed(2)}
              <span className="text-xl font-medium text-gray-400">لتر</span>
            </div>
            <p className="text-gray-400 mb-8">من أصل {(profile.dailyGoal / 1000).toFixed(2)} لتر</p>

            <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden mb-4">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                className="h-full bg-blue-600 rounded-full"
              />
            </div>
            <div className="flex justify-between text-sm font-bold">
              <span className="text-blue-600">{Math.round(progress)}%</span>
              <span className="text-gray-400">الهدف اليومي</span>
            </div>
          </div>
        </motion.div>

        {/* Quick Add */}
        <div className="grid grid-cols-3 gap-4">
          {[250, 500, 750].map(amount => (
            <button
              key={amount}
              onClick={() => addLog(amount)}
              className="bg-white p-4 rounded-2xl shadow-sm hover:shadow-md transition-all active:scale-95 flex flex-col items-center gap-2"
            >
              <div className="bg-blue-50 p-2 rounded-full">
                <Plus className="w-5 h-5 text-blue-600" />
              </div>
              <span className="font-bold text-gray-700">{amount / 1000} لتر</span>
            </button>
          ))}
        </div>

        {/* History Preview */}
        <div className="bg-white rounded-3xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <History className="w-5 h-5 text-blue-600" /> سجل اليوم
            </h3>
            <button onClick={() => setShowHistory(true)} className="text-blue-600 text-sm font-bold">عرض الكل</button>
          </div>
          <div className="space-y-3">
            {todayLogs.length === 0 ? (
              <div className="text-center py-8 text-gray-400 italic">لا يوجد سجلات لليوم بعد</div>
            ) : (
              todayLogs.slice(-3).reverse().map(log => (
                <div key={log.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-100 p-2 rounded-lg">
                      <Droplets className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <div className="font-bold text-gray-800">{log.amount / 1000} لتر</div>
                      <div className="text-xs text-gray-400">{format(log.timestamp, 'hh:mm a')}</div>
                    </div>
                  </div>
                  <button onClick={() => deleteLog(log.id)} className="text-gray-300 hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* كارت طلب تصميم برنامج */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-3xl p-6 shadow-lg text-center text-white mt-8">
          <div className="bg-white/20 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 backdrop-blur-sm">
            <Phone className="w-6 h-6 text-white" />
          </div>
          <h3 className="font-black text-xl mb-2">لطلب تصميم برنامج مشابه</h3>
          <p className="text-blue-100 text-sm mb-4">
            هل أعجبك هذا الموقع؟ تواصل مع المهندس مصطفى لتصميم وبرمجة موقعك الخاص.
          </p>
          <a 
            href="https://wa.me/201211638551" 
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white text-blue-700 font-black py-3 px-6 rounded-xl flex items-center justify-center gap-2 hover:bg-gray-50 transition-all active:scale-95 shadow-md"
          >
            <span dir="ltr">012 1163 8551</span>
          </a>
        </div>
      </main>

      {/* Stats Modal */}
      <AnimatePresence>
        {showStats && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4"
          >
            <motion.div 
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
              className="bg-white w-full max-w-md rounded-t-[2.5rem] sm:rounded-[2.5rem] p-8 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-gray-800">الإحصائيات</h2>
                <button onClick={() => setShowStats(false)} className="p-2 bg-gray-100 rounded-full">
                  <Plus className="w-6 h-6 rotate-45" />
                </button>
              </div>

              <div className="space-y-8">
                <div className="h-64 w-full">
                  <h3 className="font-bold text-gray-700 mb-4">استهلاك آخر 7 أيام</h3>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#999' }} />
                      <YAxis hide />
                      <Tooltip 
                        cursor={{ fill: '#f8fafc' }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="bg-white p-3 shadow-xl rounded-xl border border-gray-100">
                                <p className="text-xs text-gray-400 mb-1">{payload[0].payload.date}</p>
                                <p className="font-bold text-blue-600">{(payload[0].value as number / 1000).toFixed(2)} لتر</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar dataKey="total" radius={[10, 10, 10, 10]}>
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.total >= entry.goal ? '#2563eb' : '#93c5fd'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-2xl">
                    <div className="text-xs text-gray-500 mb-1">المتوسط اليومي</div>
                    <div className="text-xl font-black text-gray-800">
                      {(chartData.reduce((acc, curr) => acc + curr.total, 0) / (chartData.length * 1000)).toFixed(2)} لتر
                    </div>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-2xl">
                    <div className="text-xs text-gray-500 mb-1">أعلى استهلاك</div>
                    <div className="text-xl font-black text-gray-800">
                      {(Math.max(...chartData.map(d => d.total)) / 1000).toFixed(2)} لتر
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4"
          >
            <motion.div 
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
              className="bg-white w-full max-w-md rounded-t-[2.5rem] sm:rounded-[2.5rem] p-8 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-gray-800">الإعدادات</h2>
                <button onClick={() => setShowSettings(false)} className="p-2 bg-gray-100 rounded-full">
                  <Plus className="w-6 h-6 rotate-45" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 flex items-center gap-4">
                  <RefreshCw className="w-6 h-6 text-blue-600" />
                  <div>
                    <h4 className="font-bold text-blue-800">تحديث البيانات</h4>
                    <p className="text-sm text-blue-600 opacity-80">إعادة حساب احتياجك اليومي</p>
                  </div>
                  <button 
                    onClick={() => {
                      if(confirm('هل تريد إعادة تعيين ملفك الشخصي؟')) {
                        setProfile(null);
                        setStep(1);
                        setShowSettings(false);
                      }
                    }}
                    className="mr-auto bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-bold"
                  >
                    تغيير
                  </button>
                </div>

                <div className="space-y-4">
                  <h3 className="font-bold text-gray-700 flex items-center gap-2">
                    <Bell className="w-4 h-4" /> التذكيرات
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                      <span className="text-gray-600">تكرار التذكير</span>
                      <select 
                        value={profile.reminderInterval}
                        onChange={(e) => setProfile({...profile, reminderInterval: Number(e.target.value)})}
                        className="bg-white border-none rounded-lg p-2 font-bold text-blue-600 outline-none"
                      >
                        <option value={1}>كل دقيقة (للاختبار)</option>
                        <option value={30}>كل 30 دقيقة</option>
                        <option value={60}>كل ساعة</option>
                        <option value={90}>كل ساعة ونصف</option>
                        <option value={120}>كل ساعتين</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                      <span className="text-gray-600 flex items-center gap-2">
                        <Volume2 className="w-4 h-4" /> نوع الصوت
                      </span>
                      <select 
                        value={profile.notificationSound || 'simple'}
                        onChange={(e) => setProfile({...profile, notificationSound: e.target.value})}
                        className="bg-white border-none rounded-lg p-2 font-bold text-blue-600 outline-none"
                      >
                        {SOUND_OPTIONS_LOCAL.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-bold text-gray-700 flex items-center gap-2">
                    <Clock className="w-4 h-4" /> الجدول الزمني
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-4 bg-gray-50 rounded-2xl">
                      <label className="text-xs text-gray-400 block mb-1">الاستيقاظ</label>
                      <input 
                        type="time" 
                        value={profile.wakeUpTime}
                        onChange={(e) => setProfile({...profile, wakeUpTime: e.target.value})}
                        className="bg-transparent font-bold text-gray-800 outline-none w-full"
                      />
                    </div>
                    <div className="p-4 bg-gray-50 rounded-2xl">
                      <label className="text-xs text-gray-400 block mb-1">النوم</label>
                      <input 
                        type="time" 
                        value={profile.sleepTime}
                        onChange={(e) => setProfile({...profile, sleepTime: e.target.value})}
                        className="bg-transparent font-bold text-gray-800 outline-none w-full"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4">
                  <button 
                    onClick={resetToday}
                    className="w-full p-4 text-red-500 font-bold border-2 border-red-100 rounded-2xl hover:bg-red-50 transition-colors"
                  >
                    تصفير سجل اليوم
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* History Modal */}
      <AnimatePresence>
        {showHistory && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4"
          >
            <motion.div 
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
              className="bg-white w-full max-w-md rounded-t-[2.5rem] sm:rounded-[2.5rem] p-8 max-h-[90vh] flex flex-col"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-800">السجل الكامل</h2>
                <button onClick={() => setShowHistory(false)} className="p-2 bg-gray-100 rounded-full">
                  <Plus className="w-6 h-6 rotate-45" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                {logs.length === 0 ? (
                  <div className="text-center py-20 text-gray-400">لا يوجد سجلات بعد</div>
                ) : (
                  [...logs].reverse().map(log => (
                    <div key={log.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                      <div className="flex items-center gap-4">
                        <div className="bg-blue-100 p-3 rounded-xl">
                          <Droplets className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <div className="font-bold text-gray-800">{log.amount / 1000} لتر</div>
                          <div className="text-xs text-gray-400">
                            {format(log.timestamp, 'MMM dd, hh:mm a')}
                          </div>
                        </div>
                      </div>
                      <button onClick={() => deleteLog(log.id)} className="p-2 text-gray-300 hover:text-red-500">
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
