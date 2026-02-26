const { createApp, ref, computed, reactive, watch, nextTick } = Vue;

const STORAGE_KEY = 'clutter-busters-v2';

const DEFAULT_STATE = {
  rooms: [],
  stats: { totalCleared: 0, sessionsCompleted: 0, totalMinutes: 0 },
  streak: { current: 0, best: 0, lastDate: null },
  settings: { defaultTimer: 20, hapticFeedback: true }
};

const ROOM_QUICK_PICKS = [
  { name: 'Kitchen',          icon: '🍳' },
  { name: 'Living Room',      icon: '🛋️' },
  { name: 'Bedroom',          icon: '🛏️' },
  { name: 'Bathroom',         icon: '🚿' },
  { name: 'Playroom',         icon: '🧸' },
  { name: 'Under the Stairs', icon: '🪜' },
  { name: 'Garage',           icon: '🔧' },
  { name: 'Shed',             icon: '🌿' },
];

const AREA_QUICK_PICKS = [
  'Cupboard', 'Drawer', 'Box #1', 'Box #2', 'Box #3',
  'Shelf', 'Wardrobe', 'Under Bed', 'Sideboard', 'Toy Box', 'Loft',
  'Medicine cupboard', 'Junk drawer', 'Airing cupboard',
];

const CELEBRATION_MESSAGES = [
  "Bustin' makes me feel good! ⚡",
  "Who ya gonna call? YOU! 👻",
  "That clutter didn't stand a ghost of a chance! 💥",
  "Another one bites the dust! 🎯",
  "You're on fire! 🔥",
  "Absolutely smashing it! 💪",
  "Unstoppable! 🚀",
  "Ghost busted! 👻✅",
  "Clutter? What clutter? 😎",
  "On a roll! Keep going! 🎳",
];

function uid() { return Math.random().toString(36).slice(2, 10); }

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(DEFAULT_STATE));
    return { ...JSON.parse(JSON.stringify(DEFAULT_STATE)), ...JSON.parse(raw) };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }
}

createApp({
  setup() {
    const state = reactive(loadState());
    watch(() => state, s => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {}
    }, { deep: true });

    // ── Navigation ──
    const screen     = ref('home');
    const currentRoom = ref(null);

    function navigate(target) { screen.value = target; }
    function openRoom(room)   { currentRoom.value = room; screen.value = 'room'; }

    // ── Modals ──
    const showAddRoom      = ref(false);
    const showAddArea      = ref(false);
    const confirmDeleteRoom = ref(false);
    const confirmDeleteArea = ref(false);
    const areaToDelete      = ref(null);
    const confirmReset      = ref(false);

    // ── Inputs ──
    const newRoomName = ref('');
    const newAreaName = ref('');
    const roomInput   = ref(null);
    const areaInput   = ref(null);

    watch(showAddRoom, async v => { if (v) { await nextTick(); roomInput.value?.focus(); } });
    watch(showAddArea, async v => { if (v) { await nextTick(); areaInput.value?.focus(); } });

    const roomQuickPicks = ROOM_QUICK_PICKS;
    const areaQuickPicks = AREA_QUICK_PICKS;

    // ── Toast / haptic ──
    let toastSeq = 0;
    const toasts = ref([]);

    function showToast(msg, delay = 3000) {
      const id = ++toastSeq;
      toasts.value.push({ id, message: msg, leaving: false });
      setTimeout(() => {
        const t = toasts.value.find(x => x.id === id);
        if (t) t.leaving = true;
        setTimeout(() => {
          const i = toasts.value.findIndex(x => x.id === id);
          if (i !== -1) toasts.value.splice(i, 1);
        }, 300);
      }, delay);
    }

    function haptic() {
      if (state.settings.hapticFeedback && navigator.vibrate) navigator.vibrate(15);
    }

    function updateStreak() {
      const today = new Date().toDateString();
      if (state.streak.lastDate === today) return;
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      state.streak.current = state.streak.lastDate === yesterday ? state.streak.current + 1 : 1;
      state.streak.lastDate = today;
      state.streak.best = Math.max(state.streak.best, state.streak.current);
    }

    // ── Room ops ──
    function addRoom() {
      const name = newRoomName.value.trim();
      if (!name) return;
      state.rooms.push({ id: uid(), name, icon: '📦', areas: [] });
      newRoomName.value = '';
      showAddRoom.value = false;
    }
    function quickAddRoom(r) {
      if (!state.rooms.find(x => x.name === r.name))
        state.rooms.push({ id: uid(), name: r.name, icon: r.icon, areas: [] });
      showAddRoom.value = false;
    }
    function deleteRoom() {
      const i = state.rooms.findIndex(r => r.id === currentRoom.value?.id);
      if (i !== -1) state.rooms.splice(i, 1);
      confirmDeleteRoom.value = false;
      screen.value = 'home';
      currentRoom.value = null;
    }

    // ── Area ops ──
    function addArea() {
      const name = newAreaName.value.trim();
      if (!name || !currentRoom.value) return;
      currentRoom.value.areas.push({ id: uid(), name, done: false, completedAt: null });
      newAreaName.value = '';
      showAddArea.value = false;
    }
    function quickAddArea(name) {
      if (!currentRoom.value) return;
      if (!currentRoom.value.areas.find(a => a.name === name))
        currentRoom.value.areas.push({ id: uid(), name, done: false, completedAt: null });
      showAddArea.value = false;
    }
    function promptDeleteArea(area) {
      areaToDelete.value = area;
      confirmDeleteArea.value = true;
    }
    function deleteArea() {
      if (!currentRoom.value || !areaToDelete.value) return;
      const i = currentRoom.value.areas.findIndex(a => a.id === areaToDelete.value.id);
      if (i !== -1) {
        if (currentRoom.value.areas[i].done)
          state.stats.totalCleared = Math.max(0, state.stats.totalCleared - 1);
        currentRoom.value.areas.splice(i, 1);
      }
      confirmDeleteArea.value = false;
      areaToDelete.value = null;
    }

    function toggleAreaDone(area) {
      area.done = !area.done;
      haptic();
      if (area.done) {
        area.completedAt = new Date().toISOString();
        state.stats.totalCleared += 1;
        updateStreak();

        const n = state.stats.totalCleared;
        const milestones = [5, 10, 25, 50, 100];
        if (milestones.includes(n)) {
          showToast(`🎉 ${n} areas cleared! MILESTONE! 🎊`, 4000);
        } else if (n % 3 === 0) {
          showToast(CELEBRATION_MESSAGES[Math.floor(Math.random() * CELEBRATION_MESSAGES.length)]);
        }
      } else {
        area.completedAt = null;
        state.stats.totalCleared = Math.max(0, state.stats.totalCleared - 1);
      }
    }

    // ── Computed ──
    function roomDone(room)    { return room.areas.filter(a => a.done).length; }
    function roomPercent(room) {
      if (!room.areas.length) return 0;
      return Math.round((roomDone(room) / room.areas.length) * 100);
    }
    function progressClass(pct) {
      if (pct >= 80) return 'progress-high';
      if (pct >= 40) return 'progress-mid';
      return 'progress-low';
    }

    const totalAreas   = computed(() => state.rooms.reduce((s, r) => s + r.areas.length, 0));
    const totalDone    = computed(() => state.rooms.reduce((s, r) => s + roomDone(r), 0));
    const overallPercent = computed(() => {
      if (!totalAreas.value) return 0;
      return Math.round((totalDone.value / totalAreas.value) * 100);
    });

    // ── Reset ──
    function resetAll() {
      const fresh = JSON.parse(JSON.stringify(DEFAULT_STATE));
      Object.assign(state, fresh);
      confirmReset.value = false;
      screen.value = 'home';
      currentRoom.value = null;
    }

    return {
      state, screen, navigate, currentRoom, openRoom,
      showAddRoom, showAddArea,
      confirmDeleteRoom, confirmDeleteArea, areaToDelete, confirmReset,
      newRoomName, newAreaName, roomInput, areaInput,
      roomQuickPicks, areaQuickPicks,
      addRoom, quickAddRoom, deleteRoom,
      addArea, quickAddArea, promptDeleteArea, deleteArea, toggleAreaDone,
      roomDone, roomPercent, progressClass,
      totalAreas, totalDone, overallPercent,
      toasts, resetAll,
    };
  }
}).mount('#app');

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
