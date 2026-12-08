import { useEffect, useMemo, useRef, useState } from "react";

type Category = "Everyday" | "School" | "Work" | "Miscellaneous";
type Priority = 1 | 2 | 3;

type Task = {
  id: number;
  title: string;
  category: Category;
  minutes: number;
  priority: Priority;
  queued?: boolean;
  complete?: boolean;
  breakMinutes?: number;
  focusInterval?: number;
  focusBreakMinutes?: number;
  remainingSeconds?: number;
  completedOn?: string;
};

const categories: Record<Category, { color: string; soft: string }> = {
  Everyday: { color: "#2bbb78", soft: "#e9f8f1" },
  School: { color: "#ffd238", soft: "#fff8dc" },
  Work: { color: "#5055bd", soft: "#eeeefd" },
  Miscellaneous: { color: "#c51b70", soft: "#fdebf3" },
};

const startingTasks: Task[] = [
  { id: 1, title: "Read chapter 8", category: "School", minutes: 25, priority: 3, queued: true },
  { id: 2, title: "Review biology cards", category: "School", minutes: 15, priority: 2, queued: true },
  { id: 3, title: "Reply to my manager", category: "Work", minutes: 5, priority: 2 },
  { id: 4, title: "Submit shift availability", category: "Work", minutes: 10, priority: 3 },
  { id: 5, title: "Do the dishes", category: "Everyday", minutes: 8, priority: 1 },
  { id: 6, title: "Pack tomorrow’s bag", category: "Everyday", minutes: 5, priority: 1 },
  { id: 7, title: "Text Maya back", category: "Miscellaneous", minutes: 5, priority: 1 },
];

const badgeOptions = [
  { title: "First Finish", description: "Complete your first task", kind: "check", metric: "completed", target: 1, colors: ["#ffd238", "#c51b70", "#5055bd"] },
  { title: "Double Done", description: "Complete two tasks", kind: "number-2", metric: "completed", target: 2, colors: ["#2bbb78", "#5055bd", "#ffd238"] },
  { title: "Playlist Pro", description: "Complete three playlist tasks", kind: "playlist", metric: "playlist", target: 3, colors: ["#5055bd", "#ffd238", "#c51b70"] },
  { title: "Quick Win", description: "Complete three tasks in 5 minutes or less", kind: "bolt", metric: "quick", target: 3, colors: ["#ffd238", "#5055bd", "#2bbb78"] },
  { title: "Five Finished", description: "Complete five tasks", kind: "number-5", metric: "completed", target: 5, colors: ["#c51b70", "#ffd238", "#5055bd"] },
  { title: "Focus Star", description: "Complete three 45+ minute tasks", kind: "star", metric: "long", target: 3, colors: ["#5055bd", "#ffd238", "#c51b70"] },
  { title: "Ten Tasks", description: "Complete ten tasks", kind: "number-10", metric: "completed", target: 10, colors: ["#ffd238", "#2bbb78", "#c51b70"] },
  { title: "Book It", description: "Complete five school tasks", kind: "book", metric: "school", target: 5, colors: ["#2bbb78", "#c51b70", "#ffd238"] },
  { title: "Seven-Day Spark", description: "Complete tasks on 7 different days", kind: "flame", metric: "days", target: 7, colors: ["#c51b70", "#ffd238", "#5055bd"] },
  { title: "Quarter Century", description: "Complete 25 tasks", kind: "number-25", metric: "completed", target: 25, colors: ["#c51b70", "#5055bd", "#ffd238"] },
  { title: "Priority Royalty", description: "Complete five high-priority tasks", kind: "crown", metric: "priority", target: 5, colors: ["#ffd238", "#c51b70", "#2bbb78"] },
  { title: "Fifty Finishes", description: "Complete 50 tasks", kind: "number-50", metric: "completed", target: 50, colors: ["#2bbb78", "#ffd238", "#5055bd"] },
  { title: "Playlist Finisher", description: "Complete ten playlist tasks", kind: "flag", metric: "playlist", target: 10, colors: ["#5055bd", "#2bbb78", "#ffd238"] },
  { title: "Century Club", description: "Complete 100 tasks", kind: "number-100", metric: "completed", target: 100, colors: ["#5055bd", "#2bbb78", "#c51b70"] },
];

function badgeProgress(badge: (typeof badgeOptions)[number], tasks: Task[]) {
  const finished = tasks.filter((task) => task.complete);
  if (badge.metric === "playlist") return finished.filter((task) => task.queued).length;
  if (badge.metric === "quick") return finished.filter((task) => task.minutes <= 5).length;
  if (badge.metric === "long") return finished.filter((task) => task.minutes >= 45).length;
  if (badge.metric === "school") return finished.filter((task) => task.category === "School").length;
  if (badge.metric === "days") return new Set(finished.map((task) => task.completedOn).filter(Boolean)).size;
  if (badge.metric === "priority") return finished.filter((task) => task.priority === 3).length;
  return finished.length;
}

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (!hours) return `${remainder} min`;
  if (!remainder) return `${hours} hr`;
  return `${hours} hr ${remainder} min`;
}

function getNextQueuedTask(tasks: Task[], currentId: number) {
  const playlist = tasks.filter((task) => task.queued && !task.complete);
  const currentIndex = playlist.findIndex((task) => task.id === currentId);
  return currentIndex >= 0 ? playlist[currentIndex + 1] : undefined;
}

function AppIcon({ name }: { name: "check" | "clock" | "shield" }) {
  if (name === "check") {
    return <svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="11.5" /><path d="m8.5 14.5 3.6 3.6 7.7-8.2" /></svg>;
  }
  if (name === "clock") {
    return <svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="11.5" /><path d="M14 7.5v7h6" /></svg>;
  }
  return <svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 2.5 23 6v7.1c0 6.1-3.8 9.9-9 12.4-5.2-2.5-9-6.3-9-12.4V6l9-3.5Z" /></svg>;
}

function QueueIcon({ queued }: { queued: boolean }) {
  return <svg viewBox="0 0 28 28" aria-hidden="true">
    <path d="M4 7h13M4 13h10M4 19h8" />
    {queued ? <path d="m16 18 3 3 5-7" /> : <path d="M20 10v10M15 15h10" />}
  </svg>;
}

function FocusMark() {
  return <svg className="focus-mark" viewBox="0 0 64 64" aria-hidden="true">
    <path className="focus-check" d="m15 34 11 11 25-29" />
  </svg>;
}

function BadgeGlyph({ kind, color }: { kind: string; color: string }) {
  if (kind.startsWith("number-")) {
    const value = kind.replace("number-", "");
    return <svg className={`badge-glyph number-glyph digits-${value.length}`} viewBox="0 0 60 60" aria-hidden="true" style={{ color }}><text x="30" y="41" textAnchor="middle">{value}</text></svg>;
  }
  const glyph = kind === "check" ? <path d="m8 31 13 13L52 13l-7-6-25 27-6-7-6 4Z" />
    : kind === "playlist" ? <><path d="M10 12h40v37H10z" fill="none" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" /><path d="m17 24 5 5 9-10M17 39h25" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></>
      : kind === "bolt" ? <path d="M34 3 10 34h17l-2 23 25-34H33l1-20Z" />
        : kind === "star" ? <path d="m30 3 8 18 19 2-14 13 4 20-17-10-17 10 4-20L3 23l19-2 8-18Z" />
          : kind === "book" ? <path d="M7 9c10-3 18-1 23 5 5-6 13-8 23-5v40c-10-3-18-1-23 6-5-7-13-9-23-6V9Zm20 12c-4-4-9-5-14-5v27c5 0 10 1 14 5V21Zm6 0v27c4-4 9-5 14-5V16c-5 0-10 1-14 5Z" />
            : kind === "flame" ? <path d="M31 3c4 13-6 16 0 25 4-6 9-8 12-16 8 9 12 18 9 28-3 11-12 17-22 17S10 50 8 40c-3-13 6-24 15-32-1 10 2 13 8 17-2-8 3-13 0-22Zm-1 35c-5 5-7 9-4 13 3 4 10 3 12-2 2-4-1-8-4-11 0 5-3 6-4 0Z" />
              : kind === "crown" ? <path d="m5 17 13 10L30 8l12 19 13-10-6 32H11L5 17Zm9 39h32v-6H14v6Z" />
                : <path d="M10 4h7v52h-7V4Zm8 4h35L43 21l10 13H18V8Z" />;
  return <svg className="badge-glyph" viewBox="0 0 60 60" aria-hidden="true" style={{ color }} fill="currentColor">{glyph}</svg>;
}

function BadgeShield({ colors, kind, locked = false }: { colors: string[]; kind: string; locked?: boolean }) {
  return <div className={`badge-shield ${locked ? "locked" : ""}`}>
    <svg className="badge-frame" viewBox="0 0 100 116" aria-hidden="true">
      <path d="M50 6 91 22v31c0 27-17 44-41 56C26 97 9 80 9 53V22L50 6Z" fill={colors[0]} stroke={colors[2]} strokeWidth="6" />
    </svg>
    <BadgeGlyph kind={kind} color={colors[1]} />
  </div>;
}

export default function App() {
  const [tasks, setTasks] = useState(startingTasks);
  const [sort, setSort] = useState<"category" | "priority">("category");
  const [view, setView] = useState<"tasks" | "timer" | "collection">("tasks");
  const [activeId, setActiveId] = useState(1);
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [breakMode, setBreakMode] = useState(false);
  const [breakKind, setBreakKind] = useState<"between" | "focus" | null>(null);
  const [resumeTaskSeconds, setResumeTaskSeconds] = useState<number | null>(null);
  const [playlistMode, setPlaylistMode] = useState(false);
  const [pendingNextId, setPendingNextId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [showBreaks, setShowBreaks] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [badgeUnlock, setBadgeUnlock] = useState<string | null>(null);
  const [newTaskHours, setNewTaskHours] = useState(0);
  const [newTaskMinutePart, setNewTaskMinutePart] = useState(15);
  const [newTaskBreaks, setNewTaskBreaks] = useState(false);
  const [newFocusInterval, setNewFocusInterval] = useState(30);
  const [newFocusBreakMinutes, setNewFocusBreakMinutes] = useState(5);
  const hoursDialRef = useRef<HTMLDivElement>(null);
  const minutesDialRef = useRef<HTMLDivElement>(null);
  const focusIntervalDialRef = useRef<HTMLDivElement>(null);
  const focusBreakDialRef = useRef<HTMLDivElement>(null);
  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);

  const activeTask = tasks.find((task) => task.id === activeId) ?? tasks[0];
  const queued = tasks.filter((task) => task.queued && !task.complete);
  const completed = tasks.filter((task) => task.complete).length;
  const playlistFocusMinutes = queued.reduce((sum, task) => sum + task.minutes, 0);
  const playlistBreakMinutes = queued.slice(0, -1).reduce((sum, task) => sum + (task.breakMinutes ?? 0), 0);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSeconds((current) => {
        if (current > 1) {
          if (!breakMode) {
            const nextSecond = current - 1;
            const focusIntervalSeconds = (activeTask.focusInterval ?? 0) * 60;
            if (activeTask.focusBreakMinutes && focusIntervalSeconds && nextSecond > 0 && nextSecond % focusIntervalSeconds === 0) {
              setResumeTaskSeconds(nextSecond);
              setBreakMode(true);
              setBreakKind("focus");
              setNotice(`Time for a ${activeTask.focusBreakMinutes} minute break.`);
              return activeTask.focusBreakMinutes * 60;
            }
          }
          return current - 1;
        }
        if (breakMode) {
          if (breakKind === "focus" && resumeTaskSeconds !== null) {
            setBreakMode(false);
            setBreakKind(null);
            setResumeTaskSeconds(null);
            setNotice(`Back to ${activeTask.title}`);
            return resumeTaskSeconds;
          }
          const next = tasks.find((task) => task.id === pendingNextId && !task.complete);
          if (next) {
            setActiveId(next.id);
            setBreakMode(false);
            setBreakKind(null);
            setPendingNextId(null);
            setNotice(`Now playing: ${next.title}`);
            return next.remainingSeconds ?? next.minutes * 60;
          }
          setRunning(false);
          setBreakMode(false);
          setBreakKind(null);
          setNotice("Break finished. Pick what feels right next.");
          return activeTask.minutes * 60;
        }
        const next = playlistMode ? getNextQueuedTask(tasks, activeTask.id) : undefined;
        setTasks((currentTasks) => currentTasks.map((task) => task.id === activeTask.id ? { ...task, complete: true, completedOn: new Date().toISOString().slice(0, 10) } : task));
        celebrateCompletion(activeTask);
        const breakMinutes = activeTask.breakMinutes ?? 0;
        setNotice(next ? `Task complete! ${breakMinutes ? `A ${breakMinutes} minute break starts next.` : "Starting the next task."}` : "Playlist complete. Badge unlocked!");
        if (next) {
          if (breakMinutes === 0) {
            setActiveId(next.id);
            return next.remainingSeconds ?? next.minutes * 60;
          }
          setPendingNextId(next.id);
          setBreakMode(true);
          setBreakKind("between");
          return breakMinutes * 60;
        }
        setRunning(false);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, breakMode, breakKind, resumeTaskSeconds, playlistMode, activeTask, pendingNextId, tasks]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 2800);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (!showAdd) return;
    if (hoursDialRef.current) hoursDialRef.current.scrollTop = newTaskHours * 40;
    if (minutesDialRef.current) minutesDialRef.current.scrollTop = newTaskMinutePart * 40;
  }, [showAdd]);

  useEffect(() => {
    if (!showAdd || !newTaskBreaks) return;
    if (focusIntervalDialRef.current) focusIntervalDialRef.current.scrollTop = (newFocusInterval - 1) * 36;
    if (focusBreakDialRef.current) focusBreakDialRef.current.scrollTop = (newFocusBreakMinutes - 1) * 36;
  }, [showAdd, newTaskBreaks]);

  function openTimer(task: Task, asPlaylist = false) {
    setActiveId(task.id);
    setSeconds(task.remainingSeconds ?? task.minutes * 60);
    setBreakMode(false);
    setBreakKind(null);
    setResumeTaskSeconds(null);
    setPendingNextId(null);
    setPlaylistMode(asPlaylist);
    setRunning(true);
    setView("timer");
  }

  function toggleQueue(id: number) {
    const task = tasks.find((item) => item.id === id);
    setTasks((current) => current.map((item) => item.id === id ? { ...item, queued: !item.queued } : item));
    setNotice(task?.queued ? "Removed from your playlist." : "Added to your if-I-have-time playlist.");
  }

  function openNewTask() {
    setEditingTask(null);
    setNewTaskHours(0);
    setNewTaskMinutePart(15);
    setNewTaskBreaks(false);
    setNewFocusInterval(30);
    setNewFocusBreakMinutes(5);
    setShowAdd(true);
  }

  function openEditTask(task: Task) {
    setEditingTask(task);
    setNewTaskHours(Math.floor(task.minutes / 60));
    setNewTaskMinutePart(task.minutes % 60);
    setNewTaskBreaks(Boolean(task.focusInterval && task.focusBreakMinutes));
    setNewFocusInterval(task.focusInterval ?? 30);
    setNewFocusBreakMinutes(task.focusBreakMinutes ?? 5);
    setShowAdd(true);
  }

  function finishTask(id: number) {
    const task = tasks.find((item) => item.id === id);
    if (!task || task.complete) return;
    setTasks((current) => current.map((item) => item.id === id ? { ...item, complete: true, completedOn: new Date().toISOString().slice(0, 10) } : item));
    celebrateCompletion(task);
    setNotice("Task complete. Badge progress updated!");
  }

  function completeAndContinue() {
    const next = playlistMode ? getNextQueuedTask(tasks, activeTask.id) : undefined;
    setTasks((current) => current.map((task) => task.id === activeTask.id ? { ...task, complete: true, completedOn: new Date().toISOString().slice(0, 10) } : task));
    celebrateCompletion(activeTask);
    if (next) {
      const breakMinutes = activeTask.breakMinutes ?? 0;
      if (breakMinutes === 0) {
        setActiveId(next.id);
        setSeconds(next.remainingSeconds ?? next.minutes * 60);
        setNotice(`Task complete! Now playing: ${next.title}`);
        return;
      }
      setPendingNextId(next.id);
      setBreakMode(true);
      setBreakKind("between");
      setSeconds(breakMinutes * 60);
      setRunning(true);
      setNotice(`Task complete! Your ${breakMinutes} minute break has started.`);
    } else {
      setSeconds(0);
      setRunning(false);
      setNotice("Playlist complete. First Finish trophy earned!");
    }
  }

  function closeCurrentTask() {
    if (breakMode) {
      if (playlistMode && pendingNextId) {
        skipBreak();
        return;
      }
      setRunning(false);
      setBreakMode(false);
      setBreakKind(null);
      setView("tasks");
      return;
    }
    setTasks((current) => current.map((task) => task.id === activeTask.id ? { ...task, remainingSeconds: seconds } : task));
    const next = playlistMode ? getNextQueuedTask(tasks, activeTask.id) : undefined;
    if (next) {
      setActiveId(next.id);
      setSeconds(next.remainingSeconds ?? next.minutes * 60);
      setBreakMode(false);
      setBreakKind(null);
      setResumeTaskSeconds(null);
      setPendingNextId(null);
      setRunning(true);
      setNotice(`${activeTask.title} saved for later. Starting ${next.title}.`);
      return;
    }
    setRunning(false);
    setBreakMode(false);
    setBreakKind(null);
    setResumeTaskSeconds(null);
    setPendingNextId(null);
    setPlaylistMode(false);
    setView("tasks");
    setNotice(`${activeTask.title} saved for later.`);
  }

  function skipBreak() {
    if (breakKind === "focus" && resumeTaskSeconds !== null) {
      setSeconds(resumeTaskSeconds);
      setResumeTaskSeconds(null);
      setBreakMode(false);
      setBreakKind(null);
      setRunning(true);
      setNotice(`Back to ${activeTask.title}`);
      return;
    }
    const next = tasks.find((task) => task.id === pendingNextId);
    if (!next) {
      setView("tasks");
      return;
    }
    setActiveId(next.id);
    setSeconds(next.remainingSeconds ?? next.minutes * 60);
    setBreakMode(false);
    setBreakKind(null);
    setPendingNextId(null);
    setRunning(true);
    setNotice(`Now playing: ${next.title}`);
  }

  function saveTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const category = String(form.get("category")) as Category;
    const minutes = Number(form.get("minutes"));
    const priority = Number(form.get("priority")) as Priority;
    const queued = form.get("queued") === "on";
    const focusInterval = newTaskBreaks ? Number(form.get("focusInterval")) : undefined;
    const focusBreakMinutes = newTaskBreaks ? Number(form.get("focusBreakMinutes")) : undefined;
    if (!title) return;
    if (editingTask) {
      setTasks((current) => current.map((task) => task.id === editingTask.id ? {
        ...task,
        title,
        category,
        minutes,
        priority,
        queued,
        focusInterval,
        focusBreakMinutes,
        remainingSeconds: task.minutes === minutes ? task.remainingSeconds : undefined,
      } : task));
    } else {
      setTasks((current) => [
        ...current,
        { id: Date.now(), title, category, minutes, priority, queued, focusInterval, focusBreakMinutes },
      ]);
    }
    setShowAdd(false);
    setNewTaskHours(0);
    setNewTaskMinutePart(15);
    setNewTaskBreaks(false);
    setNewFocusInterval(30);
    setNewFocusBreakMinutes(5);
    setNotice(editingTask ? `${title} updated.` : `${title} added to your day.`);
    setEditingTask(null);
  }

  function setTaskBreak(id: number, breakMinutes: number) {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, breakMinutes } : task));
  }

  function moveQueuedTaskTo(id: number, targetId: number) {
    setTasks((current) => {
      const queueIndexes = current.map((task, index) => task.queued && !task.complete ? index : -1).filter((index) => index >= 0);
      const queuePosition = queueIndexes.findIndex((index) => current[index].id === id);
      const targetPosition = queueIndexes.findIndex((index) => current[index].id === targetId);
      if (queuePosition < 0 || targetPosition < 0 || queuePosition === targetPosition) return current;
      const orderedTasks = queueIndexes.map((index) => current[index]);
      const [moved] = orderedTasks.splice(queuePosition, 1);
      orderedTasks.splice(targetPosition, 0, moved);
      const updated = [...current];
      queueIndexes.forEach((index, position) => { updated[index] = orderedTasks[position]; });
      return updated;
    });
  }

  function celebrateCompletion(completedTask: Task) {
    setCelebrating(true);
    window.setTimeout(() => setCelebrating(false), 2400);
    const completedOn = new Date().toISOString().slice(0, 10);
    const updatedTasks = tasks.map((task) => task.id === completedTask.id ? { ...task, complete: true, completedOn } : task);
    const earnedBadge = badgeOptions.find((badge) => badgeProgress(badge, tasks) < badge.target && badgeProgress(badge, updatedTasks) >= badge.target)?.title ?? null;
    if (earnedBadge) {
      setBadgeUnlock(earnedBadge);
      window.setTimeout(() => setBadgeUnlock(null), 3400);
    }
  }

  const groups = useMemo(() => {
    if (sort === "category") {
      return (Object.keys(categories) as Category[])
        .map((name) => ({ name, tasks: tasks.filter((task) => task.category === name && !task.complete) }))
        .filter((group) => group.tasks.length);
    }
    return [
      { name: "Do first", tasks: tasks.filter((task) => task.priority === 3 && !task.complete) },
      { name: "Do soon", tasks: tasks.filter((task) => task.priority === 2 && !task.complete) },
      { name: "If I have time", tasks: tasks.filter((task) => task.priority === 1 && !task.complete) },
    ].filter((group) => group.tasks.length);
  }, [sort, tasks]);

  return (
    <div className="page-shell">
      {notice && <div className="notice"><span>✦</span>{notice}</div>}
      {celebrating && <div className="confetti" aria-hidden="true">{Array.from({ length: 56 }, (_, index) => <i key={index} style={{
        left: `${(index * 47) % 100}%`,
        width: `${5 + (index % 5)}px`,
        height: `${7 + (index * 3) % 9}px`,
        animationDelay: `${(index % 11) * 0.045}s`,
        animationDuration: `${1.45 + (index % 8) * 0.11}s`,
        "--drift": `${((index * 83) % 180) - 90}px`,
        "--spin": `${360 + (index % 6) * 180}deg`,
      } as React.CSSProperties} />)}</div>}
      {badgeUnlock && <div className="badge-unlock" aria-live="polite">
        <div className="badge-earned-card">
          <div className="earned-shield"><BadgeShield colors={badgeOptions.find((badge) => badge.title === badgeUnlock)?.colors ?? ["#ffd238", "#c51b70", "#5055bd"]} kind={badgeOptions.find((badge) => badge.title === badgeUnlock)?.kind ?? "star"} /></div>
          <small>BADGE EARNED</small>
          <h2>{badgeUnlock}</h2>
          <p>{badgeOptions.find((badge) => badge.title === badgeUnlock)?.description}</p>
        </div>
      </div>}

      <aside className="desktop-side">
        <a className="logo" href="#" onClick={() => setView("tasks")}>Focus Timer</a>
        <p className="side-label">YOUR DAY</p>
        <button className={view === "tasks" ? "side-active" : ""} onClick={() => setView("tasks")}><span><AppIcon name="check" /></span> To Do</button>
        <button className={view === "timer" ? "side-active" : ""} onClick={() => setView("timer")}><span><AppIcon name="clock" /></span> Timer</button>
        <button className={view === "collection" ? "side-active" : ""} onClick={() => setView("collection")}><span><AppIcon name="shield" /></span> Badges</button>
        <div className="side-playlist">
          <span>PLAYLIST</span>
          <strong>{queued.length} tasks · {formatDuration(queued.reduce((sum, task) => sum + task.minutes, 0))}</strong>
          <div>{queued.slice(0, 4).map((task) => <i key={task.id} style={{ background: categories[task.category].color }} />)}</div>
          <button style={{ "--active-color": queued[0] ? categories[queued[0].category].color : "#252525" } as React.CSSProperties} onClick={() => queued[0] && openTimer(queued[0], true)}>Start playlist <b>▶</b></button>
        </div>
        <div className="profile"><div>AJ</div><span><strong>Alex Jordan</strong><small>{completed} tiny wins today</small></span><b>•••</b></div>
      </aside>

      <main className="app-main">
        {view === "tasks" && (
          <>
            <header className="day-header">
              <button aria-label="Previous day">‹</button>
              <div><h1>Today</h1></div>
              <button aria-label="Next day">›</button>
            </header>

            <section className="playlist-banner" role="button" tabIndex={0} onClick={() => queued.length && setShowBreaks(true)} onKeyDown={(event) => { if ((event.key === "Enter" || event.key === " ") && queued.length) setShowBreaks(true); }}>
              <FocusMark />
              <div><small>UP NEXT</small><strong>{queued.length ? `${queued.length} tasks in your playlist` : "Your playlist is clear"}</strong><span>{formatDuration(playlistFocusMinutes)} focus{playlistBreakMinutes > 0 ? ` · ${formatDuration(playlistBreakMinutes)} breaks` : ""}</span></div>
              <div className="playlist-actions">
                <button className="start-playlist" style={{ "--active-color": queued[0] ? categories[queued[0].category].color : "#252525" } as React.CSSProperties} onClick={(event) => { event.stopPropagation(); if (queued[0]) openTimer(queued[0], true); }} disabled={!queued.length}>Start <span>▶</span></button>
              </div>
            </section>

            <div className="list-toolbar">
              <div><h2>Things to do</h2><span>{tasks.filter((task) => !task.complete).length} left</span></div>
              <div className="segment">
                <button className={sort === "category" ? "selected" : ""} onClick={() => setSort("category")}>Category</button>
                <button className={sort === "priority" ? "selected" : ""} onClick={() => setSort("priority")}>Priority</button>
              </div>
            </div>

            <div className="groups">
              {groups.map((group) => (
                <section className="task-group" key={group.name}>
                  <div className="group-title"><h3>{group.name}</h3><span>{group.tasks.length}</span></div>
                  {group.tasks.map((task) => (
                    <div className="task-card" key={task.id} style={{ "--task-color": categories[task.category].color } as React.CSSProperties} onClick={() => openEditTask(task)}>
                      <button className="check" aria-label={`Complete ${task.title}`} onClick={(event) => { event.stopPropagation(); finishTask(task.id); }} />
                      <div className="task-info">
                        <strong><span className="priority">{"!".repeat(task.priority)}</span>{task.title}</strong>
                        <small>{task.remainingSeconds ? `${formatTime(task.remainingSeconds)} left` : formatDuration(task.minutes)} · {task.category}</small>
                      </div>
                      <button className={`queue-button ${task.queued ? "queued" : ""}`} onClick={(event) => { event.stopPropagation(); toggleQueue(task.id); }} aria-label={task.queued ? "Remove from playlist" : "Add to playlist"}>
                        <QueueIcon queued={Boolean(task.queued)} />
                      </button>
                      <button className="row-play" onClick={(event) => { event.stopPropagation(); openTimer(task); }} aria-label={`Start ${task.title}`}>▶</button>
                    </div>
                  ))}
                </section>
              ))}
            </div>

            <button className="floating-add" onClick={openNewTask} aria-label="Add a new task">+</button>
          </>
        )}

        {view === "timer" && (
          <section className="timer-view">
            <button className="back-button" onClick={() => setView("tasks")}>‹ <span>Back to today</span></button>
            <div key={`${activeId}-${breakMode ? breakKind : "task"}`} className="timer-card task-opening" style={{ "--active-color": breakMode ? categories.Everyday.color : categories[activeTask.category].color } as React.CSSProperties}>
              <button className="timer-close" onClick={closeCurrentTask} aria-label={playlistMode ? "Save for later and start next playlist item" : "Save task for later"}>×</button>
              <div className="timer-category" style={{ color: breakMode ? "#39b87f" : categories[activeTask.category].color }}>{breakMode ? "A SMALL RESET" : activeTask.category.toUpperCase()}</div>
              <h1>{breakMode ? "Take a break" : activeTask.title}</h1>
              <div className={`big-timer ${running ? "ticking" : ""}`}><strong>{formatTime(seconds)}</strong><span>{running ? "in progress" : breakMode ? "break ready" : "ready when you are"}</span></div>
              <p>{breakMode ? "Stretch, get some water, or just do nothing for a minute." : "You only need to begin. The timer will take care of the rest."}</p>
              <button className="primary-timer" onClick={() => setRunning((value) => !value)}>{running ? "Pause" : breakMode ? "Resume break" : "Start timer"} <span>{running ? "Ⅱ" : "▶"}</span></button>
              {!breakMode && <button className="text-action" onClick={completeAndContinue}>{playlistMode ? "Mark done & continue playlist" : "Mark task done"}</button>}
              {breakMode && <button className="text-action" onClick={skipBreak}>{breakKind === "focus" ? "Skip break & return to task" : "Skip break & start next task"}</button>}
            </div>
            <div className="next-list">
              <div className="next-heading"><small>COMING UP</small><button onClick={() => setShowBreaks(true)}>Review playlist</button></div>
              {queued.slice(Math.max(queued.findIndex((task) => task.id === activeId) + 1, 0), 4).map((task) => <div className="queue-sequence" style={{ "--queue-color": categories[task.category].color } as React.CSSProperties} key={task.id}><i style={{ background: categories[task.category].color }} /><span>{task.title}</span><b>{formatDuration(task.minutes)}</b>{Boolean(task.breakMinutes) && <small>Then a {task.breakMinutes} min break</small>}</div>)}
            </div>
          </section>
        )}

        {view === "collection" && (
          <section className="collection-view">
            <div className="collection-heading"><small>YOUR ACCOMPLISHMENTS</small><h1>Badges</h1></div>
            <div className="milestone-grid">
              {badgeOptions.map((badge) => {
                const progress = badgeProgress(badge, tasks);
                return <div className={progress >= badge.target ? "earned" : ""} key={badge.title}>
                  <BadgeShield colors={badge.colors} kind={badge.kind} locked={progress < badge.target} />
                  <span><small>{badge.title.toUpperCase()}</small><strong>{badge.description}</strong><b>{Math.min(progress, badge.target)} / {badge.target}</b></span>
                </div>;
              })}
            </div>
          </section>
        )}
      </main>

      <nav className="bottom-nav">
        <button className={view === "tasks" ? "active" : ""} onClick={() => setView("tasks")}><span><AppIcon name="check" /></span>To Do</button>
        <button className={view === "timer" ? "active" : ""} onClick={() => setView("timer")}><span><AppIcon name="clock" /></span>Timer</button>
        <button className={view === "collection" ? "active" : ""} onClick={() => setView("collection")}><span><AppIcon name="shield" /></span>Badges</button>
      </nav>

      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <form key={editingTask?.id ?? "new-task"} className="add-modal" onClick={(event) => event.stopPropagation()} onSubmit={saveTask}>
            <button type="button" className="modal-close" onClick={() => setShowAdd(false)}>×</button>
            <small>{editingTask ? "EDIT TASK" : "NEW TASK"}</small><h2>{editingTask ? "Update your task" : "What needs doing?"}</h2>
            <input name="title" defaultValue={editingTask?.title} autoFocus placeholder="e.g. Email my professor" required />
            <fieldset className="category-picker">
              <legend>Category</legend>
              {(Object.keys(categories) as Category[]).map((category) => (
                <label key={category} style={{ "--choice-color": categories[category].color } as React.CSSProperties}>
                  <input type="radio" name="category" value={category} defaultChecked={editingTask ? editingTask.category === category : category === "School"} />
                  <span />
                  {category}
                </label>
              ))}
            </fieldset>
            <div className="time-picker">
              <label>Time allotment</label>
              <input type="hidden" name="minutes" value={Math.max(1, newTaskHours * 60 + newTaskMinutePart)} />
              <div className="duration-wheel-labels"><span>Hours</span><span>Minutes</span></div>
              <div className="duration-wheels">
                <div className="duration-dial" ref={hoursDialRef} onScroll={(event) => setNewTaskHours(Math.min(23, Math.max(0, Math.round(event.currentTarget.scrollTop / 40))))}>
                  {Array.from({ length: 24 }, (_, hour) => <button type="button" className={newTaskHours === hour ? "selected" : ""} key={hour} onClick={() => hoursDialRef.current?.scrollTo({ top: hour * 40, behavior: "smooth" })}>{hour}</button>)}
                </div>
                <div className="duration-dial" ref={minutesDialRef} onScroll={(event) => setNewTaskMinutePart(Math.min(59, Math.max(0, Math.round(event.currentTarget.scrollTop / 40))))}>
                  {Array.from({ length: 60 }, (_, minute) => <button type="button" className={newTaskMinutePart === minute ? "selected" : ""} key={minute} onClick={() => minutesDialRef.current?.scrollTo({ top: minute * 40, behavior: "smooth" })}>{String(minute).padStart(2, "0")}</button>)}
                </div>
              </div>
            </div>
            <label className="focus-break-toggle"><input type="checkbox" checked={newTaskBreaks} onChange={(event) => setNewTaskBreaks(event.target.checked)} /> Take breaks during this task</label>
            {newTaskBreaks && <div className="focus-break-options">
              <label>Take a break every
                <input type="hidden" name="focusInterval" value={newFocusInterval} />
                <div className="mini-duration-dial" ref={focusIntervalDialRef} onScroll={(event) => setNewFocusInterval(Math.min(180, Math.max(1, Math.round(event.currentTarget.scrollTop / 36) + 1)))}>
                  {Array.from({ length: 180 }, (_, index) => index + 1).map((minute) => <button type="button" className={newFocusInterval === minute ? "selected" : ""} key={minute} onClick={() => focusIntervalDialRef.current?.scrollTo({ top: (minute - 1) * 36, behavior: "smooth" })}>{minute} min</button>)}
                </div>
              </label>
              <label>Break length
                <input type="hidden" name="focusBreakMinutes" value={newFocusBreakMinutes} />
                <div className="mini-duration-dial" ref={focusBreakDialRef} onScroll={(event) => setNewFocusBreakMinutes(Math.min(60, Math.max(1, Math.round(event.currentTarget.scrollTop / 36) + 1)))}>
                  {Array.from({ length: 60 }, (_, index) => index + 1).map((minute) => <button type="button" className={newFocusBreakMinutes === minute ? "selected" : ""} key={minute} onClick={() => focusBreakDialRef.current?.scrollTo({ top: (minute - 1) * 36, behavior: "smooth" })}>{minute} min</button>)}
                </div>
              </label>
            </div>}
            <fieldset className="priority-picker">
              <legend>Priority</legend>
              <label><input type="radio" name="priority" value="1" defaultChecked={editingTask?.priority === 1} /><span>!</span><small>If I have time</small></label>
              <label><input type="radio" name="priority" value="2" defaultChecked={editingTask ? editingTask.priority === 2 : true} /><span>!!</span><small>Do soon</small></label>
              <label><input type="radio" name="priority" value="3" defaultChecked={editingTask?.priority === 3} /><span>!!!</span><small>Do first</small></label>
            </fieldset>
            <label><input name="queued" type="checkbox" defaultChecked={Boolean(editingTask?.queued)} /> Add to my playlist</label>
            <button className="save-task">{editingTask ? "Save changes" : "Save task"}</button>
          </form>
        </div>
      )}
      {showBreaks && (
        <div className="modal-backdrop break-backdrop" onClick={() => setShowBreaks(false)}>
          <section className="break-modal" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setShowBreaks(false)}>×</button>
            <small>YOUR PLAYLIST</small>
            <h2>Review playlist</h2>
            <p>Reorder tasks and choose the pause between each one.</p>
            <div className="break-editor-list">
              {queued.map((task, index) => (
                <div className="playlist-editor-item" key={task.id}>
                  <div data-task-id={task.id} className={`playlist-task-row ${draggedTaskId === task.id ? "dragging" : ""}`} draggable onDragStart={() => setDraggedTaskId(task.id)} onDragEnd={() => setDraggedTaskId(null)} onDragOver={(event) => event.preventDefault()} onDrop={() => { if (draggedTaskId) moveQueuedTaskTo(draggedTaskId, task.id); setDraggedTaskId(null); }}>
                    <span className="drag-handle" aria-label={`Drag ${task.title}`} onPointerDown={(event) => { setDraggedTaskId(task.id); event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={(event) => {
                      if (draggedTaskId !== task.id) return;
                      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-task-id]");
                      const targetId = Number(target?.dataset.taskId);
                      if (targetId && targetId !== task.id) moveQueuedTaskTo(task.id, targetId);
                    }} onPointerUp={(event) => { event.currentTarget.releasePointerCapture(event.pointerId); setDraggedTaskId(null); }}>⠿</span>
                    <i style={{ background: categories[task.category].color }} />
                    <span><strong>{task.title}</strong><small>{formatDuration(task.minutes)} task</small></span>
                    <b>{index + 1}</b>
                  </div>
                  {index < queued.length - 1 && (task.breakMinutes ? <div className="playlist-break-card">
                    <span>BREAK</span>
                    <select value={task.breakMinutes} onChange={(event) => setTaskBreak(task.id, Number(event.target.value))} aria-label={`Break after ${task.title}`}>
                      {Array.from({ length: 30 }, (_, minute) => minute + 1).map((minute) => <option value={minute} key={minute}>{minute} min</option>)}
                    </select>
                    <button onClick={() => setTaskBreak(task.id, 0)} aria-label={`Remove break after ${task.title}`}>×</button>
                  </div> : <button className="add-break-card" onClick={() => setTaskBreak(task.id, 5)}>+ Add break</button>)}
                </div>
              ))}
            </div>
            <button className="save-task" onClick={() => setShowBreaks(false)}>Done</button>
          </section>
        </div>
      )}
    </div>
  );
}
