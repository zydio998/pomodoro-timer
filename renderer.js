// Constants
const CIRCLE_RADIUS = 90
const CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS
const POMODOROS_PER_CYCLE = 4

// State — only store what cannot be derived
const state = {
  mode: 'work',
  isRunning: false,
  timeLeft: 25 * 60,
  pomodoroCount: 0,
  interval: null,
  settings: {
    work: 25,
    shortBreak: 5,
    longBreak: 15
  }
}

// Derived
function getTotalTime () {
  return state.settings[state.mode] * 60
}

// DOM elements (cached once)
const elements = {
  timerText: document.getElementById('timerText'),
  timerProgress: document.getElementById('timerProgress'),
  btnStart: document.getElementById('btnStart'),
  btnReset: document.getElementById('btnReset'),
  playIcon: document.getElementById('playIcon'),
  pauseIcon: document.getElementById('pauseIcon'),
  pomodoroCount: document.getElementById('pomodoroCount'),
  pomodoroMarks: document.getElementById('pomodoroMarks'),
  settingsToggle: document.getElementById('settingsToggle'),
  settingsContent: document.getElementById('settingsContent'),
  workDuration: document.getElementById('workDuration'),
  shortBreakDuration: document.getElementById('shortBreakDuration'),
  longBreakDuration: document.getElementById('longBreakDuration'),
  btnMinimize: document.getElementById('btnMinimize'),
  btnClose: document.getElementById('btnClose')
}

// Helpers
function formatTime (seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

function resetTime () {
  state.timeLeft = state.settings[state.mode] * 60
}

function setActiveModeButton () {
  document.querySelector('.mode-btn.active')?.classList.remove('active')
  document.querySelector(`.mode-btn[data-mode="${state.mode}"]`)?.classList.add('active')
}

// Timer display — called every second, minimal DOM work
function updateTimerDisplay () {
  elements.timerText.textContent = formatTime(state.timeLeft)
  elements.timerProgress.style.strokeDashoffset = CIRCUMFERENCE * (1 - state.timeLeft / getTotalTime())
}

// State display — called only on mode/count change
function updateStateDisplay () {
  const isWork = state.mode === 'work'
  elements.timerProgress.classList.toggle('break', !isWork)
  elements.pomodoroCount.classList.toggle('break', !isWork)
  elements.pomodoroCount.textContent = state.pomodoroCount
  updatePomodoroMarks()
}

function updatePomodoroMarks () {
  const marks = elements.pomodoroMarks.children
  const completed = state.pomodoroCount % POMODOROS_PER_CYCLE
  for (let i = 0; i < marks.length; i++) {
    marks[i].classList.toggle('completed', i < completed)
  }
}

function updateButtonState () {
  elements.btnStart.classList.toggle('running', state.isRunning)
  elements.playIcon.style.display = state.isRunning ? 'none' : 'block'
  elements.pauseIcon.style.display = state.isRunning ? 'block' : 'none'
}

// Timer controls
function toggleTimer () {
  state.isRunning ? pauseTimer() : startTimer()
}

function startTimer () {
  state.isRunning = true
  updateButtonState()
  state.interval = setInterval(() => {
    state.timeLeft--
    if (state.timeLeft <= 0) {
      timerComplete()
      return
    }
    updateTimerDisplay()
  }, 1000)
}

function pauseTimer () {
  state.isRunning = false
  if (state.interval) {
    clearInterval(state.interval)
    state.interval = null
  }
  updateButtonState()
}

function resetTimer () {
  pauseTimer()
  resetTime()
  updateTimerDisplay()
}

function timerComplete () {
  pauseTimer()
  if (state.mode === 'work') {
    state.pomodoroCount++
    window.electronAPI.sendNotification(
      '🍅 番茄完成！',
      `太棒了！你已完成 ${state.pomodoroCount} 个番茄。休息一下吧！`
    )
    switchMode(state.pomodoroCount % POMODOROS_PER_CYCLE === 0 ? 'longBreak' : 'shortBreak')
  } else {
    window.electronAPI.sendNotification(
      '⏰ 休息结束',
      '休息时间结束，准备开始下一个番茄吧！'
    )
    switchMode('work')
  }
}

function switchMode (mode) {
  state.mode = mode
  resetTime()
  setActiveModeButton()
  updateTimerDisplay()
  updateStateDisplay()
}

function updateSettings () {
  state.settings.work = parseInt(elements.workDuration.value) || 25
  state.settings.shortBreak = parseInt(elements.shortBreakDuration.value) || 5
  state.settings.longBreak = parseInt(elements.longBreakDuration.value) || 15
  if (!state.isRunning) {
    resetTime()
    updateTimerDisplay()
  }
}

// Event listeners
elements.btnStart.addEventListener('click', toggleTimer)
elements.btnReset.addEventListener('click', resetTimer)

document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    if (!state.isRunning) switchMode(btn.dataset.mode)
  })
})

elements.settingsToggle.addEventListener('click', () => {
  elements.settingsContent.classList.toggle('open')
  elements.settingsToggle.classList.toggle('open')
})

document.querySelectorAll('.setting-input').forEach(input => {
  input.addEventListener('change', updateSettings)
})

elements.btnMinimize.addEventListener('click', () => window.electronAPI.minimizeWindow())
elements.btnClose.addEventListener('click', () => window.electronAPI.closeWindow())

// Init: set SVG dasharray from JS (single source of truth)
elements.timerProgress.setAttribute('stroke-dasharray', CIRCUMFERENCE)
updateTimerDisplay()
updateStateDisplay()
updateButtonState()
