"use client";

import { useEffect, useMemo, useState } from "react";

type Habit = {
  name: string;
  time: string;
  icon: string;
};

type DayRecord = {
  habits: number;
  habitTotal: number;
  missions: number;
  missionTotal: number;
  fitness: number;
};

type Txn = {
  id: number;
  type: "income" | "expense";
  amount: number;
  category: string;
  note: string;
  date: string;
};

type ScheduleItem = {
  id: number;
  time: string;
  title: string;
  done: boolean;
};

type StudyLog = {
  id: number;
  subject: string;
  minutes: number;
  date: string;
};

const expenseCategories = ["Makanan", "Transport", "Belanja", "Hiburan", "Tagihan", "Lainnya"];
const incomeCategories = ["Gaji", "Freelance", "Lainnya"];

const initialSchedule: ScheduleItem[] = [
  { id: 1, time: "05:00", title: "Bangun & merapikan tempat tidur", done: false },
  { id: 2, time: "06:00", title: "Olahraga pagi", done: false },
  { id: 3, time: "09:00", title: "Deep work / fokus belajar", done: false },
  { id: 4, time: "13:00", title: "Istirahat & makan siang", done: false },
  { id: 5, time: "18:00", title: "Review & evaluasi hari ini", done: false },
  { id: 6, time: "22:00", title: "Tidur", done: false },
];

const initialHabits: Habit[] = [
  { name: "Bangun pagi", time: "05:00 AM", icon: "🌅" },
  { name: "Merapikan tempat tidur", time: "Pagi", icon: "🛏️" },
  { name: "Olahraga", time: "Pagi", icon: "🏋️" },
  { name: "Membaca buku", time: "30 menit", icon: "📚" },
  { name: "Belajar / Kuliah", time: "60 menit", icon: "🧠" },
  { name: "Tidur tepat waktu", time: "22:00 PM", icon: "🌙" },
];

const initialMissions = [
  "Menyelesaikan tugas utama hari ini",
  "Olahraga minimal 30 menit",
  "Membaca minimal 10 halaman",
  "Minum air putih yang cukup",
];

const navigation = [
  { name: "Dashboard", icon: "⌂" },
  { name: "Daily Missions", icon: "◎" },
  { name: "Habit Tracker", icon: "◷" },
  { name: "Fitness", icon: "↗" },
  { name: "Intelligence", icon: "▤" },
  { name: "Finance", icon: "◇" },
  { name: "Schedule", icon: "▦" },
  { name: "Statistics", icon: "▥" },
  { name: "Journal", icon: "✎" },
];

const STORAGE = {
  habitList: "lifeos-habit-list",
  habits: "lifeos-habits",
  missions: "lifeos-missions",
  history: "lifeos-history",
  dayStats: "lifeos-day-stats",
  fitness: "lifeos-fitness",
  journal: "lifeos-journal",  finance: "lifeos-finance",
  schedule: "lifeos-schedule",
  intel: "lifeos-intel",

  date: "lifeos-date",
};

const FITNESS_TARGET = 30;

function getDateKey(date: Date = new Date()) {
  // Pakai timezone Asia/Jakarta agar konsisten dengan tanggal tampilan
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  const day = parts.find((p) => p.type === "day")?.value ?? "";

  return `${year}-${month}-${day}`;
}

function getLast7Days(): string[] {
  const days: string[] = [];
  // Hitung 7 hari terakhir berdasarkan tanggal Jakarta hari ini
  const jakartaToday = getDateKey();
  const base = new Date(jakartaToday + "T00:00:00");

  for (let i = 6; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(d.getDate() - i);
    days.push(getDateKey(d));
  }
  return days;
}

export default function Home() {
  const [habitList, setHabitList] = useState<Habit[]>(initialHabits);
  const [habits, setHabits] = useState<boolean[]>(initialHabits.map(() => false));
  const [missions, setMissions] = useState<boolean[]>(initialMissions.map(() => false));
  const [completedHistory, setCompletedHistory] = useState<Record<string, string[]>>({});
  const [dayStats, setDayStats] = useState<Record<string, DayRecord>>({});
  const [fitnessMinutes, setFitnessMinutes] = useState(0);
  const [journal, setJournal] = useState<Record<string, string>>({});
  const [newHabit, setNewHabit] = useState("");
  const [fitnessInput, setFitnessInput] = useState("");
  const [activePage, setActivePage] = useState("Dashboard");
  const [today, setToday] = useState("");
  const [dataLoaded, setDataLoaded] = useState(false);
  // ---- Finance ----
  const [transactions, setTransactions] = useState<Txn[]>([]);
  const [finType, setFinType] = useState<"income" | "expense">("expense");
  const [finAmount, setFinAmount] = useState("");
  const [finCategory, setFinCategory] = useState(expenseCategories[0]);
  const [finNote, setFinNote] = useState("");

  // ---- Schedule ----
  const [schedule, setSchedule] = useState<ScheduleItem[]>(initialSchedule);
  const [schedTime, setSchedTime] = useState("");
  const [schedTitle, setSchedTitle] = useState("");

  // ---- Intelligence ----
  const [studyLog, setStudyLog] = useState<StudyLog[]>([]);
  const [studySubject, setStudySubject] = useState("");
  const [studyMinutes, setStudyMinutes] = useState("");


  // ================= LOAD =================
  useEffect(() => {
    try {
      const todayKey = getDateKey();
      const savedDate = localStorage.getItem(STORAGE.date);

      const savedHabitList = localStorage.getItem(STORAGE.habitList);
      let loadedHabitList = initialHabits;
      if (savedHabitList) {
        const parsed = JSON.parse(savedHabitList);
        if (Array.isArray(parsed) && parsed.length > 0) {
          loadedHabitList = parsed;
        }
      }
      setHabitList(loadedHabitList);

      const isNewDay = savedDate !== todayKey;

      let loadedFitness = 0;
      if (!isNewDay) {
        const savedHabits = localStorage.getItem(STORAGE.habits);
        if (savedHabits) {
          const parsed = JSON.parse(savedHabits);
          if (Array.isArray(parsed)) {
            setHabits(loadedHabitList.map((_, i) => Boolean(parsed[i])));
          }
        }

        const savedMissions = localStorage.getItem(STORAGE.missions);
        if (savedMissions) {
          const parsed = JSON.parse(savedMissions);
          if (Array.isArray(parsed)) {
            setMissions(initialMissions.map((_, i) => Boolean(parsed[i])));
          }
        }

        const savedFitness = localStorage.getItem(STORAGE.fitness);
        if (savedFitness) loadedFitness = Number(savedFitness) || 0;
        setFitnessMinutes(loadedFitness);
      } else {
        // HARI BARU: reset checklist & fitness, semua riwayat tetap aman
        setHabits(loadedHabitList.map(() => false));
        setMissions(initialMissions.map(() => false));
        setFitnessMinutes(0);
      }

      // Riwayat nama habit yang selesai (dipakai untuk XP & kalender)
      const savedHistory = localStorage.getItem(STORAGE.history);
      if (savedHistory) {
        const parsed = JSON.parse(savedHistory);
        if (parsed && typeof parsed === "object") {
          setCompletedHistory(parsed as Record<string, string[]>);
        }
      }

      // Statistik harian (dipakai untuk grafik mingguan & fitness)
      const savedDayStats = localStorage.getItem(STORAGE.dayStats);
      let loadedStats: Record<string, DayRecord> = {};
      if (savedDayStats) {
        const parsed = JSON.parse(savedDayStats);
        if (parsed && typeof parsed === "object") {
          loadedStats = parsed as Record<string, DayRecord>;
        }
      }
      // Pastikan entri hari ini selalu ada
      setDayStats({
        ...loadedStats,
        [todayKey]: loadedStats[todayKey] ?? {
          habits: 0,
          habitTotal: loadedHabitList.length,
          missions: 0,
          missionTotal: initialMissions.length,
          fitness: loadedFitness,
        },
      });

      const savedJournal = localStorage.getItem(STORAGE.journal);
      if (savedJournal) {
        const parsed = JSON.parse(savedJournal);
        if (parsed && typeof parsed === "object") {
          setJournal(parsed as Record<string, string>);
        }
      }
      // Jadwal harian (flag done di-reset otomatis saat hari baru)
      const savedSchedule = localStorage.getItem(STORAGE.schedule);
      if (savedSchedule) {
        const parsed = JSON.parse(savedSchedule);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSchedule(
            isNewDay
              ? (parsed as ScheduleItem[]).map((item) => ({ ...item, done: false }))
              : (parsed as ScheduleItem[])
          );
        }
      }

      // Keuangan
      const savedFinance = localStorage.getItem(STORAGE.finance);
      if (savedFinance) {
        const parsed = JSON.parse(savedFinance);
        if (Array.isArray(parsed)) setTransactions(parsed as Txn[]);
      }

      // Catatan belajar
      const savedIntel = localStorage.getItem(STORAGE.intel);
      if (savedIntel) {
        const parsed = JSON.parse(savedIntel);
        if (Array.isArray(parsed)) setStudyLog(parsed as StudyLog[]);
      }
    } catch (error) {
      console.error("Gagal memuat data LIFE OS:", error);
    } finally {
      setDataLoaded(true);
    }
  }, []);

  // ================= STATISTIK =================
  const completedHabits = habits.filter(Boolean).length;
  const completedMissions = missions.filter(Boolean).length;
  const totalCompleted = completedHabits + completedMissions;
  const totalTasks = habitList.length + initialMissions.length;
  const progress = totalTasks > 0 ? Math.round((totalCompleted / totalTasks) * 100) : 0;

  // XP: 10 per habit yang dicatat di riwayat + 10 per mission yang selesai
  const habitEntries = Object.values(completedHistory).reduce(
    (total, items) => total + (Array.isArray(items) ? items.length : 0),
    0
  );
  const missionEntries = Object.values(dayStats).reduce(
    (total, rec) => total + (rec?.missions ?? 0),
    0
  );
  const totalXP = (habitEntries + missionEntries) * 10;
  const currentLevel = Math.floor(totalXP / 100) + 1;
  const xpIntoLevel = totalXP % 100;

  // Streak: hari dianggap aktif kalau ada habit/mission yang selesai
  const currentStreak = useMemo(() => {
    let count = 0;
    // Pakai tanggal Jakarta sebagai basis
    const jakartaToday = getDateKey();
    const d = new Date(jakartaToday + "T00:00:00");

    // Kalau hari ini belum ada progres, mulai hitung dari kemarin
    const todayActive =
      ((dayStats[jakartaToday]?.habits ?? 0) + (dayStats[jakartaToday]?.missions ?? 0) > 0) ||
      (completedHistory[jakartaToday]?.length ?? 0) > 0;
    if (!todayActive) d.setDate(d.getDate() - 1);

    for (let i = 0; i < 365; i++) {
      const key = getDateKey(d);
      const active =
        ((dayStats[key]?.habits ?? 0) + (dayStats[key]?.missions ?? 0) > 0) ||
        (completedHistory[key]?.length ?? 0) > 0;
      if (active) {
        count++;
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }
    return count;
  }, [completedHistory, dayStats]);

  // ================= SAVE OTOMATIS =================
  useEffect(() => {
    if (!dataLoaded) return;

    try {
      localStorage.setItem(STORAGE.habitList, JSON.stringify(habitList));
      localStorage.setItem(STORAGE.habits, JSON.stringify(habits));
      localStorage.setItem(STORAGE.missions, JSON.stringify(missions));
      localStorage.setItem(STORAGE.fitness, String(fitnessMinutes));
      localStorage.setItem(STORAGE.journal, JSON.stringify(journal));
      localStorage.setItem(STORAGE.date, getDateKey());
      localStorage.setItem(STORAGE.dayStats, JSON.stringify(dayStats));
      localStorage.setItem(STORAGE.history, JSON.stringify(completedHistory));
      localStorage.setItem(STORAGE.finance, JSON.stringify(transactions));
      localStorage.setItem(STORAGE.schedule, JSON.stringify(schedule));
      localStorage.setItem(STORAGE.intel, JSON.stringify(studyLog));
    } catch (error) {
      console.error("Gagal menyimpan data LIFE OS:", error);
    }
  }, [habitList, habits, missions, completedHistory, dayStats, fitnessMinutes, journal, dataLoaded, transactions, schedule, studyLog]);

  // TANGGAL OTOMATIS
  useEffect(() => {
    setToday(
      new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }).format(new Date())
    );
  }, []);

  // ================= DATA TURUNAN =================
  const weekData = useMemo(
    () =>
      getLast7Days().map((key) => {
        const rec = dayStats[key];
        const total = rec ? rec.habitTotal + rec.missionTotal : totalTasks;
        const done = rec ? rec.habits + rec.missions : 0;
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        const label = new Date(key + "T00:00:00").toLocaleDateString("id-ID", {
          weekday: "short",
        });
        return { key, pct, label, done, total };
      }),
    [dayStats, totalTasks]
  );

  const fitnessWeekTotal = useMemo(
    () => getLast7Days().reduce((sum, key) => sum + (dayStats[key]?.fitness ?? 0), 0),
    [dayStats]
  );

  const fitnessProgress = Math.min(100, Math.round((fitnessMinutes / FITNESS_TARGET) * 100));
  const todayKey = getDateKey();
  const todayJournal = journal[todayKey] ?? "";
  // ================= DATA TURUNAN: FINANCE =================
  const todayTransactions = useMemo(
    () => transactions.filter((t) => t.date === todayKey),
    [transactions, todayKey]
  );
  const todayIncome = todayTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);
  const todayExpense = todayTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalBalance = transactions.reduce(
    (sum, t) => sum + (t.type === "income" ? t.amount : -t.amount),
    0
  );
  const weekExpenseTotal = useMemo(
    () =>
      getLast7Days().reduce(
        (sum, key) =>
          sum +
          transactions
            .filter((t) => t.date === key && t.type === "expense")
            .reduce((s, t) => s + t.amount, 0),
        0
      ),
    [transactions]
  );
  const financeWeek = useMemo(
    () =>
      getLast7Days().map((key) => ({
        key,
        label: new Date(key + "T00:00:00").toLocaleDateString("id-ID", { weekday: "short" }),
        expense: transactions
          .filter((t) => t.date === key && t.type === "expense")
          .reduce((s, t) => s + t.amount, 0),
      })),
    [transactions]
  );
  const maxWeekExpense = Math.max(...financeWeek.map((d) => d.expense), 1);

  // ================= DATA TURUNAN: SCHEDULE =================
  const sortedSchedule = useMemo(
    () => [...schedule].sort((a, b) => a.time.localeCompare(b.time)),
    [schedule]
  );
  const scheduleDone = schedule.filter((s) => s.done).length;
  const scheduleProgress =
    schedule.length > 0 ? Math.round((scheduleDone / schedule.length) * 100) : 0;
  const nowHM = new Date().toTimeString().slice(0, 5);
  const nextActivity = sortedSchedule.find((item) => !item.done && item.time >= nowHM);

  // ================= DATA TURUNAN: INTELLIGENCE =================
  const todayStudyMinutes = studyLog
    .filter((s) => s.date === todayKey)
    .reduce((sum, s) => sum + s.minutes, 0);
  const totalStudyMinutes = studyLog.reduce((sum, s) => sum + s.minutes, 0);
  const studyWeek = useMemo(
    () =>
      getLast7Days().map((key) => ({
        key,
        label: new Date(key + "T00:00:00").toLocaleDateString("id-ID", { weekday: "short" }),
        minutes: studyLog.filter((s) => s.date === key).reduce((sum, s) => sum + s.minutes, 0),
      })),
    [studyLog]
  );
  const maxStudyMinutes = Math.max(...studyWeek.map((d) => d.minutes), 1);


  // Sinkronkan statistik hari ini dengan state terkini
  function updateDayStats(nextHabits: boolean[], nextMissions: boolean[], nextFitness: number) {
    const key = getDateKey();
    setDayStats((old) => ({
      ...old,
      [key]: {
        habits: nextHabits.filter(Boolean).length,
        habitTotal: habitList.length,
        missions: nextMissions.filter(Boolean).length,
        missionTotal: initialMissions.length,
        fitness: nextFitness,
      },
    }));
  }

  // ================= HANDLERS =================
  function toggleHabit(index: number) {
    const habitName = habitList[index].name;
    const dateKey = getDateKey(new Date());
    const willComplete = !habits[index];

    const nextHabits = habits.map((value, i) => (i === index ? !value : value));
    setHabits(nextHabits);

    setCompletedHistory((old) => {
      const todayHistory = old[dateKey] || [];
      return {
        ...old,
        [dateKey]: willComplete
          ? [...new Set([...todayHistory, habitName])]
          : todayHistory.filter((name) => name !== habitName),
      };
    });

    updateDayStats(nextHabits, missions, fitnessMinutes);
  }

  function toggleMission(index: number) {
    const nextMissions = missions.map((value, i) => (i === index ? !value : value));
    setMissions(nextMissions);
    updateDayStats(habits, nextMissions, fitnessMinutes);
  }

  function addHabit() {
    const name = newHabit.trim();
    if (!name) return;

    const alreadyExists = habitList.some(
      (habit) => habit.name.toLowerCase() === name.toLowerCase()
    );
    if (alreadyExists) {
      alert("Kebiasaan tersebut sudah ada!");
      return;
    }

    const nextHabits = [...habits, false];
    setHabitList((old) => [...old, { name, time: "Setiap hari", icon: "✨" }]);
    setHabits(nextHabits);
    updateDayStats(nextHabits, missions, fitnessMinutes);
    setNewHabit("");
  }

  function deleteHabit(index: number) {
    const confirmed = window.confirm(`Yakin ingin menghapus "${habitList[index].name}"?`);
    if (!confirmed) return;

    const nextList = habitList.filter((_, i) => i !== index);
    const nextHabits = habits.filter((_, i) => i !== index);
    setHabitList(nextList);
    setHabits(nextHabits);
    updateDayStats(nextHabits, missions, fitnessMinutes);
  }

  function addFitnessMinutes() {
    const minutes = Number(fitnessInput);
    if (!minutes || minutes <= 0) return;
    const nextFitness = fitnessMinutes + minutes;
    setFitnessMinutes(nextFitness);
    updateDayStats(habits, missions, nextFitness);
    setFitnessInput("");
  }


  // ================= HANDLERS: FINANCE =================
  function addTransaction() {
    const amount = Number(finAmount);
    if (!amount || amount <= 0) return;
    setTransactions((old) => [
      {
        id: Date.now(),
        type: finType,
        amount,
        category: finCategory,
        note: finNote.trim(),
        date: todayKey,
      },
      ...old,
    ]);
    setFinAmount("");
    setFinNote("");
  }

  function deleteTransaction(id: number) {
    setTransactions((old) => old.filter((t) => t.id !== id));
  }

  // ================= HANDLERS: SCHEDULE =================
  function toggleScheduleItem(id: number) {
    setSchedule((old) =>
      old.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  }

  function addScheduleItem() {
    const title = schedTitle.trim();
    if (!title || !schedTime) return;

    const exists = schedule.some(
      (item) =>
        item.time === schedTime && item.title.toLowerCase() === title.toLowerCase()
    );
    if (exists) {
      alert("Aktivitas tersebut sudah terjadwal di jam yang sama!");
      return;
    }

    setSchedule((old) => [...old, { id: Date.now(), time: schedTime, title, done: false }]);
    setSchedTitle("");
  }

  function deleteScheduleItem(id: number) {
    setSchedule((old) => old.filter((item) => item.id !== id));
  }

  // ================= HANDLERS: INTELLIGENCE =================
  function addStudyLog() {
    const subject = studySubject.trim();
    const minutes = Number(studyMinutes);
    if (!subject || !minutes || minutes <= 0) return;
    setStudyLog((old) => [
      { id: Date.now(), subject, minutes, date: todayKey },
      ...old,
    ]);
    setStudySubject("");
    setStudyMinutes("");
  }

  function deleteStudyLog(id: number) {
    setStudyLog((old) => old.filter((s) => s.id !== id));
  }

  function updateJournal(value: string) {
    setJournal((old) => ({ ...old, [todayKey]: value }));
  }

  function changePage(name: string) {
    setActivePage(name);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ================= RENDER KECIL =================
  function renderStatCards() {
    const stats = [
      { label: "Daily Progress", value: `${progress}%`, detail: "Tasks completed", icon: "◉" },
      { label: "Habits Completed", value: `${completedHabits}/${habitList.length}`, detail: "Today's habits", icon: "✓" },
      { label: "Daily Missions", value: `${completedMissions}/${initialMissions.length}`, detail: "Missions completed", icon: "◎" },
      { label: "Total XP", value: `${totalXP}`, detail: `Level ${currentLevel}`, icon: "⚡" },
    ];
    return (
      <div className="mb-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-white/10 bg-[#151923] p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-400">{stat.label}</p>
              <span className="text-xl text-cyan-400">{stat.icon}</span>
            </div>
            <h3 className="mt-4 text-3xl font-bold">{stat.value}</h3>
            <p className="mt-2 text-xs text-gray-500">{stat.detail}</p>
          </div>
        ))}
      </div>
    );
  }

  function renderDailyPerformance() {
    return (
      <div className="mb-8 rounded-2xl border border-white/10 bg-[#151923] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">Daily Performance</h3>
            <p className="mt-1 text-sm text-gray-500">Your consistency starts with today's actions.</p>
          </div>
          <span className="text-2xl font-bold text-cyan-400">{progress}%</span>
        </div>
        <div className="mt-6 h-3 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-cyan-400 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-3 text-xs text-gray-500">
          {totalCompleted} of {totalTasks} activities completed
        </p>
      </div>
    );
  }

  // XP & streak cards + kalender 7 hari (sesuai request)
  function renderAchievements() {
    return (
      <>
        {/* HABIT ACHIEVEMENTS */}
        <div className="mb-8 grid grid-cols-2 gap-4">
          <div className="rounded-2xl border border-white/10 bg-[#151923] p-5">
            <p className="text-sm text-gray-400">🔥 Current Streak</p>
            <h3 className="mt-3 text-3xl font-bold text-orange-400">{currentStreak} Days</h3>
            <p className="mt-2 text-xs text-gray-500">Consecutive active days</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#151923] p-5">
            <p className="text-sm text-gray-400">⚡ Experience Points</p>
            <h3 className="mt-3 text-3xl font-bold text-cyan-400">{totalXP} XP</h3>
            <p className="mt-2 text-xs text-gray-500">Level {currentLevel}</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-cyan-400 transition-all duration-500"
                style={{ width: `${xpIntoLevel}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-gray-500">
              {xpIntoLevel}/100 XP to next level
            </p>
          </div>
        </div>

        {/* SEVEN DAY CALENDAR */}
        <div className="mb-8 rounded-2xl border border-white/10 bg-[#151923] p-6">
          <h3 className="text-lg font-semibold">Habit Calendar</h3>
          <p className="mt-1 text-xs text-gray-500">Your last seven days of consistency.</p>

          <div className="mt-5 grid grid-cols-7 gap-2">
            {Array.from({ length: 7 }, (_, index) => {
              const jakartaToday = getDateKey();
              const base = new Date(jakartaToday + "T00:00:00");
              const date = new Date(base);
              date.setDate(date.getDate() - (6 - index));

              const key = getDateKey(date);
              const rec = dayStats[key];
              const count = rec ? rec.habits + rec.missions : 0;

              return (
                <div key={key} className="text-center">
                  <p className="mb-2 text-xs text-gray-500">
                    {date.toLocaleDateString("id-ID", { weekday: "short" })}
                  </p>

                  <div
                    className={`flex aspect-square items-center justify-center rounded-xl text-sm font-semibold ${
                      count > 0 ? "bg-cyan-400 text-black" : "bg-white/5 text-gray-500"
                    }`}
                  >
                    {date.getDate()}
                  </div>

                  <p className="mt-2 text-[10px] text-gray-500">{count} done</p>
                </div>
              );
            })}
          </div>
        </div>
      </>
    );
  }

  function renderHabitCard() {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#151923] p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Habit Tracker</h3>
            <p className="mt-1 text-xs text-gray-500">Build your daily routine.</p>
          </div>
          <span className="text-2xl">🎯</span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addHabit();
          }}
          className="mb-4 flex gap-2"
        >
          <input
            type="text"
            value={newHabit}
            onChange={(e) => setNewHabit(e.target.value)}
            placeholder="Tambah kebiasaan baru..."
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#1b202b] px-4 py-3 text-sm outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            className="rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-black transition hover:bg-cyan-300"
          >
            + Tambah
          </button>
        </form>

        <div className="space-y-3">
          {habitList.length === 0 ? (
            <p className="rounded-xl bg-[#1b202b] p-5 text-center text-sm text-gray-500">
              Belum ada kebiasaan. Tambahkan habit pertamamu!
            </p>
          ) : (
            habitList.map((habit, index) => (
              <div
                key={`${habit.name}-${index}`}
                className={`flex items-center gap-2 rounded-xl border p-4 transition ${
                  habits[index]
                    ? "border-cyan-400/30 bg-cyan-400/10"
                    : "border-white/5 bg-[#1b202b] hover:border-white/20"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleHabit(index)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span className="text-xl">{habit.icon}</span>
                  <div className="min-w-0">
                    <p className={`text-sm font-medium ${habits[index] ? "text-cyan-400" : "text-white"}`}>
                      {habit.name}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">{habit.time}</p>
                  </div>
                  <span
                    className={`ml-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${
                      habits[index]
                        ? "border-cyan-400 bg-cyan-400 text-black"
                        : "border-gray-600 text-transparent"
                    }`}
                  >
                    ✓
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => deleteHabit(index)}
                  title="Hapus kebiasaan"
                  className="rounded-lg px-3 py-2 text-xs text-red-400 transition hover:bg-red-400/10"
                >
                  Hapus
                </button>
              </div>
            ))
          )}
        </div>

        <p className="mt-5 text-xs text-gray-500">
          {completedHabits} of {habitList.length} habits completed
        </p>
      </div>
    );
  }

  function renderMissionCard() {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#151923] p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Daily Missions</h3>
            <p className="mt-1 text-xs text-gray-500">Complete your missions today.</p>
          </div>
          <span className="text-2xl">⚡</span>
        </div>

        <div className="space-y-3">
          {initialMissions.map((mission, index) => (
            <button
              type="button"
              key={mission}
              onClick={() => toggleMission(index)}
              className="flex w-full items-center gap-3 rounded-xl border border-white/5 bg-[#1b202b] p-4 text-left transition hover:border-white/20"
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs ${
                  missions[index]
                    ? "border-cyan-400 bg-cyan-400 text-black"
                    : "border-gray-600 text-transparent"
                }`}
              >
                ✓
              </span>
              <span
                className={`text-sm ${
                  missions[index] ? "text-gray-500 line-through" : "text-gray-200"
                }`}
              >
                {mission}
              </span>
            </button>
          ))}
        </div>

        <p className="mt-5 text-xs text-gray-500">
          {completedMissions} of {initialMissions.length} missions completed
        </p>
      </div>
    );
  }

  function renderWeeklyChart() {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#151923] p-6">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Weekly Focus</h3>
          <span className="text-xl">📈</span>
        </div>

        <div className="mt-6 flex items-end justify-between gap-2">
          {weekData.map((day) => (
            <div key={day.key} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex h-20 w-full items-end overflow-hidden rounded-md bg-white/5">
                <div
                  className="w-full rounded-md bg-cyan-400 transition-all duration-500"
                  style={{ height: `${day.pct}%` }}
                  title={`${day.pct}%`}
                />
              </div>
              <span className="text-[10px] text-gray-500">{day.label}</span>
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs text-gray-500">
          Progres 7 hari terakhir berdasarkan riwayat yang tersimpan.
        </p>
      </div>
    );
  }

  function renderFitnessCard() {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#151923] p-6">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Fitness Overview</h3>
          <span className="text-xl">🏋️</span>
        </div>

        <p className="mt-4 text-3xl font-bold">
          {fitnessMinutes}{" "}
          <span className="text-sm font-normal text-gray-500">min</span>
        </p>
        <p className="mt-2 text-xs text-gray-500">Exercise duration today</p>

        <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-cyan-400 transition-all duration-500"
            style={{ width: `${fitnessProgress}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-gray-500">
          Target: {FITNESS_TARGET} menit ({fitnessProgress}%)
        </p>
        <p className="mt-1 text-xs text-gray-500">Total minggu ini: {fitnessWeekTotal} menit</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addFitnessMinutes();
          }}
          className="mt-4 flex gap-2"
        >
          <input
            type="number"
            min="1"
            value={fitnessInput}
            onChange={(e) => setFitnessInput(e.target.value)}
            placeholder="Menit latihan..."
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#1b202b] px-4 py-2 text-sm outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            className="rounded-xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-cyan-300"
          >
            + Catat
          </button>
        </form>
      </div>
    );
  }

  function formatRupiah(value: number) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(value);
  }

  // ================= RENDER: FINANCE =================
  function renderFinancePage() {
    const stats = [
      { label: "Pemasukan Hari Ini", value: formatRupiah(todayIncome), color: "text-emerald-400", icon: "↓" },
      { label: "Pengeluaran Hari Ini", value: formatRupiah(todayExpense), color: "text-red-400", icon: "↑" },
      { label: "Saldo Saat Ini", value: formatRupiah(totalBalance), color: totalBalance >= 0 ? "text-cyan-400" : "text-red-400", icon: "◇" },
      { label: "Pengeluaran 7 Hari", value: formatRupiah(weekExpenseTotal), color: "text-gray-200", icon: "▥" },
    ];

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-white/10 bg-[#151923] p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-400">{s.label}</p>
                <span className={`text-lg ${s.color}`}>{s.icon}</span>
              </div>
              <h3 className={`mt-4 text-xl font-bold ${s.color}`}>{s.value}</h3>
            </div>
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          {/* Form transaksi */}
          <div className="rounded-2xl border border-white/10 bg-[#151923] p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Catat Transaksi</h3>
                <p className="mt-1 text-xs text-gray-500">Pemasukan atau pengeluaran hari ini.</p>
              </div>
              <span className="text-2xl">💰</span>
            </div>

            <div className="mb-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setFinType("expense");
                  setFinCategory(expenseCategories[0]);
                }}
                className={`flex-1 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  finType === "expense"
                    ? "bg-red-400/20 text-red-400"
                    : "bg-white/5 text-gray-400 hover:text-white"
                }`}
              >
                Pengeluaran
              </button>
              <button
                type="button"
                onClick={() => {
                  setFinType("income");
                  setFinCategory(incomeCategories[0]);
                }}
                className={`flex-1 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  finType === "income"
                    ? "bg-emerald-400/20 text-emerald-400"
                    : "bg-white/5 text-gray-400 hover:text-white"
                }`}
              >
                Pemasukan
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                addTransaction();
              }}
              className="space-y-3"
            >
              <input
                type="number"
                min="1"
                value={finAmount}
                onChange={(e) => setFinAmount(e.target.value)}
                placeholder="Jumlah (Rp)..."
                className="w-full rounded-xl border border-white/10 bg-[#1b202b] px-4 py-3 text-sm outline-none focus:border-cyan-400"
              />
              <select
                value={finCategory}
                onChange={(e) => setFinCategory(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#1b202b] px-4 py-3 text-sm outline-none focus:border-cyan-400"
              >
                {(finType === "expense" ? expenseCategories : incomeCategories).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={finNote}
                onChange={(e) => setFinNote(e.target.value)}
                placeholder="Catatan (opsional)..."
                className="w-full rounded-xl border border-white/10 bg-[#1b202b] px-4 py-3 text-sm outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-black transition hover:bg-cyan-300"
              >
                + Simpan Transaksi
              </button>
            </form>
          </div>

          {/* Transaksi hari ini */}
          <div className="rounded-2xl border border-white/10 bg-[#151923] p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Transaksi Hari Ini</h3>
                <p className="mt-1 text-xs text-gray-500">
                  {todayTransactions.length} transaksi tercatat.
                </p>
              </div>
              <span className="text-2xl">🧾</span>
            </div>

            <div className="space-y-3">
              {todayTransactions.length === 0 ? (
                <p className="rounded-xl bg-[#1b202b] p-5 text-center text-sm text-gray-500">
                  Belum ada transaksi hari ini.
                </p>
              ) : (
                todayTransactions.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center gap-3 rounded-xl border border-white/5 bg-[#1b202b] p-4"
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm ${
                        t.type === "income"
                          ? "bg-emerald-400/10 text-emerald-400"
                          : "bg-red-400/10 text-red-400"
                      }`}
                    >
                      {t.type === "income" ? "↓" : "↑"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {t.category}
                        {t.note ? ` · ${t.note}` : ""}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">{t.date}</p>
                    </div>
                    <p
                      className={`shrink-0 text-sm font-bold ${
                        t.type === "income" ? "text-emerald-400" : "text-red-400"
                      }`}
                    >
                      {t.type === "income" ? "+" : "−"} {formatRupiah(t.amount)}
                    </p>
                    <button
                      type="button"
                      onClick={() => deleteTransaction(t.id)}
                      className="shrink-0 rounded-lg px-2 py-1 text-xs text-red-400 transition hover:bg-red-400/10"
                    >
                      ✕
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Grafik pengeluaran mingguan */}
        <div className="rounded-2xl border border-white/10 bg-[#151923] p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Pengeluaran 7 Hari Terakhir</h3>
              <p className="mt-1 text-xs text-gray-500">Total: {formatRupiah(weekExpenseTotal)}</p>
            </div>
            <span className="text-xl">📉</span>
          </div>

          <div className="mt-6 flex items-end justify-between gap-2">
            {financeWeek.map((day) => (
              <div key={day.key} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-20 w-full items-end overflow-hidden rounded-md bg-white/5">
                  <div
                    className="w-full rounded-md bg-red-400 transition-all duration-500"
                    style={{ height: `${Math.round((day.expense / maxWeekExpense) * 100)}%` }}
                    title={formatRupiah(day.expense)}
                  />
                </div>
                <span className="text-[10px] text-gray-500">{day.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ================= RENDER: SCHEDULE =================
  function renderSchedulePage() {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#151923] p-5">
            <p className="text-xs text-gray-400">Progres Hari Ini</p>
            <h3 className="mt-3 text-2xl font-bold text-cyan-400">{scheduleProgress}%</h3>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-cyan-400 transition-all duration-500"
                style={{ width: `${scheduleProgress}%` }}
              />
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#151923] p-5">
            <p className="text-xs text-gray-400">Aktivitas Selesai</p>
            <h3 className="mt-3 text-2xl font-bold text-cyan-400">
              {scheduleDone}/{schedule.length}
            </h3>
            <p className="mt-3 text-xs text-gray-500">aktivitas terlaksana</p>
          </div>
          <div className="col-span-2 rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-5 xl:col-span-1">
            <p className="text-xs text-gray-400">⏭️ Aktivitas Berikutnya</p>
            <h3 className="mt-3 text-lg font-bold text-cyan-400">
              {nextActivity ? `${nextActivity.time} · ${nextActivity.title}` : "Semua selesai! 🎉"}
            </h3>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          {/* Form tambah jadwal */}
          <div className="rounded-2xl border border-white/10 bg-[#151923] p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Tambah Jadwal</h3>
                <p className="mt-1 text-xs text-gray-500">Atur ritme harianmu.</p>
              </div>
              <span className="text-2xl">🗓️</span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                addScheduleItem();
              }}
              className="space-y-3"
            >
              <input
                type="time"
                value={schedTime}
                onChange={(e) => setSchedTime(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#1b202b] px-4 py-3 text-sm outline-none focus:border-cyan-400"
              />
              <input
                type="text"
                value={schedTitle}
                onChange={(e) => setSchedTitle(e.target.value)}
                placeholder="Nama aktivitas..."
                className="w-full rounded-xl border border-white/10 bg-[#1b202b] px-4 py-3 text-sm outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-black transition hover:bg-cyan-300"
              >
                + Tambah Jadwal
              </button>
            </form>

            <p className="mt-5 text-xs leading-5 text-gray-500">
              Jadwal di-reset otomatis setiap pergantian hari, jadi fokusmu selalu pada hari ini.
            </p>
          </div>

          {/* Timeline hari ini */}
          <div className="rounded-2xl border border-white/10 bg-[#151923] p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Timeline Hari Ini</h3>
                <p className="mt-1 text-xs text-gray-500">{today || todayKey}</p>
              </div>
              <span className="text-2xl">⏱️</span>
            </div>

            <div className="space-y-3">
              {sortedSchedule.length === 0 ? (
                <p className="rounded-xl bg-[#1b202b] p-5 text-center text-sm text-gray-500">
                  Belum ada jadwal. Tambahkan aktivitas pertamamu!
                </p>
              ) : (
                sortedSchedule.map((item) => {
                  const isNext = nextActivity?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center gap-3 rounded-xl border p-4 transition ${
                        item.done
                          ? "border-white/5 bg-white/5 opacity-60"
                          : isNext
                            ? "border-cyan-400/40 bg-cyan-400/10"
                            : "border-white/5 bg-[#1b202b] hover:border-white/20"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleScheduleItem(item.id)}
                        className={`w-16 shrink-0 rounded-lg px-2 py-2 text-center text-sm font-bold ${
                          item.done
                            ? "bg-cyan-400 text-black"
                            : isNext
                              ? "bg-cyan-400/20 text-cyan-400"
                              : "bg-white/10 text-gray-300"
                        }`}
                      >
                        {item.time}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleScheduleItem(item.id)}
                        className={`min-w-0 flex-1 truncate text-left text-sm ${
                          item.done ? "text-gray-500 line-through" : "text-gray-200"
                        }`}
                      >
                        {item.title}
                      </button>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${
                          item.done
                            ? "border-cyan-400 bg-cyan-400 text-black"
                            : "border-gray-600 text-transparent"
                        }`}
                      >
                        ✓
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteScheduleItem(item.id)}
                        className="shrink-0 rounded-lg px-2 py-1 text-xs text-red-400 transition hover:bg-red-400/10"
                      >
                        ✕
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= RENDER: INTELLIGENCE =================
  function renderIntelligencePage() {
    const weekAvg = Math.round(
      studyWeek.reduce((sum, d) => sum + d.minutes, 0) / studyWeek.length
    );

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[
            { label: "Belajar Hari Ini", value: `${todayStudyMinutes} mnt`, icon: "🧠" },
            { label: "Total Belajar", value: `${totalStudyMinutes} mnt`, icon: "📚" },
            { label: "Total Sesi", value: `${studyLog.length}`, icon: "▤" },
            { label: "Rata-rata / Hari", value: `${weekAvg} mnt`, icon: "📊" },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-white/10 bg-[#151923] p-5">
              <p className="text-xs text-gray-400">{s.label}</p>
              <h3 className="mt-3 text-2xl font-bold text-cyan-400">
                <span className="mr-2">{s.icon}</span>
                {s.value}
              </h3>
            </div>
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          {/* Form catat belajar */}
          <div className="rounded-2xl border border-white/10 bg-[#151923] p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Catat Sesi Belajar</h3>
                <p className="mt-1 text-xs text-gray-500">
                  Setiap menit belajar adalah investasi untuk otakmu.
                </p>
              </div>
              <span className="text-2xl">📖</span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                addStudyLog();
              }}
              className="space-y-3"
            >
              <input
                type="text"
                value={studySubject}
                onChange={(e) => setStudySubject(e.target.value)}
                placeholder="Materi / subjek yang dipelajari..."
                className="w-full rounded-xl border border-white/10 bg-[#1b202b] px-4 py-3 text-sm outline-none focus:border-cyan-400"
              />
              <input
                type="number"
                min="1"
                value={studyMinutes}
                onChange={(e) => setStudyMinutes(e.target.value)}
                placeholder="Durasi (menit)..."
                className="w-full rounded-xl border border-white/10 bg-[#1b202b] px-4 py-3 text-sm outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-black transition hover:bg-cyan-300"
              >
                + Catat Belajar
              </button>
            </form>
          </div>

          {/* Riwayat belajar */}
          <div className="rounded-2xl border border-white/10 bg-[#151923] p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Riwayat Belajar</h3>
                <p className="mt-1 text-xs text-gray-500">{studyLog.length} sesi tercatat.</p>
              </div>
              <span className="text-2xl">🗂️</span>
            </div>

            <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
              {studyLog.length === 0 ? (
                <p className="rounded-xl bg-[#1b202b] p-5 text-center text-sm text-gray-500">
                  Belum ada sesi belajar. Catat sesi pertamamu!
                </p>
              ) : (
                studyLog.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center gap-3 rounded-xl border border-white/5 bg-[#1b202b] p-4"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan-400/10 text-cyan-400">
                      🧠
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{s.subject}</p>
                      <p className="mt-1 text-xs text-gray-500">{s.date}</p>
                    </div>
                    <p className="shrink-0 text-sm font-bold text-cyan-400">{s.minutes} mnt</p>
                    <button
                      type="button"
                      onClick={() => deleteStudyLog(s.id)}
                      className="shrink-0 rounded-lg px-2 py-1 text-xs text-red-400 transition hover:bg-red-400/10"
                    >
                      ✕
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Grafik mingguan */}
        <div className="rounded-2xl border border-white/10 bg-[#151923] p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Menit Belajar per Hari (7 hari)</h3>
            <span className="text-xl">📈</span>
          </div>
          <div className="mt-6 space-y-3">
            {studyWeek.map((day) => (
              <div key={day.key}>
                <div className="mb-1 flex justify-between text-xs text-gray-500">
                  <span>{day.label}</span>
                  <span>{day.minutes} mnt</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/5">
                  <div
                    className="h-full rounded-full bg-cyan-400 transition-all duration-500"
                    style={{ width: `${Math.round((day.minutes / maxStudyMinutes) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ================= RENDER HALAMAN =================
  function renderDashboard() {
    return (
      <>
        {renderStatCards()}
        {renderDailyPerformance()}
        {renderAchievements()}
        <div className="grid gap-6 xl:grid-cols-2">
          {renderHabitCard()}
          {renderMissionCard()}
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {renderFitnessCard()}
          {renderWeeklyChart()}
        </div>
      </>
    );
  }

  function renderHabitPage() {
    const bestDay = weekData.reduce((a, b) => (b.pct > a.pct ? b : a), weekData[0]);
    return (
      <>
        <div className="mb-6 grid grid-cols-2 gap-4">
          <div className="rounded-2xl border border-white/10 bg-[#151923] p-5">
            <p className="text-xs text-gray-400">🔥 Streak saat ini</p>
            <p className="mt-2 text-2xl font-bold text-orange-400">{currentStreak} hari</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#151923] p-5">
            <p className="text-xs text-gray-400">⚡ Total XP</p>
            <p className="mt-2 text-2xl font-bold text-cyan-400">
              {totalXP} XP · Level {currentLevel}
            </p>
          </div>
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          {renderHabitCard()}
          <div className="rounded-2xl border border-white/10 bg-[#151923] p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Habit Insight</h3>
              <span className="text-xl">🧭</span>
            </div>
            <div className="mt-5 space-y-4">
              <div className="rounded-xl bg-[#1b202b] p-4">
                <p className="text-xs text-gray-500">Hari terbaik minggu ini</p>
                <p className="mt-1 text-2xl font-bold text-cyan-400">
                  {bestDay ? `${bestDay.label} · ${bestDay.pct}%` : "-"}
                </p>
              </div>
              <div className="rounded-xl bg-[#1b202b] p-4">
                <p className="text-xs text-gray-500">Habit aktif</p>
                <p className="mt-1 text-2xl font-bold text-cyan-400">{habitList.length}</p>
              </div>
              <div className="rounded-xl bg-[#1b202b] p-4">
                <p className="text-xs text-gray-500">Total habit selesai (semua waktu)</p>
                <p className="mt-1 text-2xl font-bold text-cyan-400">{habitEntries}</p>
              </div>
            </div>
          </div>
        </div>
        {renderAchievements()}
      </>
    );
  }

  function renderStatisticsPage() {
    const totalDays = Object.keys(dayStats).length;
    const avg =
      totalDays > 0
        ? Math.round(
            Object.values(dayStats).reduce(
              (sum, r) =>
                sum +
                (r.habitTotal + r.missionTotal > 0
                  ? ((r.habits + r.missions) / (r.habitTotal + r.missionTotal)) * 100
                  : 0),
              0
            ) / totalDays
          )
        : 0;

    return (
      <>
        <div className="mb-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[
            { label: "Rata-rata progres", value: `${avg}%` },
            { label: "Hari tercatat", value: `${totalDays}` },
            { label: "Streak", value: `${currentStreak} 🔥` },
            { label: "Total XP", value: `${totalXP}` },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-white/10 bg-[#151923] p-5">
              <p className="text-xs text-gray-400">{s.label}</p>
              <h3 className="mt-3 text-2xl font-bold text-cyan-400">{s.value}</h3>
            </div>
          ))}
        </div>
        {renderWeeklyChart()}
      </>
    );
  }

  function renderJournalPage() {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#151923] p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Journal Hari Ini</h3>
            <p className="mt-1 text-xs text-gray-500">
              Tulis refleksi harianmu. Tersimpan otomatis.
            </p>
          </div>
          <span className="text-2xl">✎</span>
        </div>
        <textarea
          value={todayJournal}
          onChange={(e) => updateJournal(e.target.value)}
          rows={12}
          placeholder="Hari ini aku merasa... / Hal yang aku syukuri... / Fokus besok..."
          className="w-full rounded-xl border border-white/10 bg-[#1b202b] px-4 py-3 text-sm leading-6 outline-none focus:border-cyan-400"
        />
        <p className="mt-3 text-xs text-gray-500">
          {todayJournal.length} karakter · entri untuk {today || todayKey}
        </p>
      </div>
    );
  }

  function renderFitnessPage() {
    return (
      <div className="grid gap-6 md:grid-cols-2">
        {renderFitnessCard()}
        <div className="rounded-2xl border border-white/10 bg-[#151923] p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Menit per Hari (7 hari)</h3>
            <span className="text-xl">📊</span>
          </div>
          <div className="mt-6 space-y-3">
            {weekData.map((day) => {
              const mins = dayStats[day.key]?.fitness ?? 0;
              const pct = Math.min(100, Math.round((mins / FITNESS_TARGET) * 100));
              return (
                <div key={day.key}>
                  <div className="mb-1 flex justify-between text-xs text-gray-500">
                    <span>{day.label}</span>
                    <span>{mins} mnt</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/5">
                    <div className="h-full rounded-full bg-cyan-400" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  function renderPage() {
    switch (activePage) {
      case "Dashboard":
        return renderDashboard();
      case "Daily Missions":
        return (
          <div className="mx-auto max-w-2xl">
            {renderMissionCard()}
            {renderDailyPerformance()}
          </div>
        );
      case "Habit Tracker":
        return renderHabitPage();
      case "Fitness":
        return renderFitnessPage();
      case "Statistics":
        return renderStatisticsPage();
      case "Journal":
        return renderJournalPage();
      case "Intelligence":
        return renderIntelligencePage();
      case "Finance":
        return renderFinancePage();
      case "Schedule":
        return renderSchedulePage();
      default:
        return renderDashboard();
    }
  }

  // ================= RENDER UTAMA =================
  return (
    <main className="min-h-screen bg-[#0b0d12] text-white">
      <div className="flex min-h-screen">
        {/* SIDEBAR */}
        <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-[#10131a] p-6 lg:flex lg:flex-col">
          <div className="mb-12">
            <h1 className="text-2xl font-bold tracking-[0.18em]">
              LIFE<span className="text-cyan-400">OS</span>
            </h1>
            <p className="mt-2 text-xs tracking-widest text-gray-500">PERSONAL LIFE SYSTEM</p>
          </div>

          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-gray-500">
            Workspace
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => (
              <button
                key={item.name}
                onClick={() => changePage(item.name)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${
                  activePage === item.name
                    ? "bg-cyan-400/10 text-cyan-400"
                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                {item.name}
              </button>
            ))}
          </nav>

          <div className="mt-auto rounded-2xl border border-white/10 bg-[#191e29] p-4">
            <p className="text-sm font-semibold">Stay Consistent.</p>
            <p className="mt-2 text-xs leading-5 text-gray-400">
              Small progress every day leads to big results.
            </p>
            <div className="mt-4 h-1.5 rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-cyan-400 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-gray-500">Daily progress: {progress}%</p>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <section className="min-w-0 flex-1 p-5 md:p-8 lg:p-10">
          {/* HEADER */}
          <header className="mb-9 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-gray-500">{today || "Loading date..."}</p>
              <h2 className="mt-2 text-2xl font-bold md:text-3xl">
                Welcome back! <span className="text-cyan-400">👋</span>
              </h2>
              <p className="mt-2 text-sm text-gray-400">
                Make today count. Build a better version of yourself.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#151923] px-4 py-3">
              <p className="text-xs text-gray-500">YOUR STATUS</p>
              <p className="mt-1 font-semibold text-cyan-400">
                {currentStreak > 0 ? `🔥 ${currentStreak} Day Streak` : "Discipline Builder"}
              </p>
            </div>
          </header>

          {/* NAVIGASI MOBILE */}
          <nav className="mb-8 flex gap-2 overflow-x-auto pb-2 lg:hidden">
            {navigation.map((item) => (
              <button
                key={item.name}
                onClick={() => changePage(item.name)}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm transition ${
                  activePage === item.name
                    ? "bg-cyan-400/10 text-cyan-400"
                    : "bg-white/5 text-gray-400"
                }`}
              >
                <span>{item.icon}</span>
                {item.name}
              </button>
            ))}
          </nav>

          {/* KONTEN HALAMAN */}
          {renderPage()}

          {/* FOOTER */}
          <footer className="mt-10 border-t border-white/10 py-6 text-center">
            <p className="text-xs tracking-widest text-gray-600">
              LIFE OS · BUILD YOUR BETTER SELF
            </p>
          </footer>
        </section>
      </div>
    </main>
  );
}
