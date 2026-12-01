#ifndef WEB_UI_H
#define WEB_UI_H

#include <Arduino.h>

const char WEB_UI_HTML[] PROGMEM = R"rawliteral(<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>RobotStep ESP8266</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font-family:system-ui,-apple-system,sans-serif;background:#0f172a;color:#e2e8f0;font-size:14px}
  .wrap{max-width:1080px;margin:0 auto;padding:12px}
  .bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:10px 12px;margin-bottom:10px}
  .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .grid{display:grid;grid-template-columns:1.15fr 0.85fr;gap:12px}
  @media(max-width:820px){.grid{grid-template-columns:1fr}}
  .card{background:#1e293b;border:1px solid #334155;border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:10px}
  .title{font-weight:700;font-size:15px;display:flex;align-items:center;gap:6px;color:#f8fafc}
  .badge{padding:3px 8px;border-radius:999px;font-size:12px;font-weight:600;background:#334155;color:#cbd5e1}
  .ok{background:#064e3b;color:#6ee7b7}
  .err{background:#7f1d1d;color:#fca5a5}
  .run{background:#1e3a8a;color:#93c5fd}
  .warn{background:#78350f;color:#fcd34d}
  input,textarea{background:#0f172a;color:#f8fafc;border:1px solid #475569;border-radius:6px;padding:7px 9px;font-family:inherit;font-size:13px}
  input[type=number]{width:76px}
  textarea{width:100%;min-height:200px;font-family:ui-monospace,Consolas,monospace;font-size:13px;line-height:1.5;resize:vertical}
  button{display:inline-flex;align-items:center;justify-content:center;gap:5px;border:1px solid #475569;background:#334155;color:#f8fafc;border-radius:6px;padding:7px 11px;font-size:13px;font-weight:600;cursor:pointer;user-select:none}
  button:hover:not(:disabled){background:#475569}
  button:active:not(:disabled){transform:translateY(1px)}
  button:disabled,input:disabled,textarea:disabled{opacity:0.45;cursor:not-allowed}
  .btn-primary{background:#2563eb;border-color:#3b82f6}
  .btn-primary:hover:not(:disabled){background:#1d4ed8}
  .btn-green{background:#059669;border-color:#10b981}
  .btn-green:hover:not(:disabled){background:#047857}
  .btn-red{background:#dc2626;border-color:#ef4444}
  .btn-red:hover:not(:disabled){background:#b91c1c}
  .btn-sm{padding:5px 8px;font-size:12px}
  .dpad{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:250px;margin:4px auto}
  .dpad button{height:60px;font-size:12px;flex-direction:column;gap:3px;border-radius:12px;border-width:2px;touch-action:manipulation}
  .dpad button.active{background:#0284c7;border-color:#38bdf8;color:#fff;box-shadow:0 0 14px rgba(56,189,248,0.4)}
  .dpad button.btn-stop{background:#450a0a;border-color:#7f1d1d;color:#f87171}
  .dpad button.btn-stop:hover:not(:disabled){background:#7f1d1d}
  .dpad button.btn-stop.active-stop{background:#dc2626;border-color:#ef4444;color:#fff;box-shadow:0 0 14px rgba(239,68,68,0.45)}
  .modebox{display:flex;align-items:center;justify-content:space-between;background:#0f172a;border:1px solid #334155;border-radius:6px;padding:7px 10px;font-size:13px}
  .hintbox{background:rgba(56,189,248,0.08);border-left:3px solid #38bdf8;border-radius:4px;padding:7px 10px;font-size:12px;color:#94a3b8;line-height:1.5}
  .kbd{background:#0f172a;border:1px solid #334155;border-radius:4px;padding:1px 5px;font-family:monospace;color:#38bdf8}
  .opwin{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;background:#0b1220;border:1px solid #334155;border-radius:8px;padding:8px 12px;margin-bottom:10px}
  .opwin.busy{border-color:#3b82f6;background:#0f1d36}
  .opwin.err{border-color:#ef4444;background:#2a1215}
  .dot{width:10px;height:10px;border-radius:50%;background:#10b981;flex-shrink:0}
  .dot.busy{background:#38bdf8;animation:pulse 0.8s infinite alternate}
  .dot.err{background:#ef4444}
  @keyframes pulse{from{opacity:0.4;transform:scale(0.85)}to{opacity:1;transform:scale(1.15)}}
  .pins{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
  .pin{background:#0f172a;border:1px solid #334155;border-radius:6px;padding:6px;text-align:center;font-family:monospace;font-size:12px}
  .pin.on{border-color:#10b981;background:#064e3b;color:#6ee7b7}
  .logbox{background:#020617;border:1px solid #334155;border-radius:6px;padding:8px;height:190px;overflow-y:auto;font-family:ui-monospace,Consolas,monospace;font-size:12px;line-height:1.45;white-space:pre-wrap;color:#94a3b8}
  .muted{color:#94a3b8;font-size:12px}
  svg{width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
  .urlbar{display:flex;gap:6px}
  .urlbar input{flex:1;font-family:monospace;font-size:12px}
</style>
</head>
<body>
<div class="wrap">
  <div class="bar">
    <div class="row">
      <div class="title">
        <svg viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></svg>
        RobotStep ESP8266
      </div>
      <span id="connBadge" class="badge err">Disconnected</span>
      <span id="runBadge" class="badge">STOP</span>
    </div>
    <div class="row">
      <span class="muted">IP:</span>
      <input id="ipInput" data-lock="action" type="text" value="192.168.4.1" style="width:140px">
      <button data-lock="action" class="btn-primary" onclick="connectBoard()">
        <svg viewBox="0 0 24 24"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>
        Connect
      </button>
    </div>
  </div>

  <!-- Operation Status Window -->
  <div id="opWin" class="opwin">
    <div class="row" style="gap:8px">
      <span id="opDot" class="dot"></span>
      <span id="opText" style="font-weight:600;color:#f8fafc">พร้อมทำงาน (Idle)</span>
    </div>
    <div class="row" style="gap:6px">
      <span id="lockBadge" class="badge">ปุ่มพร้อมกด</span>
      <span id="queueBadge" class="badge">คิว: 0</span>
    </div>
  </div>

  <div class="grid">
    <!-- Left: Step Editor & EEPROM Settings -->
    <div class="card">
      <div class="row" style="justify-content:space-between">
        <div class="title">
          <svg viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
          Step Editor
        </div>
        <span id="flashInfo" class="muted">Flash: - | EEPROM: -</span>
      </div>

      <div class="row">
        <span class="muted">Quick Add:</span>
        <input id="quickStep" data-lock="action" type="number" min="1" max="100" value="1" title="Steps">
        <button data-lock="action" class="btn-sm" onclick="addCmd('FORWARD')">+ FORWARD</button>
        <button data-lock="action" class="btn-sm" onclick="addCmd('BACKWARD')">+ BACKWARD</button>
        <button data-lock="action" class="btn-sm" onclick="addCmd('LEFT')">+ LEFT</button>
        <button data-lock="action" class="btn-sm" onclick="addCmd('RIGHT')">+ RIGHT</button>
        <button data-lock="action" class="btn-sm" onclick="addCmd('STOP')">+ STOP</button>
      </div>

      <textarea id="editor" data-lock="action" spellcheck="false" placeholder="FORWARD 3&#10;RIGHT 1&#10;FORWARD 2&#10;LEFT 1&#10;BACKWARD 2"></textarea>

      <div class="row">
        <button data-lock="action" class="btn-primary" onclick="saveScript()">
          <svg viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
          Save Flash
        </button>
        <button data-lock="action" onclick="loadScript()">
          <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Load
        </button>
        <button data-lock="action" class="btn-green" onclick="runScript()">
          <svg viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          Run
        </button>
        <button id="btnEditorStop" class="btn-red" onclick="stopRobot()">
          <svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12"/></svg>
          STOP
        </button>
        <button data-lock="action" onclick="clearEditor()">Clear</button>
      </div>

      <div class="row" style="border-top:1px solid #334155;padding-top:10px">
        <span class="muted">EEPROM (ms/step):</span>
        <label class="muted">Move <input id="stepMsInput" data-lock="action" type="number" min="50" max="10000" value="500"></label>
        <label class="muted">Turn <input id="turnMsInput" data-lock="action" type="number" min="50" max="10000" value="300"></label>
        <button data-lock="action" class="btn-sm" onclick="saveConfig()">Save EEPROM</button>
      </div>
    </div>

    <!-- Right: Manual Control & Pins -->
    <div class="card">
      <div class="row" style="justify-content:space-between">
        <div class="title">
          <svg viewBox="0 0 24 24"><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/><rect x="2" y="6" width="20" height="12" rx="2"/></svg>
          Manual Control
        </div>
        <label class="row muted" style="gap:4px;cursor:pointer">
          <input id="stepModeChk" data-lock="action" type="checkbox" onchange="updateModeUi()"> Step Mode
          <input id="manualStep" data-lock="action" type="number" min="1" max="100" value="1" style="width:54px">
        </label>
      </div>

      <label class="modebox" style="cursor:pointer">
        <span>โหมดกดค้าง (ปล่อย = หยุด):</span>
        <input id="holdModeChk" data-lock="action" type="checkbox" checked onchange="updateModeUi()" style="width:16px;height:16px;cursor:pointer">
      </label>

      <div class="dpad">
        <div></div>
        <button id="btn-FORWARD" data-lock="dpad" onmousedown="handlePadDown('FORWARD',event)" onmouseup="handlePadUp('FORWARD',event)" onmouseleave="handlePadUp('FORWARD',event)" ontouchstart="handlePadDown('FORWARD',event)" ontouchend="handlePadUp('FORWARD',event)" ontouchcancel="handlePadUp('FORWARD',event)">
          <svg viewBox="0 0 24 24"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>
          <span>เดินหน้า</span>
        </button>
        <div></div>

        <button id="btn-LEFT" data-lock="dpad" onmousedown="handlePadDown('LEFT',event)" onmouseup="handlePadUp('LEFT',event)" onmouseleave="handlePadUp('LEFT',event)" ontouchstart="handlePadDown('LEFT',event)" ontouchend="handlePadUp('LEFT',event)" ontouchcancel="handlePadUp('LEFT',event)">
          <svg viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          <span>ซ้าย</span>
        </button>
        <button id="btn-STOP" class="btn-stop" onmousedown="handlePadDown('STOP',event)" onmouseup="handlePadUp('STOP',event)" onmouseleave="handlePadUp('STOP',event)" ontouchstart="handlePadDown('STOP',event)" ontouchend="handlePadUp('STOP',event)" ontouchcancel="handlePadUp('STOP',event)">
          <svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12"/></svg>
          <span>หยุด</span>
        </button>
        <button id="btn-RIGHT" data-lock="dpad" onmousedown="handlePadDown('RIGHT',event)" onmouseup="handlePadUp('RIGHT',event)" onmouseleave="handlePadUp('RIGHT',event)" ontouchstart="handlePadDown('RIGHT',event)" ontouchend="handlePadUp('RIGHT',event)" ontouchcancel="handlePadUp('RIGHT',event)">
          <svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
          <span>ขวา</span>
        </button>

        <div></div>
        <button id="btn-BACKWARD" data-lock="dpad" onmousedown="handlePadDown('BACKWARD',event)" onmouseup="handlePadUp('BACKWARD',event)" onmouseleave="handlePadUp('BACKWARD',event)" ontouchstart="handlePadDown('BACKWARD',event)" ontouchend="handlePadUp('BACKWARD',event)" ontouchcancel="handlePadUp('BACKWARD',event)">
          <svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>
          <span>ถอยหลัง</span>
        </button>
        <div></div>
      </div>

      <div id="modeHint" class="hintbox">
        ใช้คีย์ <span class="kbd">W</span> <span class="kbd">A</span> <span class="kbd">S</span> <span class="kbd">D</span> หรือปุ่มลูกศร | <span class="kbd">Spacebar</span> = หยุด | <span id="modeLabel">โหมดกดค้าง (ปล่อย = หยุด)</span>
      </div>

      <div class="pins">
        <div id="pinD1" class="pin">D1 (M1+): 0</div>
        <div id="pinD2" class="pin">D2 (M1-): 0</div>
        <div id="pinD5" class="pin">D5 (M2+): 0</div>
        <div id="pinD6" class="pin">D6 (M2-): 0</div>
      </div>

      <div style="border-top:1px solid #334155;padding-top:10px">
        <div class="muted" style="margin-bottom:5px">Manual HTTP Request (ยิงตรงผ่าน IP):</div>
        <div class="urlbar">
          <input id="manualPath" data-lock="action" type="text" value="/cmd?action=FORWARD&step=2">
          <button data-lock="action" class="btn-primary btn-sm" onclick="sendManualPath()">Send</button>
        </div>
        <div id="lastUrl" class="muted" style="margin-top:4px;word-break:break-all">URL: http://192.168.4.1/cmd?action=FORWARD&step=2</div>
      </div>
    </div>
  </div>

  <!-- Bottom: Log Panel -->
  <div class="card" style="margin-top:12px">
    <div class="row" style="justify-content:space-between">
      <div class="title">
        <svg viewBox="0 0 24 24"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
        Board Log (Flash + Live)
      </div>
      <div class="row">
        <label class="row muted" style="gap:4px"><input id="autoLogChk" type="checkbox" checked> Auto refresh</label>
        <button data-lock="action" class="btn-sm" onclick="refreshLogsManual()">Refresh</button>
        <button data-lock="action" class="btn-sm btn-red" onclick="clearLogs()">Clear Log</button>
      </div>
    </div>
    <div id="logBox" class="logbox">Waiting for connection...</div>
  </div>
</div>

<script>
const $ = id => document.getElementById(id);
let pollTimer = null;
let pollTick = 0;

// Serial FIFO queue state
const opQueue = [];
let activeTask = null;
let runnerRunning = false;
let runnerDesc = '';
let lastStatusError = '';
let statusRevertTimer = null;

function baseUrl() {
  const ip = $('ipInput').value.trim() || '192.168.4.1';
  return ip.startsWith('http') ? ip.replace(/\/+$/, '') : 'http://' + ip;
}

async function fetchWithTimeout(url, opts, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs || 3500);
  try {
    const res = await fetch(url, Object.assign({}, opts || {}, { signal: ctrl.signal }));
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function api(path, opts, timeoutMs) {
  const url = baseUrl() + path;
  $('lastUrl').textContent = 'URL: ' + url;
  const res = await fetchWithTimeout(url, opts, timeoutMs);
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(txt || ('HTTP ' + res.status));
  }
  return res;
}

function setOpStatus(text, mode) {
  const win = $('opWin');
  const dot = $('opDot');
  $('opText').textContent = text;
  win.className = 'opwin' + (mode === 'busy' ? ' busy' : mode === 'err' ? ' err' : '');
  dot.className = 'dot' + (mode === 'busy' ? ' busy' : mode === 'err' ? ' err' : '');
}

function syncLockUi() {
  const queueLen = opQueue.length + (activeTask ? 1 : 0);
  $('queueBadge').textContent = 'คิว: ' + queueLen;
  $('queueBadge').className = 'badge ' + (queueLen > 0 ? 'warn' : '');

  const isHardLock = Boolean((activeTask && activeTask.lock === 'all') || runnerRunning);
  const isActionLock = Boolean(activeTask || opQueue.length > 0 || runnerRunning);

  document.querySelectorAll('[data-lock="action"]').forEach(el => {
    el.disabled = isActionLock;
  });
  document.querySelectorAll('[data-lock="dpad"]').forEach(el => {
    el.disabled = isHardLock;
  });

  if (!isActionLock) {
    $('holdModeChk').disabled = $('stepModeChk').checked;
  }

  const lockBadge = $('lockBadge');
  if (isHardLock) {
    lockBadge.textContent = 'ล็อกปุ่ม (กด STOP เพื่อหยุด)';
    lockBadge.className = 'badge warn';
  } else if (isActionLock) {
    lockBadge.textContent = 'กำลังส่งคำสั่ง...';
    lockBadge.className = 'badge run';
  } else {
    lockBadge.textContent = 'ปุ่มพร้อมกด';
    lockBadge.className = 'badge ok';
  }

  if (activeTask) {
    setOpStatus('กำลังดำเนินการ: ' + activeTask.label, 'busy');
  } else if (runnerRunning) {
    setOpStatus('กำลังดำเนินการ: ' + (runnerDesc || 'รันคำสั่ง Step บนบอร์ด...'), 'busy');
  } else if (lastStatusError) {
    setOpStatus('ข้อผิดพลาด: ' + lastStatusError, 'err');
  } else {
    setOpStatus('พร้อมทำงาน (Idle)', 'idle');
  }
}

function showCompletedStatus(msg) {
  clearTimeout(statusRevertTimer);
  lastStatusError = '';
  setOpStatus(msg, 'idle');
  statusRevertTimer = setTimeout(() => {
    if (!activeTask && !runnerRunning && !lastStatusError) {
      setOpStatus('พร้อมทำงาน (Idle)', 'idle');
    }
  }, 2200);
}

function enqueueOp(task) {
  // task: { label, lock: 'all'|'action', allowDuringRun?: bool, isStop?: bool, run: async () => void }
  if (!task.allowDuringRun && runnerRunning) {
    setOpStatus('กำลังรันโปรแกรมอยู่ กด STOP ก่อนสั่งงานใหม่', 'err');
    return false;
  }
  if (!task.allowDuringRun && activeTask && activeTask.lock === 'all') {
    return false;
  }

  if (task.isStop) {
    // Emergency STOP: clear any queued non-stop commands so STOP runs immediately next
    for (let i = opQueue.length - 1; i >= 0; i--) {
      if (!opQueue[i].isStop) opQueue.splice(i, 1);
    }
  } else if (task.coalesceKey) {
    // Keep order clean if rapid hold commands build up; never drop STOP
    for (let i = opQueue.length - 1; i >= 0; i--) {
      if (opQueue[i].coalesceKey === task.coalesceKey) opQueue.splice(i, 1);
    }
  }

  opQueue.push(task);
  syncLockUi();
  processQueue();
  return true;
}

async function processQueue() {
  if (activeTask || opQueue.length === 0) return;

  activeTask = opQueue.shift();
  lastStatusError = '';
  clearTimeout(statusRevertTimer);
  syncLockUi();

  try {
    const doneMsg = await activeTask.run();
    activeTask = null;
    syncLockUi();
    if (doneMsg && !runnerRunning && opQueue.length === 0) {
      showCompletedStatus(doneMsg);
    }
  } catch (e) {
    lastStatusError = e.name === 'AbortError' ? 'หมดเวลาเชื่อมต่อ (Timeout)' : e.message;
    activeTask = null;
    syncLockUi();
  }

  if (opQueue.length > 0) {
    processQueue();
  }
}

function applyRobotState(data) {
  $('connBadge').textContent = 'Connected';
  $('connBadge').className = 'badge ok';

  const r = data.runner || {};
  const act = data.action || 'STOP';
  const wasRunning = runnerRunning;
  runnerRunning = Boolean(r.running);
  runnerDesc = runnerRunning
    ? ('กำลังรัน Step ' + r.currentStep + '/' + r.totalSteps + ' (' + act + ')')
    : '';

  $('runBadge').textContent = runnerRunning
    ? ('RUN ' + r.currentStep + '/' + r.totalSteps + ' (' + act + ')')
    : act;
  $('runBadge').className = 'badge ' + (runnerRunning ? 'run' : act !== 'STOP' ? 'warn' : '');

  const p = data.pins || {};
  updatePin('pinD1', 'D1 (M1+)', p.d1);
  updatePin('pinD2', 'D2 (M1-)', p.d2);
  updatePin('pinD5', 'D5 (M2+)', p.d5);
  updatePin('pinD6', 'D6 (M2-)', p.d6);

  const s = data.storage || {};
  if (s.stepMs && document.activeElement !== $('stepMsInput')) $('stepMsInput').value = s.stepMs;
  if (s.turnMs && document.activeElement !== $('turnMsInput')) $('turnMsInput').value = s.turnMs;
  if (s.fsTotalBytes !== undefined) {
    const kbUsed = Math.round((s.fsUsedBytes || 0) / 1024);
    const kbTotal = Math.round((s.fsTotalBytes || 0) / 1024);
    $('flashInfo').textContent = (s.fsReady ? ('Flash FS: ' + kbUsed + '/' + kbTotal + ' KB') : 'Flash FS: off') + ' | EEPROM: ' + (s.eepromSize || 512) + 'B';
  }

  if (wasRunning !== runnerRunning) {
    syncLockUi();
    if (!runnerRunning && $('autoLogChk').checked) {
      fetchLogsDirect();
    }
  } else if (runnerRunning) {
    syncLockUi();
  }
}

function updatePin(id, label, val) {
  const el = $(id);
  el.textContent = label + ': ' + (val ? 1 : 0);
  el.className = 'pin' + (val ? ' on' : '');
}

async function fetchStatusDirect() {
  const res = await fetchWithTimeout(baseUrl() + '/api/status', null, 2500);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const data = await res.json();
  applyRobotState(data);
}

async function fetchLogsDirect() {
  const res = await fetchWithTimeout(baseUrl() + '/api/logs', null, 2500);
  if (!res.ok) return;
  const txt = await res.text();
  const box = $('logBox');
  const atBottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 24;
  box.textContent = txt || '(no logs yet)';
  if (atBottom) box.scrollTop = box.scrollHeight;
}

function connectBoard() {
  enqueueOp({
    label: 'เชื่อมต่อบอร์ด ' + baseUrl() + '...',
    lock: 'all',
    run: async () => {
      try {
        await fetchStatusDirect();
        const scrRes = await api('/api/script', null, 3000);
        $('editor').value = await scrRes.text();
        await fetchLogsDirect();
        if (!pollTimer) {
          pollTimer = setInterval(async () => {
            if (activeTask || opQueue.length > 0 || pressedAction || activeKeyCode) return;
            pollTick++;
            try {
              await fetchStatusDirect();
              if ($('autoLogChk').checked && (runnerRunning || pollTick % 2 === 0)) {
                await fetchLogsDirect();
              }
            } catch (e) {
              $('connBadge').textContent = 'Disconnected';
              $('connBadge').className = 'badge err';
            }
          }, 800);
        }
        return 'เชื่อมต่อสำเร็จ (' + baseUrl() + ')';
      } catch (e) {
        $('connBadge').textContent = 'Disconnected';
        $('connBadge').className = 'badge err';
        throw e;
      }
    }
  });
}

function addCmd(cmd) {
  if (activeTask || runnerRunning) return;
  const ed = $('editor');
  const st = Math.max(1, parseInt($('quickStep').value, 10) || 1);
  const line = cmd === 'STOP' ? 'STOP' : (cmd + ' ' + st);
  const prefix = ed.value.trim().length ? '\n' : '';
  ed.value = ed.value.replace(/\s+$/, '') + prefix + line;
}

function clearEditor() {
  if (activeTask || runnerRunning) return;
  $('editor').value = '';
}

function saveScript() {
  const code = $('editor').value;
  enqueueOp({
    label: 'บันทึกโปรแกรมลง Flash...',
    lock: 'all',
    run: async () => {
      const res = await api('/api/script', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: code
      }, 4000);
      const d = await res.json();
      await fetchLogsDirect();
      return 'บันทึกลง Flash สำเร็จ (' + (d.count || 0) + ' คำสั่ง)';
    }
  });
}

function loadScript() {
  enqueueOp({
    label: 'โหลดโปรแกรมจาก Flash...',
    lock: 'all',
    run: async () => {
      const res = await api('/api/script', null, 3000);
      $('editor').value = await res.text();
      return 'โหลดโปรแกรมจาก Flash สำเร็จ';
    }
  });
}

function runScript() {
  const code = $('editor').value;
  enqueueOp({
    label: 'ส่งโปรแกรม Step ไปยังบอร์ด...',
    lock: 'all',
    run: async () => {
      await api('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: code
      }, 4000);
      await fetchStatusDirect();
      await fetchLogsDirect();
      return 'เริ่มรันโปรแกรม Step';
    }
  });
}

function stopRobot() {
  pressedAction = null;
  activeKeyCode = null;
  setBtnVisual(null);
  $('manualPath').value = '/cmd?action=STOP';
  enqueueOp({
    label: 'สั่งหยุดฉุกเฉิน (STOP)...',
    lock: 'action',
    allowDuringRun: true,
    isStop: true,
    run: async () => {
      const res = await api('/api/stop', { method: 'POST' }, 2500);
      const data = await res.json();
      applyRobotState(data);
      return 'หยุดมอเตอร์แล้ว (STOP)';
    }
  });
}

function saveConfig() {
  const stepMs = parseInt($('stepMsInput').value, 10) || 500;
  const turnMs = parseInt($('turnMsInput').value, 10) || 300;
  enqueueOp({
    label: 'บันทึกค่า Step Timing ลง EEPROM...',
    lock: 'all',
    run: async () => {
      await api('/api/config?stepMs=' + stepMs + '&turnMs=' + turnMs, { method: 'POST' }, 3000);
      await fetchLogsDirect();
      return 'บันทึก EEPROM สำเร็จ (stepMs=' + stepMs + ', turnMs=' + turnMs + ')';
    }
  });
}

function refreshLogsManual() {
  enqueueOp({
    label: 'ดึงข้อมูล Log ล่าสุด...',
    lock: 'all',
    allowDuringRun: true,
    run: async () => {
      await fetchLogsDirect();
      return 'อัปเดต Log แล้ว';
    }
  });
}

function clearLogs() {
  enqueueOp({
    label: 'ล้างไฟล์ Log บน Flash...',
    lock: 'all',
    run: async () => {
      await api('/api/logs/clear', { method: 'POST' }, 3000);
      $('logBox').textContent = '(cleared)';
      return 'ล้าง Log สำเร็จ';
    }
  });
}

function sendManualPath() {
  let path = $('manualPath').value.trim();
  if (!path) return;
  if (!path.startsWith('/')) path = '/' + path;
  enqueueOp({
    label: 'ยิงคำสั่ง HTTP: ' + path,
    lock: 'all',
    run: async () => {
      const res = await api(path, null, 3500);
      const txt = await res.text();
      try {
        const parsed = JSON.parse(txt);
        if (parsed && (parsed.pins || parsed.runner)) applyRobotState(parsed);
      } catch (_) {}
      await fetchLogsDirect();
      return 'ส่ง ' + path + ' สำเร็จ';
    }
  });
}

const KEY_ACTION_MAP = {
  KeyW: 'FORWARD',
  ArrowUp: 'FORWARD',
  KeyS: 'BACKWARD',
  ArrowDown: 'BACKWARD',
  KeyA: 'LEFT',
  ArrowLeft: 'LEFT',
  KeyD: 'RIGHT',
  ArrowRight: 'RIGHT',
  Space: 'STOP'
};
const DIR_THAI = {
  FORWARD: 'เดินหน้า',
  BACKWARD: 'ถอยหลัง',
  LEFT: 'เลี้ยวซ้าย',
  RIGHT: 'เลี้ยวขวา',
  STOP: 'หยุด'
};
let pressedAction = null;
let activeKeyCode = null;

function setBtnVisual(action) {
  ['FORWARD', 'BACKWARD', 'LEFT', 'RIGHT', 'STOP'].forEach(act => {
    const el = $('btn-' + act);
    if (!el) return;
    el.classList.remove('active', 'active-stop');
    if (act === action) {
      el.classList.add(act === 'STOP' ? 'active-stop' : 'active');
    }
  });
}

function updateModeUi() {
  const stepMode = $('stepModeChk').checked;
  const holdMode = $('holdModeChk').checked;
  if (!activeTask && !runnerRunning) {
    $('holdModeChk').disabled = stepMode;
  }
  if (stepMode) {
    $('modeLabel').textContent = 'โหมด Step (วิ่งตามจำนวน Step แล้วหยุด)';
  } else if (holdMode) {
    $('modeLabel').textContent = 'โหมดกดค้าง (ปล่อย = หยุด)';
  } else {
    $('modeLabel').textContent = 'โหมดหมุนตลอด (มอเตอร์จะหมุนต่อจนกว่าจะกด หยุด / Space)';
  }
}

function sendManualAction(dir) {
  if (dir === 'STOP') {
    return stopRobot();
  }
  const isStep = $('stepModeChk').checked;
  const st = Math.max(1, parseInt($('manualStep').value, 10) || 1);
  const path = isStep ? ('/cmd?action=' + dir + '&step=' + st) : ('/cmd?action=' + dir);
  $('manualPath').value = path;

  enqueueOp({
    label: 'ส่งคำสั่งบังคับ: ' + (DIR_THAI[dir] || dir) + (isStep ? (' x' + st) : ''),
    lock: isStep ? 'all' : 'action',
    coalesceKey: isStep ? null : 'manualDir',
    run: async () => {
      const res = await api(path, null, 2500);
      const data = await res.json();
      applyRobotState(data);
      return isStep ? ('เริ่มวิ่ง ' + (DIR_THAI[dir] || dir) + ' x' + st) : ('กำลัง' + (DIR_THAI[dir] || dir));
    }
  });
}

function handlePadDown(dir, ev) {
  if (ev && ev.type === 'touchstart') ev.preventDefault();
  if (dir !== 'STOP' && (runnerRunning || (activeTask && activeTask.lock === 'all'))) return;
  if (pressedAction === dir) return;
  pressedAction = dir;
  setBtnVisual(dir);
  sendManualAction(dir);
}

function handlePadUp(dir, ev) {
  if (ev && (ev.type === 'touchend' || ev.type === 'touchcancel')) ev.preventDefault();
  if (pressedAction !== dir) return;
  pressedAction = null;
  setBtnVisual(null);
  if (dir !== 'STOP' && $('holdModeChk').checked && !$('stepModeChk').checked) {
    stopRobot();
  }
}

function isEditableTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target.isContentEditable);
}

window.addEventListener('mouseup', () => {
  if (pressedAction) {
    const act = pressedAction;
    pressedAction = null;
    setBtnVisual(null);
    if (act !== 'STOP' && $('holdModeChk').checked && !$('stepModeChk').checked) {
      stopRobot();
    }
  }
});

window.addEventListener('keydown', e => {
  if (isEditableTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
  const action = KEY_ACTION_MAP[e.code];
  if (!action) return;
  e.preventDefault();
  if (action !== 'STOP' && (runnerRunning || (activeTask && activeTask.lock === 'all'))) return;
  if (activeKeyCode === e.code) return;
  activeKeyCode = e.code;
  setBtnVisual(action);
  sendManualAction(action);
}, { capture: true });

window.addEventListener('keyup', e => {
  if (isEditableTarget(e.target)) return;
  if (activeKeyCode !== e.code) return;
  const action = KEY_ACTION_MAP[e.code];
  activeKeyCode = null;
  setBtnVisual(null);
  if ($('holdModeChk').checked && !$('stepModeChk').checked && action !== 'STOP') {
    stopRobot();
  }
}, { capture: true });

window.addEventListener('blur', () => {
  if (activeKeyCode) {
    const action = KEY_ACTION_MAP[activeKeyCode];
    activeKeyCode = null;
    setBtnVisual(null);
    if ($('holdModeChk').checked && !$('stepModeChk').checked && action !== 'STOP') {
      stopRobot();
    }
  }
  if (pressedAction) {
    const act = pressedAction;
    pressedAction = null;
    setBtnVisual(null);
    if (act !== 'STOP' && $('holdModeChk').checked && !$('stepModeChk').checked) {
      stopRobot();
    }
  }
});

window.addEventListener('DOMContentLoaded', () => {
  if (window.location.hostname) {
    $('ipInput').value = window.location.host;
  }
  updateModeUi();
  syncLockUi();
  connectBoard();
});
</script>
</body>
</html>)rawliteral";

#endif
