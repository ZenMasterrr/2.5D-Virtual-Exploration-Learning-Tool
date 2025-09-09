const canvas = document.querySelector('canvas')
const c = canvas.getContext('2d')

const startMenu = document.getElementById('startMenu')
const startBtn = document.getElementById('startBtn')
let gameStarted = false
let gameLoopStarted = false

if (startBtn) {
  startBtn.addEventListener('click', () => {
    gameStarted = true
    if (startMenu) startMenu.style.display = 'none'
    player.preventInput = false
    if (!gameLoopStarted) {
      gameLoopStarted = true
      animate()
    }
  })
}

canvas.width = 64 * 16 
canvas.height = 64 * 9 

const storyOverlay = document.getElementById('storyOverlay')
const storyTextEl = document.getElementById('storyText')
let skipBtn = document.getElementById('skipBtn')


const budgetEl = document.getElementById('budget')
const nextPlaceEl = document.getElementById('nextPlace')
const puzzleBtn = document.getElementById('puzzleBtn')
let puzzleUnlocked = false
let puzzleAnnouncePending = false
function updatePuzzleButton() {
  if (!puzzleBtn) return
  puzzleBtn.style.display = puzzleUnlocked ? 'inline-block' : 'none'
}
if (puzzleBtn) {
  puzzleBtn.addEventListener('click', () => {
    window.location.href = 'puzzle.html'
  })
}
let budget = 0
function setBudget(value) {
  budget = Math.max(0, Math.floor(value))
  if (budgetEl) budgetEl.textContent = `₹${budget}`
}
function addToBudget(amount) {
  setBudget(budget + amount)
}

function setNextDestination(name) {
  if (typeof name === 'string' && name.trim().length > 0) {
    nextDestinationName = name.trim()
    if (nextPlaceEl) nextPlaceEl.textContent = nextDestinationName
  }
}
function clearNextDestination() {
  nextDestinationName = null
  if (nextPlaceEl) nextPlaceEl.textContent = ''
}
const currentCityEl = document.getElementById('currentCity')
function getCurrentCityName() {
  const t = (currentCityEl?.textContent || 'Lucknow').trim()
  return t || 'Lucknow'
}

function setCurrentCity(name) {
  if (!name) return
  if (currentCityEl) currentCityEl.textContent = name
}
function round10(n) {
  return Math.round(n / 10) * 10
}

function getCityOptionsByDistance(fromCity) {
  const distances = {
    Lucknow: 0,
    Ayodhya: 135,
    Kanpur: 90,
    Varanasi: 320,
    Prayagraj: 200,
    Agra: 330,
    'Bada Imambada': 0,
  }
  const base = 150
  const perKm = 3
  const fc = fromCity && distances[fromCity] !== undefined ? fromCity : 'Lucknow'
  return Object.keys(distances)
    .filter((name) => name !== fc && name !== 'Lucknow')
    .map((name) => {
      const km = distances[name]
      const price = name === 'Bada Imambada' ? 0 : round10(base + km * perKm)
      return { name, km, price }
    })
    .sort((a, b) => a.price - b.price)
}

function resetSkipButton() {
  const newBtn = skipBtn.cloneNode(true)
  skipBtn.parentNode.replaceChild(newBtn, skipBtn)
  skipBtn = newBtn
  return skipBtn
}

function typeStory(lines, onDone) {
  const full = lines.join('\n\n')
  let i = 0
  storyTextEl.textContent = ''
  const speed = 18 
  let typing = true
  const btn = resetSkipButton()
  function tick() {
    if (!typing) return
    if (i < full.length) {
      storyTextEl.textContent = full.slice(0, i + 1)
      i++
      setTimeout(tick, speed)
    } else {
      typing = false
      onDone?.()
    }
  }
  const finish = () => {
    typing = false
    storyTextEl.textContent = full
    onDone?.()
    btn.removeEventListener('click', finish)
  }
  btn.addEventListener('click', finish)
  tick()
}

function showStory(lines, after) {
  storyOverlay.style.display = 'flex'
  skipBtn.textContent = 'Skip'
  typeStory(lines, () => {
    after?.(() => {
      storyOverlay.style.display = 'none'
    })
  })
}

function showDialogSequence(lines, onDone) {
  storyOverlay.style.display = 'flex'
  let idx = 0
  const btn = resetSkipButton()
  btn.textContent = 'Next'
  const render = () => {
    storyTextEl.textContent = lines[idx]
    btn.textContent = idx < lines.length - 1 ? 'Next' : 'Close'
  }
  const advance = () => {
    if (idx < lines.length - 1) {
      idx++
      render()
    } else {
      storyOverlay.style.display = 'none'
      btn.removeEventListener('click', advance)
      onDone?.()
    }
  }
  btn.addEventListener('click', advance)
  render()
}

function showDestinationCallPicker(options, onDone) {
  player.preventInput = true
  storyOverlay.style.display = 'flex'
  const btn = resetSkipButton()
  btn.textContent = 'Close'

  function render() {
    const list = options
      .map((opt, i) => {
        const affordable = budget >= opt.price
        const disabled = affordable ? '' : 'disabled'
        const note = affordable ? '' : ' — insufficient budget'
        return `<button data-i="${i}" ${disabled} style="display:block;width:100%;text-align:left;margin:6px 0;padding:10px;border-radius:8px;border:1px solid #334155;background:${affordable ? '#1f2937' : '#111827'};color:#e5e7eb;">
          <b>${opt.name}</b>${opt.km != null ? ` (${opt.km} km)` : ''} — ₹${opt.price}${note}
        </button>`
      })
      .join('')
    storyTextEl.innerHTML = `
      <div style="font-weight:700;margin-bottom:8px;"> Call: Choose your next destination</div>
      <div style="color:#cbd5e1;margin-bottom:8px;">Current budget: ₹${budget}</div>
      ${list}
      <div style="margin-top:6px;color:#94a3b8;font-size:12px;">Only affordable options are selectable.</div>
    `
    Array.from(storyOverlay.querySelectorAll('button[data-i]')).forEach((b) => {
      b.addEventListener('click', () => {
        const i = parseInt(b.getAttribute('data-i'))
        const choice = options[i]
        if (!choice) return
        if (budget < choice.price) return
        addToBudget(-choice.price)
        setCurrentCity(choice.name)
        clearNextDestination()
        storyTextEl.innerHTML = `
          <div style="font-weight:700;margin-bottom:8px;">Destination set</div>
          <div>You chose <b>${choice.name}</b>. Current city updated.</div>
          <div>Remaining budget: <b>₹${budget}</b></div>
        `
        btn.textContent = 'Continue'
        const close = () => {
          storyOverlay.style.display = 'none'
          btn.removeEventListener('click', close)
          
          gsap.to(overlay, {
            opacity: 1,
            onComplete: () => {
              const targetLevel = getLevelForCity(choice.name)
              level = targetLevel
              levels[level].init()
              gsap.to(overlay, { opacity: 0 })
              player.preventInput = false
              onDone?.(choice)
            },
          })
        }
        btn.addEventListener('click', close)
      })
    })
  }

  btn.onclick = () => {
    storyOverlay.style.display = 'none'
    player.preventInput = false
    onDone?.(null)
  }

  render()
}

function showQuiz(questions, onDone) {
  let idx = 0
  let score = 0
  storyOverlay.style.display = 'flex'
  const btn = resetSkipButton()
  btn.textContent = 'Next'
  let timerId = null
  let remaining = 10
  const clearTimer = () => {
    if (timerId) {
      clearInterval(timerId)
      timerId = null
    }
  }
  const startTimer = () => {
    clearTimer()
    remaining = 10
    btn.textContent = idx < questions.length - 1 ? `Next (${remaining}s)` : `Submit (${remaining}s)`
    timerId = setInterval(() => {
      remaining--
      if (remaining <= 0) {
        clearTimer()
        advance(true)
      } else {
        btn.textContent = idx < questions.length - 1 ? `Next (${remaining}s)` : `Submit (${remaining}s)`
      }
    }, 1000)
  }
  const render = () => {
    const q = questions[idx]
    const opts = q.options
      .map((opt, i) => `
        <label style="display:block;margin:6px 0;">
          <input type="radio" name="quizOpt" value="${i}"> ${opt}
        </label>
      `)
      .join('')
    storyTextEl.innerHTML = `<div style="font-weight:600;margin-bottom:8px;">Q${idx + 1}. ${q.q}</div>${opts}`
    btn.textContent = idx < questions.length - 1 ? 'Next' : 'Submit'
    startTimer()
  }
  const advance = (auto = false) => {
    clearTimer()
    const selected = storyOverlay.querySelector('input[name="quizOpt"]:checked')
    const chosen = selected ? parseInt(selected.value) : -1
    if (chosen === questions[idx].correct) score++
    if (idx < questions.length - 1) {
      idx++
      render()
    } else {
      
      const offer = 'Bhool Bhulaiyya Guide (Imambada)'
      let bonus = 100
      if (score >= 3) bonus = 600
      else if (score === 2) bonus = 300
      addToBudget(bonus)
      storyTextEl.innerHTML = `Score: ${score}/${questions.length}<br>` +
        `Offer: <b>${offer}</b><br>` +
        `Budget increased by <b>₹${bonus}</b>. Current budget: <b>₹${budget}</b>`
      btn.textContent = 'Close'
      btn.removeEventListener('click', advance)
      const close = () => {
        storyOverlay.style.display = 'none'
        btn.removeEventListener('click', close)
        onDone?.({ score, offer, bonus })
      }
      btn.addEventListener('click', close)
    }
  }
  btn.addEventListener('click', advance)
  render()
}


function showMazeOneTry(onDone) {
  
  player.preventInput = true
  storyOverlay.style.display = 'flex'
  const btn = resetSkipButton()
  btn.textContent = 'Give Up'

 
  const mazeW = 31, mazeH = 21
  const pad = 8
 
  const vw = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0)
  const vh = Math.max(document.documentElement.clientHeight || 0, window.innerHeight || 0)
  const maxWidth = Math.min(vw - 32, 720)
  const maxHeight = Math.min(vh - 200, 520)
  const cell = Math.floor(Math.min((maxWidth - pad * 2) / mazeW, (maxHeight - pad * 2) / mazeH))
  const width = mazeW * cell + pad * 2
  const height = mazeH * cell + pad * 2

 
  function generatePerfectMaze(w, h) {
    const grid = Array.from({ length: h }, () => Array(w).fill(1))
    const stack = [{ x: 1, y: 1 }]
    grid[1][1] = 0
    const dirs = [
      { x: 0, y: -2 },
      { x: 0, y: 2 },
      { x: -2, y: 0 },
      { x: 2, y: 0 },
    ]
    function shuffle(a) {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[a[i], a[j]] = [a[j], a[i]]
      }
      return a
    }
    while (stack.length) {
      const cur = stack[stack.length - 1]
      const order = shuffle(dirs.slice())
      let carved = false
      for (const d of order) {
        const nx = cur.x + d.x
        const ny = cur.y + d.y
        if (nx > 0 && ny > 0 && nx < w - 1 && ny < h - 1 && grid[ny][nx] === 1) {
          
          grid[cur.y + d.y / 2][cur.x + d.x / 2] = 0
          grid[ny][nx] = 0
          stack.push({ x: nx, y: ny })
          carved = true
          break
        }
      }
      if (!carved) stack.pop()
    }
    
    const openings = Math.floor((w * h) / 20)
    for (let i = 0; i < openings; i++) {
      const rx = 2 + Math.floor(Math.random() * (w - 4))
      const ry = 2 + Math.floor(Math.random() * (h - 4))
      grid[ry][rx] = 0
    }
    
    for (let x = 0; x < w; x++) { grid[0][x] = 1; grid[h - 1][x] = 1 }
    for (let y = 0; y < h; y++) { grid[y][0] = 1; grid[y][w - 1] = 1 }
    return grid
  }

  const M = generatePerfectMaze(mazeW, mazeH)
  const start = { x: 1, y: 1 }
  const goal = { x: mazeW - 2, y: mazeH - 2 }
  let px = start.x, py = start.y
  let finished = false

  storyTextEl.innerHTML = `
    <div id="mazeTimer" style="position:sticky;top:0;z-index:2;text-align:center;margin-bottom:4px;padding:6px 4px;font-weight:700;color:#e5e7eb;background:rgba(0,0,0,0.85);backdrop-filter:saturate(140%) blur(4px);border-radius:8px;">Time left: 45s</div>
    <div style="font-weight:700;margin:6px 0;">Task: Navigate the maze in one attempt</div>
    <canvas id="mazeCanvas" width="${width}" height="${height}" style="display:block;margin:0 auto;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.35); max-width:calc(100vw - 32px); max-height:calc(100vh - 320px); width:100%; height:auto; image-rendering: pixelated;"></canvas>
    <div style="text-align:center;margin-top:6px;color:#ccc;">Use arrow keys. Touching a wall or revisiting any tile eliminates you.</div>
  `
  const mcanvas = document.getElementById('mazeCanvas')
  const mc = mcanvas.getContext('2d')
  const timerEl = document.getElementById('mazeTimer')

 
  let remaining = 45
  let timerId = null
  function updateTimerUI() {
    if (timerEl) timerEl.textContent = `Time left: ${remaining}s`
    btn.textContent = `Give Up (${remaining}s)`
  }
  function startTimer() {
    if (timerId) clearInterval(timerId)
    updateTimerUI()
    timerId = setInterval(() => {
      remaining--
      if (remaining <= 0) {
        clearInterval(timerId)
        timerId = null
        cleanup('fail')
      } else {
        updateTimerUI()
      }
    }, 1000)
  }

  function draw() {
    // bg
    mc.fillStyle = '#0f172a'
    mc.fillRect(0, 0, width, height)
    // grid
    for (let y = 0; y < mazeH; y++) {
      for (let x = 0; x < mazeW; x++) {
        const x0 = pad + x * cell
        const y0 = pad + y * cell
        if (M[y][x] === 1) {
          mc.fillStyle = '#334155'
          mc.fillRect(x0, y0, cell, cell)
        } else {
          mc.fillStyle = '#111827'
          mc.fillRect(x0, y0, cell, cell)
        }
      }
    }
    mc.fillStyle = '#16a34a'
    mc.fillRect(pad + goal.x * cell + 4, pad + goal.y * cell + 4, cell - 8, cell - 8)

    mc.fillStyle = '#f59e0b'
    mc.beginPath()
    mc.arc(pad + px * cell + cell / 2, pad + py * cell + cell / 2, cell * 0.32, 0, Math.PI * 2)
    mc.fill()
  }

  function cleanup(result) {
    finished = true
    if (timerId) { clearInterval(timerId); timerId = null }
    window.removeEventListener('keydown', onKey)
    btn.removeEventListener('click', giveUp)
    const failPenalty = 200
    if (result === 'success') {
      storyTextEl.innerHTML = 'Task complete! Well done.'
      btn.textContent = 'Continue'
      const close = () => {
        storyOverlay.style.display = 'none'
        btn.removeEventListener('click', close)
        onDone?.({ success: true })
      }
      btn.addEventListener('click', close)
    } else {
      addToBudget(-failPenalty)
      storyTextEl.innerHTML = `You failed your task. Budget -₹${failPenalty}. Current: ₹${budget}`
      btn.textContent = 'Continue'
      const close = () => {
        storyOverlay.style.display = 'none'
        btn.removeEventListener('click', close)
        onDone?.({ success: false })
      }
      btn.addEventListener('click', close)
    }
  }

  function canMove(nx, ny) {
    if (nx < 0 || ny < 0 || nx >= mazeW || ny >= mazeH) return false
    return M[ny][nx] === 0
  }

  
  const visited = new Set()
  visited.add(`${px},${py}`)

  function onKey(e) {
    if (finished) return
    let nx = px, ny = py
    if (e.key === 'ArrowUp') ny--
    else if (e.key === 'ArrowDown') ny++
    else if (e.key === 'ArrowLeft') nx--
    else if (e.key === 'ArrowRight') nx++
    else return
    e.preventDefault()
    
    if (!canMove(nx, ny)) {
      cleanup('fail')
      return
    }
    
    const key = `${nx},${ny}`
    if (visited.has(key)) {
      cleanup('fail')
      return
    }
    visited.add(key)
    px = nx; py = ny
    draw()
    if (px === goal.x && py === goal.y) {
      cleanup('success')
    }
  }

  function giveUp() {
    if (!finished) cleanup('fail')
  }

  window.addEventListener('keydown', onKey)
  btn.addEventListener('click', giveUp)
  draw()
  startTimer()
}

function showCircuitTask(onDone) {
  player.preventInput = true
  storyOverlay.style.display = 'flex'
  const btn = resetSkipButton()
  let remaining = 60
  let timerId = null

  function targetQ(a, b, c) { return (a && b) && (!c) }

  function render() {
    storyTextEl.innerHTML = `
      <div style="font-weight:700;margin-bottom:8px;">Job: Fix the control circuit</div>
      <div style="margin-bottom:6px;color:#cbd5e1;">Make output Q turn ON only when A and B are ON and C is OFF.</div>
      <div style="margin-bottom:8px;color:#94a3b8;">Design Q = (A <select id="op1"><option>AND</option><option>OR</option></select> B) <select id="op2"><option>AND</option><option>OR</option></select> (<label style="cursor:pointer;"><input id="notC" type="checkbox"> NOT</label> C)</div>
      <div style="display:flex;gap:8px;margin-bottom:8px;">
        <div>A: <select id="a"><option value="0">0</option><option value="1">1</option></select></div>
        <div>B: <select id="b"><option value="0">0</option><option value="1">1</option></select></div>
        <div>C: <select id="c"><option value="0">0</option><option value="1">1</option></select></div>
        <button id="eval" style="margin-left:auto;padding:6px 10px;border:1px solid #334155;border-radius:6px;background:#1f2937;color:#e5e7eb;">Evaluate</button>
      </div>
      <div id="result" style="color:#e5e7eb;margin-bottom:6px;"></div>
      <div id="tt" style="font-family:monospace;color:#cbd5e1;white-space:pre;overflow:auto;max-height:180px;border-top:1px solid #334155;padding-top:6px;"></div>
    `
    btn.textContent = `Give Up (${remaining}s)`

    const op1Sel = storyOverlay.querySelector('#op1')
    const op2Sel = storyOverlay.querySelector('#op2')
    const notCChk = storyOverlay.querySelector('#notC')
    const aSel = storyOverlay.querySelector('#a')
    const bSel = storyOverlay.querySelector('#b')
    const cSel = storyOverlay.querySelector('#c')
    const evalBtn = storyOverlay.querySelector('#eval')
    const resEl = storyOverlay.querySelector('#result')
    const ttEl = storyOverlay.querySelector('#tt')

    function compute(op1, op2, notC, a, b, c) {
      const ab = op1 === 'AND' ? (a && b) : (a || b)
      const c2 = notC ? !c : c
      const q = op2 === 'AND' ? (ab && c2) : (ab || c2)
      return q
    }

    function table(op1, op2, notC) {
      let ok = true
      let rows = 'A B C | Q  Target\n-------------\n'
      for (let A = 0; A <= 1; A++) {
        for (let B = 0; B <= 1; B++) {
          for (let C = 0; C <= 1; C++) {
            const q = compute(op1, op2, notC, !!A, !!B, !!C) ? 1 : 0
            const t = targetQ(!!A, !!B, !!C) ? 1 : 0
            if (q !== t) ok = false
            rows += `${A} ${B} ${C} | ${q}    ${t}\n`
          }
        }
      }
      ttEl.textContent = rows
      return ok
    }

    function updatePreview() {
      const op1 = op1Sel.value
      const op2 = op2Sel.value
      const notC = notCChk.checked
      const a = aSel.value === '1'
      const b = bSel.value === '1'
      const c = cSel.value === '1'
      const q = compute(op1, op2, notC, a, b, c)
      resEl.textContent = `Live: Q = ${q ? 1 : 0}`
      table(op1, op2, notC)
    }

    op1Sel.onchange = updatePreview
    op2Sel.onchange = updatePreview
    notCChk.onchange = updatePreview
    aSel.onchange = updatePreview
    bSel.onchange = updatePreview
    cSel.onchange = updatePreview
    updatePreview()

    evalBtn.onclick = () => {
      const ok = table(op1Sel.value, op2Sel.value, notCChk.checked)
      if (ok) {
        clearInterval(timerId)
        timerId = null
        addToBudget(400)
        storyTextEl.innerHTML = 'Job complete! You configured the circuit correctly. Bonus: <b>₹400</b>.'
        btn.textContent = 'Continue'
        const close = () => {
          storyOverlay.style.display = 'none'
          btn.removeEventListener('click', close)
          player.preventInput = false
          onDone?.({ success: true })
        }
        btn.addEventListener('click', close)
      } else {
        resEl.textContent = 'Not correct yet. Adjust operators to match the target truth table.'
      }
    }
  }

  function updateTimerUI() {
    btn.textContent = `Give Up (${remaining}s)`
  }

  function startTimer() {
    if (timerId) clearInterval(timerId)
    updateTimerUI()
    timerId = setInterval(() => {
      remaining--
      if (remaining <= 0) {
        clearInterval(timerId)
        timerId = null
        addToBudget(-150)
        storyTextEl.innerHTML = `Time up. Budget -₹150. Current: <b>₹${budget}</b>`
        btn.textContent = 'Continue'
        const close = () => {
          storyOverlay.style.display = 'none'
          btn.removeEventListener('click', close)
          player.preventInput = false
          onDone?.({ success: false })
        }
        btn.addEventListener('click', close)
      } else {
        updateTimerUI()
      }
    }, 1000)
  }

  function giveUp() {
    if (timerId) { clearInterval(timerId); timerId = null }
    addToBudget(-150)
    storyTextEl.innerHTML = `You gave up. Budget -₹150. Current: <b>₹${budget}</b>`
    btn.textContent = 'Continue'
    const close = () => {
      storyOverlay.style.display = 'none'
      btn.removeEventListener('click', close)
      player.preventInput = false
      onDone?.({ success: false })
    }
    btn.addEventListener('click', close)
  }

  btn.onclick = giveUp
  render()
  startTimer()
}

let level = 4
let levels = {
  1: {
    init: () => {
      parsedCollisions = collisionsLevel1.parse2D()
      collisionBlocks = parsedCollisions.createObjectsFrom2D()
      player.collisionBlocks = collisionBlocks
      if (player.currentAnimation) player.currentAnimation.isActive = false

      background = new Sprite({
        position: {
          x: 0,
          y: 0,
        },
        imageSrc: './img/backgroundLevel1.png',
      })

      doors = [
        new Sprite({
          position: {
            x: 767,
            y: 270,
          },
          imageSrc: './img/doorOpen.png',
          frameRate: 5,
          frameBuffer: 5,
          loop: false,
          autoplay: false,
        }),
      ]
    },
  },
  2: {
    init: () => {
      parsedCollisions = collisionsLevel2.parse2D()
      collisionBlocks = parsedCollisions.createObjectsFrom2D()
      player.collisionBlocks = collisionBlocks
      player.position.x = 96
      player.position.y = 140

      if (player.currentAnimation) player.currentAnimation.isActive = false

      background = new Sprite({
        position: {
          x: 0,
          y: 0,
        },
        imageSrc: './img/backgroundLevel2.png',
      })

      doors = [
        new Sprite({
          position: {
            x: 772.0,
            y: 336,
          },
          imageSrc: './img/doorOpen.png',
          frameRate: 5,
          frameBuffer: 5,
          loop: false,
          autoplay: false,
        }),
      ]
    },
  },
  3: {
    init: () => {
      parsedCollisions = collisionsLevel3.parse2D()
      collisionBlocks = parsedCollisions.createObjectsFrom2D()
      player.collisionBlocks = collisionBlocks
      player.position.x = 750
      player.position.y = 230
      if (player.currentAnimation) player.currentAnimation.isActive = false

      background = new Sprite({
        position: {
          x: 0,
          y: 0,
        },
        imageSrc: './img/backgroundLevel3.png',
      })

      doors = [
        new Sprite({
          position: {
            x: 176.0,
            y: 335,
          },
          imageSrc: './img/doorOpen.png',
          frameRate: 5,
          frameBuffer: 5,
          loop: false,
          autoplay: false,
        }),
      ]
    },
  },
  4: {
    init: () => {
      
      parsedCollisions = collisionsLevel4.parse2D()
      collisionBlocks = parsedCollisions.createObjectsFrom2D()
      player.collisionBlocks = collisionBlocks
      if (player.currentAnimation) player.currentAnimation.isActive = false
      
      player.preventInput = true
      
      playerVisible = false
      npc = undefined
      level4EndSequenceTriggered = false
      level4ConversationDone = false
      level4ExitTriggered = false

      background = new Sprite({
        position: { x: 0, y: 0 },
        imageSrc: './img/backgroundHouses.png',
        destWidth: canvas.width,
        destHeight: canvas.height,
      })
      doors = [
        new Sprite({
          position: { x: 60, y: 370 },
          imageSrc: './img/doorOpen.png',
          frameRate: 5,
          frameBuffer: 5,
          loop: false,
          autoplay: false,
        }),
        new Sprite({
          position: { x: 365, y: 370 },
          imageSrc: './img/doorOpen.png',
          frameRate: 5,
          frameBuffer: 5,
          loop: false,
          autoplay: false,
        }),
        new Sprite({
          position: { x: 780, y: 370 },
          imageSrc: './img/doorOpen.png',
          frameRate: 5,
          frameBuffer: 5,
          loop: false,
          autoplay: false,
        }),
      ]

      const lines = [
        'Protagonist: Ah! summer vacation started and i wanted to explore different cities, countries',

        'But i dont have money to explore it.',

        'Idea lets talk about this my uncle who is a counsellar and a contractor',
      ]

      showStory(lines, (hide) => {
        const firstDoor = doors[0]
        firstDoor.play()
        setTimeout(() => {
          player.position.x = firstDoor.position.x - 10
          player.position.y = 350
          player.switchSprite('idleRight')
          player.preventInput = false
          playerVisible = true
          hide()
        }, 300)
      })
    },
  },
  5: {
    init: () => {
      const groundY = 475 
      const columns = Math.ceil(canvas.width / 64)
      collisionBlocks = []
      for (let i = 0; i < columns; i++) {
        collisionBlocks.push(
          new CollisionBlock({ position: { x: i * 64, y: groundY } })
        )
      }
      player.collisionBlocks = collisionBlocks
      if (player.currentAnimation) player.currentAnimation.isActive = false

      
      player.position.x = 64
      const hitboxOffsetY = 34 + 53 
      player.position.y = groundY - hitboxOffsetY
      player.velocity.x = 0
      player.velocity.y = 0

      background = new Sprite({
        position: { x: 0, y: 0 },
        imageSrc: './img/backgroundLevel5.png',
        destWidth: canvas.width,
        destHeight: canvas.height,
      })

      doors = []

      
      level5MidDialogShown = false
      level5ExitTriggered = false
      npc = undefined 

      
      if (puzzleAnnouncePending) {
        puzzleUnlocked = true
        updatePuzzleButton()
        const msg = [
          'Announcement: You unlocked the Puzzle Section! ',
          'Use the Puzzles button in the top bar to open the puzzle page at any time.',
        ]
        showDialogSequence(msg, () => {
          puzzleAnnouncePending = false
        })
      }
    },
  },
  6: {
    init: () => {
     
      const tilesFromBottom = 0.5
      const groundY = canvas.height - tilesFromBottom * 64
      const columns = Math.ceil(canvas.width / 64)
      collisionBlocks = []
      for (let i = 0; i < columns; i++) {
        collisionBlocks.push(
          new CollisionBlock({ position: { x: i * 64, y: groundY } })
        )
      }
      player.collisionBlocks = collisionBlocks
      if (player.currentAnimation) player.currentAnimation.isActive = false

      
      const playerRenderWidth = player.destWidth ?? player.width ?? 64
      player.position.x = canvas.width - playerRenderWidth - 16
      const hitboxOffsetY = 34 + 53
      player.position.y = groundY - hitboxOffsetY
      player.velocity.x = 0
      player.velocity.y = 0
      player.switchSprite('idleLeft')

      background = new Sprite({
        position: { x: 0, y: 0 },
        imageSrc: './img/backgroundLevel6.png',
        destWidth: canvas.width,
        destHeight: canvas.height,
      })

      doors = []
      
      level6TableDialogShown = false
    },
  },
  7: {
    init: () => {
   
      const tilesFromBottom = 0.5
      const groundY = canvas.height - tilesFromBottom * 64
      const columns = Math.ceil(canvas.width / 64)
      collisionBlocks = []
      for (let i = 0; i < columns; i++) {
        collisionBlocks.push(
          new CollisionBlock({ position: { x: i * 64, y: groundY } })
        )
      }
      player.collisionBlocks = collisionBlocks
      if (player.currentAnimation) player.currentAnimation.isActive = false

     ``
      player.position.x = 16
      const hitboxOffsetY = 34 + 53
      player.position.y = groundY - hitboxOffsetY
      player.velocity.x = 0
      player.velocity.y = 0
      player.switchSprite('idleRight')

      background = new Sprite({
        position: { x: 0, y: 0 },
        imageSrc: './img/ayodhyaScene.png',
        destWidth: canvas.width,
        destHeight: canvas.height,
      })

      doors = []
      
      level7NPCDialogShown = false
      level7CircuitDone = false
    },
  },
  8: {
    init: () => {
      
      const TILE = 64
      const tilesFromBottom = 0.5 
      const groundY = canvas.height - tilesFromBottom * TILE

      
      collisionBlocks = []

      const columns = Math.ceil(canvas.width / TILE)
      for (let i = 0; i < columns; i++) {
        collisionBlocks.push(new CollisionBlock({ position: { x: i * TILE, y: groundY } }))
      }

     
      const addPlatform = (startX, y, tiles) => {
        for (let i = 0; i < tiles; i++) {
          collisionBlocks.push(new CollisionBlock({ position: { x: startX + i * TILE, y } }))
        }
      }

      
      
      addPlatform(96, groundY - 3 * TILE, 5) 

      addPlatform(640, groundY - 3 * TILE, 5)

      
      addPlatform(640, groundY - 5 * TILE, 6)

     
      player.collisionBlocks = collisionBlocks
      if (player.currentAnimation) player.currentAnimation.isActive = false

     
      player.position.x = 16
      const hitboxOffsetY = 34 + 53
      
      player.position.y = (groundY - 3 * TILE) - hitboxOffsetY
      player.velocity.x = 0
      player.velocity.y = 0
      player.switchSprite('idleRight')

      
      background = new Sprite({
        position: { x: 0, y: 0 },
        imageSrc: './img/backgroundShooter.png', 
        destWidth: canvas.width,
        destHeight: canvas.height,
      })

     
      const doorX = (canvas.width / 2) - 48 - 22 
      const doorY = (groundY - 3 * TILE) - 80
      doors = [
        new Sprite({
          position: { x: doorX, y: doorY },
          imageSrc: './img/doorOpen.png',
          frameRate: 5,
          frameBuffer: 5,
          loop: false,
          autoplay: false,
        }),
      ]

      if (typeof level8Npc === 'undefined') {
      }
      level8Npc = new Player({
        imageSrc: './img/king/idleLeft.png',
        frameRate: 11,
        animations: player.animations,
        loop: true,
      })
      level8Npc.collisionBlocks = collisionBlocks
      level8Npc.position.x = canvas.width - 180
      level8Npc.position.y = (groundY - 3 * TILE) - hitboxOffsetY
      level8Npc.preventInput = true
      level8Npc.switchSprite('idleLeft')

      level8Bullets = []
      level8ShootCooldown = 0
      level8EnteredDoor = false
      level8Completed = false
    },
  },
  9: {
    init: () => {
      const tilesFromBottom = 0.5
      const groundY = canvas.height - tilesFromBottom * 64
      const columns = Math.ceil(canvas.width / 64)
      collisionBlocks = []
      for (let i = 0; i < columns; i++) {
        collisionBlocks.push(
          new CollisionBlock({ position: { x: i * 64, y: groundY } })
        )
      }
      player.collisionBlocks = collisionBlocks
      if (player.currentAnimation) player.currentAnimation.isActive = false

      player.position.x = 16
      const hitboxOffsetY = 34 + 53
      player.position.y = groundY - hitboxOffsetY
      player.velocity.x = 0
      player.velocity.y = 0
      player.switchSprite('idleRight')

      background = new Sprite({
        position: { x: 0, y: 0 },
        imageSrc: './img/backgroundLevel6.png',
        destWidth: canvas.width,
        destHeight: canvas.height,
      })

      doors = []
    },
  },
  10: {
    init: () => {
      const tilesFromBottom = 0.5
      const groundY = canvas.height - tilesFromBottom * 64
      const columns = Math.ceil(canvas.width / 64)
      collisionBlocks = []
      for (let i = 0; i < columns; i++) {
        collisionBlocks.push(
          new CollisionBlock({ position: { x: i * 64, y: groundY } })
        )
      }
      player.collisionBlocks = collisionBlocks
      if (player.currentAnimation) player.currentAnimation.isActive = false

      player.position.x = 16
      const hitboxOffsetY = 34 + 53
      player.position.y = groundY - hitboxOffsetY
      player.velocity.x = 0
      player.velocity.y = 0
      player.switchSprite('idleRight')

      background = new Sprite({
        position: { x: 0, y: 0 },
        imageSrc: './img/backgroundLevel6.png',
        destWidth: canvas.width,
        destHeight: canvas.height,
      })

      doors = []
    },
  },
  11: {
    init: () => {
      const tilesFromBottom = 0.5
      const groundY = canvas.height - tilesFromBottom * 64
      const columns = Math.ceil(canvas.width / 64)
      collisionBlocks = []
      for (let i = 0; i < columns; i++) {
        collisionBlocks.push(
          new CollisionBlock({ position: { x: i * 64, y: groundY } })
        )
      }
      player.collisionBlocks = collisionBlocks
      if (player.currentAnimation) player.currentAnimation.isActive = false

      player.position.x = 16
      const hitboxOffsetY = 34 + 53
      player.position.y = groundY - hitboxOffsetY
      player.velocity.x = 0
      player.velocity.y = 0
      player.switchSprite('idleRight')

      background = new Sprite({
        position: { x: 0, y: 0 },
        imageSrc: './img/backgroundLevel6.png',
        destWidth: canvas.width,
        destHeight: canvas.height,
      })

      doors = []
    },
  },
}


let level8Bullets = []
let level8ShootCooldown = 0
let level8Npc = null
let level8EnteredDoor = false
let level8Completed = false
const LEVEL8_HIT_PENALTY = 200

const cityLevelMap = {
  Ayodhya: 7,
  Kanpur: 8,
  Varanasi: 9,
  Prayagraj: 10,
  Agra: 11,
  'Bada Imambada': 6,
}
function getLevelForCity(name) {
  return cityLevelMap[name] ?? 6
}
const player = new Player({
  imageSrc: './img/king/idle.png',
  frameRate: 11,
  animations: {
    idleRight: {
      frameRate: 11,
      frameBuffer: 2,
      loop: true,
      imageSrc: './img/king/idle.png',
    },
    idleLeft: {
      frameRate: 11,
      frameBuffer: 2,
      loop: true,
      imageSrc: './img/king/idleLeft.png',
    },
    runRight: {
      frameRate: 8,
      frameBuffer: 4,
      loop: true,
      imageSrc: './img/king/runRight.png',
    },
    runLeft: {
      frameRate: 8,
      frameBuffer: 4,
      loop: true,
      imageSrc: './img/king/runLeft.png',
    },
    enterDoor: {
      frameRate: 8,
      frameBuffer: 4,
      loop: false,
      imageSrc: './img/king/enterDoor.png',
      onComplete: () => {
        gsap.to(overlay, {
          opacity: 1,
          onComplete: () => {
            player.preventInput = false
            gsap.to(overlay, { opacity: 0 })
          },
        })
      },
    },
  },
})

player.preventInput = true

function goToNextStage() {
  gsap.to(overlay, {
    opacity: 1,
    onComplete: () => {
      if (level === 7 && level7CircuitDone) {
        
        level5ShowUnlockedDialog = true
        level5PendingTo8 = true 
        level = 5;
      } else if (level === 8 && typeof level8PuzzleCompleted !== 'undefined' && level8PuzzleCompleted) {
        
        level = 9;
      } else if (level === 9) {
        
        return;
      } else {
        
        level = 5;
      }
      
      levels[level].init();
      if (level === 5 && level5PendingTo8) {
        level5MidDialogShown = true
        level5ExitTriggered = false
      }
      gsap.to(overlay, { 
        opacity: 0,
        onComplete: () => {
          player.preventInput = false;
        }
      });
    },
  });
}

let parsedCollisions
let collisionBlocks
let background
let doors
let playerVisible = true
let npc 
let level4EndSequenceTriggered = false
let level4ConversationDone = false
let level4ExitTriggered = false
let level5MidDialogShown = false
let level5ExitTriggered = false
let level6TableDialogShown = false
let level7NPCDialogShown = false
let level7CircuitDone = false
let nextDestinationName = null
let level5ShowUnlockedDialog = false
let level5PendingTo8 = false

const keys = {
  w: {
    pressed: false,
  },
  a: {
    pressed: false,
  },
  d: {
    pressed: false,
  },
}

const overlay = {
  opacity: 0,
}

function animate() {
  window.requestAnimationFrame(animate)

  c.clearRect(0, 0, canvas.width, canvas.height)

  background.draw()

  doors.forEach((door) => {
    door.draw()
  })

  if (npc && level === 4) {
    npc.draw()
    npc.update()
  }

  
  if (level === 8 && level8Npc) {
    level8Npc.draw()
  }

  if (playerVisible) {
    player.handleInput(keys)
    player.draw()
    player.update()
  }

  c.save()
  c.globalAlpha = overlay.opacity
  c.fillStyle = 'black'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.restore()

  if (level === 4 && !level4EndSequenceTriggered && playerVisible) {
    const lastDoor = doors[doors.length - 1]
    const doorW = lastDoor.renderWidth ?? lastDoor.width
    const doorH = lastDoor.renderHeight ?? lastDoor.height
    const overlap =
      player.hitbox.position.x + player.hitbox.width <=
        lastDoor.position.x + doorW &&
      player.hitbox.position.x >= lastDoor.position.x &&
      player.hitbox.position.y + player.hitbox.height >= lastDoor.position.y &&
      player.hitbox.position.y <= lastDoor.position.y + doorH
    if (overlap) {
      level4EndSequenceTriggered = true
      player.velocity.x = 0
      player.velocity.y = 0
      player.preventInput = true
      showDialogSequence(['I am here.'], () => {
        lastDoor.play()
        setTimeout(() => {
          npc = new Player({
            imageSrc: './img/king/idleLeft.png',
            frameRate: 11,
            animations: player.animations,
            loop: true,
          })
          npc.collisionBlocks = collisionBlocks
          npc.position.x = lastDoor.position.x + 20
          npc.position.y = player.position.y
          npc.preventInput = true
          npc.switchSprite('idleLeft')
          showDialogSequence(
            [
              'Uncle: Hello son. Whats the issue. Today you didint seem well',
              'Protagonist: Uncle i wanted to visit different cities but have no budget.',
              'Uncle: No problem child i will help you to find some work in different locations and completing it will provide the money from which you can travel',
              'Uncle: Start your journey',
            ],
            () => {
              player.preventInput = false
              level4ConversationDone = true
            }
          )
        }, 250)
      })
    }
  }

  if (level === 4 && level4ConversationDone && !level4ExitTriggered) {
    const left = player.position.x + (player.destWidth ?? player.width) < 0
    const right = player.position.x > canvas.width
    if (left || right) {
      level4ExitTriggered = true
      gsap.to(overlay, {
        opacity: 1,
        onComplete: () => {
          level = 5
          levels[level].init()
          gsap.to(overlay, { opacity: 0 })
        },
      })
    }
  }
  if (level === 5 && !level5MidDialogShown && !level5PendingTo8) {
    const playerCenterX = player.position.x + (player.destWidth ?? player.width) / 2
    if (playerCenterX >= canvas.width / 2) {
      level5MidDialogShown = true
      player.velocity.x = 0
      player.preventInput = true
      showDialogSequence(
        [
          'Contractor: Which city do you want to work in?',
          'Choose based on distance and budget.'
        ],
        () => {
          const fromCity = getCurrentCityName()
          const places = getCityOptionsByDistance(fromCity)
          showDestinationCallPicker(places, () => {
          })
        }
      )
    }
  }

  if (level === 5 && level5MidDialogShown && !level5ExitTriggered) {
    const playerCenterX = player.position.x + (player.destWidth ?? player.width) / 2
    const nearRightEdge = playerCenterX >= canvas.width - 10
    
    if (level5PendingTo8 && nearRightEdge) {
      level5ExitTriggered = true
      gsap.to(overlay, {
        opacity: 1,
        onComplete: () => {
          level5PendingTo8 = false
          level = 8
          levels[level].init()
          gsap.to(overlay, { opacity: 0 })
        },
      })
    }
  }

  if (level === 6 && !level6TableDialogShown && playerVisible) {
    const playerCenterX = player.position.x + (player.destWidth ?? player.width) / 2
    const tableZoneStart = canvas.width * 0.55
    const tableZoneEnd = canvas.width * 0.70
    if (playerCenterX >= tableZoneStart && playerCenterX <= tableZoneEnd) {
      level6TableDialogShown = true
      player.velocity.x = 0
      player.preventInput = true
      player.switchSprite('idleLeft')
      showDialogSequence(
        [
          'Person at table: You made it. Please, have a seat.',
          'Protagonist: Thank you.',
          'Person: Give Answers to the questions properly which will deciced how much salary will be provided for your task. But first, listen closely...',
        ],
        () => {
          const questions = [
            { q: 'Which monument are we facing?', options: ['Gateway of India', 'Rumi Darwaza', 'India Gate'], correct: 1 },
            { q: 'What is the capital of Uttar Pradesh?', options: ['Varanasi', 'Lucknow', 'Agra'], correct: 1 },
            { q: 'Pick the correct pixel-art trait:', options: ['Blur scaling', 'Crisp scaling', 'Vector only'], correct: 1 },
          ]
          showQuiz(questions, () => {
            showMazeOneTry(({ success }) => {
              player.preventInput = false
              goToNextStage()
            })
          })
        }
      )
    }
  }

  if (level === 7 && !level7NPCDialogShown && playerVisible) {
    const playerCenterX = player.position.x + (player.destWidth ?? player.width) / 2
    const npcStopCenter = canvas.width * 0.45
    const npcZoneStart = npcStopCenter
    const npcZoneEnd = canvas.width * 0.65
    if (playerCenterX >= npcZoneStart && playerCenterX <= npcZoneEnd) {
      level7NPCDialogShown = true
      const renderW = (player.destWidth ?? player.width)
      player.position.x = npcStopCenter - renderW / 2
      player.velocity.x = 0
      player.preventInput = true
      player.switchSprite('idleRight')
      showDialogSequence(
        [
          'Person: Welcome to Ayodhya Office. We have an opening for a quick thinker.',
          'Person: First, a short quiz. Pass it, and you get a job fixing our circuit.',
        ],
        () => {
          const questions = [
            { q: 'Ayodhya is on the banks of which river?', options: ['Yamuna', 'Sarayu', 'Ganga'], correct: 1 },
            { q: 'Digital logic: NOT 0 = ?', options: ['0', '1', 'Undefined'], correct: 1 },
            { q: 'Which gives 1 only when both inputs are 1?', options: ['OR', 'AND', 'NOT'], correct: 1 },
          ]
          showQuiz(questions, () => {
            showCircuitTask(({ success }) => {
              player.preventInput = false
              level7CircuitDone = true
              puzzleUnlocked = true
              puzzleAnnouncePending = true
              updatePuzzleButton()
              goToNextStage()
            })
          })
        }
      )
    }
  }

  if (level === 8) {
    level8ShootCooldown--
    if (level8ShootCooldown <= 0) {
      level8ShootCooldown = 60
      const fromX = level8Npc ? (level8Npc.position.x + (level8Npc.destWidth ?? level8Npc.width ?? 64) / 2) : canvas.width - 160
      const fromY = (level8Npc ? level8Npc.position.y : player.position.y)
        + (Math.random() * 30 - 15)
      const speed = -6 - Math.random() * 2
      const vy = (player.hitbox.position.y - fromY) * 0.02 
      level8Bullets.push({ x: fromX, y: fromY, vx: speed, vy, r: 8 })
    }

    
    for (let i = level8Bullets.length - 1; i >= 0; i--) {
      const b = level8Bullets[i]
      b.x += b.vx
      b.y += b.vy
    
      c.fillStyle = '#ef4444'
      c.beginPath()
      c.moveTo(b.x, b.y - b.r)
      c.lineTo(b.x + b.r, b.y)
      c.lineTo(b.x, b.y + b.r)
      c.lineTo(b.x - b.r, b.y)
      c.closePath()
      c.fill()

      const hb = player.hitbox
      if (
        b.x + b.r > hb.position.x &&
        b.x - b.r < hb.position.x + hb.width &&
        b.y + b.r > hb.position.y &&
        b.y - b.r < hb.position.y + hb.height
      ) {
        addToBudget(-LEVEL8_HIT_PENALTY)
        if (!level8Completed && !level8EnteredDoor) {
          
          gsap.to(overlay, {
            opacity: 1,
            onComplete: () => {
              levels[8].init()
              gsap.to(overlay, { opacity: 0 })
            },
          })
        }
        return
      }

      if (b.x < -20 || b.x > canvas.width + 20 || b.y < -20 || b.y > canvas.height + 20) {
        level8Bullets.splice(i, 1)
      }
    }

    if (!level8EnteredDoor && doors[0]) {
      const door = doors[0]
      const doorW = door.renderWidth ?? door.width
      const doorH = door.renderHeight ?? door.height
      const overlap =
        player.hitbox.position.x + player.hitbox.width <=
          door.position.x + doorW &&
        player.hitbox.position.x >= door.position.x &&
        player.hitbox.position.y + player.hitbox.height >= door.position.y &&
        player.hitbox.position.y <= door.position.y + doorH
      if (overlap) {
        level8EnteredDoor = true
        player.velocity.x = 0
        player.velocity.y = 0
        player.preventInput = true
        door.play()
        player.switchSprite('enterDoor')
        gsap.to(overlay, {
          opacity: 1,
          onComplete: () => {
            level8Completed = true
            level = 5
            levels[level].init()
            if (typeof level5PendingTo8 !== 'undefined') level5PendingTo8 = false
            player.preventInput = false
            gsap.to(overlay, { opacity: 0 })
          },
        })
      }
    }
  }

  
  if (level === 5) {
    if (level5ShowUnlockedDialog) {
      level5ShowUnlockedDialog = false
      player.preventInput = true
      showDialogSequence(
        [
          'Congratulations! You unlocked the puzzles section.',
          'Cross the canvas to proceed to Level 8.'
        ],
        () => { player.preventInput = false }
      )
    }

    
    if (level5PendingTo8) {
      const rightEdge = player.hitbox ? (player.hitbox.position.x + player.hitbox.width) : (player.position.x + (player.destWidth ?? player.width ?? 64))
      if (rightEdge >= canvas.width - 2) {
        level5PendingTo8 = false
        gsap.to(overlay, {
          opacity: 1,
          onComplete: () => {
            level = 8
            levels[level].init()
            gsap.to(overlay, { opacity: 0 })
          }
        })
      }
    }
  }
}

levels[level].init()

if (typeof levels !== 'undefined') {
  levels[1] = levels[5]
  levels[2] = levels[5]
  levels[3] = levels[5]
}
