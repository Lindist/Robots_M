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
  .bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:10px 12px;margin-bottom:12px}
  .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .grid{display:grid;grid-template-columns:1.15fr 0.85fr;gap:12px}
  @media(max-width:820px){.grid{grid-template-columns:1fr}}
  .card{background:#1e293b;border:1px solid #334155;border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:10px}
  .title{font-weight:700;font-size:15px;display:flex;align-items:center;gap:6px;color:#f8fafc}
  .badge{padding:3px 8px;border-radius:999px;font-size:12px;font-weight:600;background:#334155;color:#cbd5e1}
  .ok{background:#064e3b;color:#6ee7b7}
  .err{background:#7f1d1d;color:#fca5a5}
  .run{background:#1e3a8a;color:#93c5fd}
  input,textarea{background:#0f172a;color:#f8fafc;border:1px solid #475569;border-radius:6px;padding:7px 9px;font-family:inherit;font-size:13px}
  input[type=number]{width:76px}
  textarea{width:100%;min-height:200px;font-family:ui-monospace,Consolas,monospace;font-size:13px;line-height:1.5;resize:vertical}
  button{display:inline-flex;align-items:center;justify-content:center;gap:5px;border:1px solid #475569;background:#334155;color:#f8fafc;border-radius:6px;padding:7px 11px;font-size:13px;font-weight:600;cursor:pointer;user-select:none}
  button:hover{background:#475569}
  button:active{transform:translateY(1px)}
  .btn-primary{background:#2563eb;border-color:#3b82f6}
  .btn-primary:hover{background:#1d4ed8}
  .btn-green{background:#059669;border-color:#10b981}
  .btn-green:hover{background:#047857}
  .btn-red{background:#dc2626;border-color:#ef4444}
  .btn-red:hover{background:#b91c1c}
  .btn-sm{padding:5px 8px;font-size:12px}
  .dpad{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:250px;margin:4px auto}
  .dpad button{height:60px;font-size:12px;flex-direction:column;gap:3px;border-radius:12px;border-width:2px;touch-action:manipulation}
  .dpad button.active{background:#0284c7;border-color:#38bdf8;color:#fff;box-shadow:0 0 14px rgba(56,189,248,0.4)}
  .dpad button.btn-stop{background:#450a0a;border-color:#7f1d1d;color:#f87171}
  .dpad button.btn-stop:hover{background:#7f1d1d}
  .dpad button.btn-stop.active-stop{background:#dc2626;border-color:#ef4444;color:#fff;box-shadow:0 0 14px rgba(239,68,68,0.45)}
  .modebox{display:flex;align-items:center;justify-content:space-between;background:#0f172a;border:1px solid #334155;border-radius:6px;padding:7px 10px;font-size:13px}
  .hintbox{background:rgba(56,189,248,0.08);border-left:3px solid #38bdf8;border-radius:4px;padding:7px 10px;font-size:12px;color:#94a3b8;line-height:1.5}
  .kbd{background:#0f172a;border:1px solid #334155;border-radius:4px;padding:1px 5px;font-family:monospace;color:#38bdf8}
  .pins{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
  .pin{background:#0f172a;border:1px solid #334155;border-radius:6px;padding:6px;text-align:center;font-family:monospace;font-size:12px}
  .pin.on{border-color:#10b981;background:#064e3b;color:#6ee7b7}
  .logbox{background:#020617;border:1px solid #334155;border-radius:6px;padding:8px;height:190px;overflow-y:auto;font-family:ui-monospace,Consolas,monospace;font-size:12px;line-height:1.45;white-space:pre-wrap;color:#94a3b8}
  .muted{color:#94a3b8;font-size:12px}
  .notice{padding:7px 10px;border-radius:6px;font-size:12px;display:none}
  .notice.show{display:block}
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
      <span id="runBadge" class="badge">IDLE</span>
    </div>
    <div class="row">
      <span class="muted">IP:</span>
      <input id="ipInput" type="text" value="192.168.4.1" style="width:140px">
      <button class="btn-primary" onclick="connectBoard()">
        <svg viewBox="0 0 24 24"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>
        Connect
      </button>
    </div>
  </div>

  <div id="notice" class="notice"></div>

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
        <input id="quickStep" type="number" min="1" max="100" value="1" title="Steps">
        <button class="btn-sm" onclick="addCmd('FORWARD')">+ FORWARD</button>
        <button class="btn-sm" onclick="addCmd('BACKWARD')">+ BACKWARD</button>
        <button class="btn-sm" onclick="addCmd('LEFT')">+ LEFT</button>
        <button class="btn-sm" onclick="addCmd('RIGHT')">+ RIGHT</button>
        <button class="btn-sm" onclick="addCmd('STOP')">+ STOP</button>
      </div>

      <textarea id="editor" spellcheck="false" placeholder="FORWARD 3&#10;RIGHT 1&#10;FORWARD 2&#10;LEFT 1&#10;BACKWARD 2"></textarea>

      <div class="row">
        <button class="btn-primary" onclick="saveScript()">
          <svg viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
          Save Flash
        </button>
        <button onclick="loadScript()">
          <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Load
        </button>
        <button class="btn-green" onclick="runScript()">
          <svg viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          Run
        </button>
        <button class="btn-red" onclick="stopRobot()">
          <svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12"/></svg>
          STOP
        </button>
        <button onclick="clearEditor()">Clear</button>
      </div>

      <div class="row" style="border-top:1px solid #334155;padding-top:10px">
        <span class="muted">EEPROM (ms/step):</span>
        <label class="muted">Move <input id="stepMsInput" type="number" min="50" max="10000" value="500"></label>
        <label class="muted">Turn <input id="turnMsInput" type="number" min="50" max="10000" value="300"></label>
        <button class="btn-sm" onclick="saveConfig()">Save EEPROM</button>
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
          <input id="stepModeChk" type="checkbox" onchange="updateModeUi()"> Step Mode
          <input id="manualStep" type="number" min="1" max="100" value="1" style="width:54px">
        </label>
      </div>

      <label class="modebox" style="cursor:pointer">
        <span>โหมดกดค้าง (ปล่อย = หยุด):</span>
        <input id="holdModeChk" type="checkbox" checked onchange="updateModeUi()" style="width:16px;height:16px;cursor:pointer">
      </label>

      <div class="dpad">
        <div></div>
        <button id="btn-FORWARD" onmousedown="handlePadDown('FORWARD',event)" onmouseup="handlePadUp('FORWARD',event)" onmouseleave="handlePadUp('FORWARD',event)" ontouchstart="handlePadDown('FORWARD',event)" ontouchend="handlePadUp('FORWARD',event)" ontouchcancel="handlePadUp('FORWARD',event)">
          <svg viewBox="0 0 24 24"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>
          <span>เดินหน้า</span>
        </button>
        <div></div>

        <button id="btn-LEFT" onmousedown="handlePadDown('LEFT',event)" onmouseup="handlePadUp('LEFT',event)" onmouseleave="handlePadUp('LEFT',event)" ontouchstart="handlePadDown('LEFT',event)" ontouchend="handlePadUp('LEFT',event)" ontouchcancel="handlePadUp('LEFT',event)">
          <svg viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          <span>ซ้าย</span>
        </button>
        <button id="btn-STOP" class="btn-stop" onmousedown="handlePadDown('STOP',event)" onmouseup="handlePadUp('STOP',event)" onmouseleave="handlePadUp('STOP',event)" ontouchstart="handlePadDown('STOP',event)" ontouchend="handlePadUp('STOP',event)" ontouchcancel="handlePadUp('STOP',event)">
          <svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12"/></svg>
          <span>หยุด</span>
        </button>
        <button id="btn-RIGHT" onmousedown="handlePadDown('RIGHT',event)" onmouseup="handlePadUp('RIGHT',event)" onmouseleave="handlePadUp('RIGHT',event)" ontouchstart="handlePadDown('RIGHT',event)" ontouchend="handlePadUp('RIGHT',event)" ontouchcancel="handlePadUp('RIGHT',event)">
          <svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
          <span>ขวา</span>
        </button>

        <div></div>
        <button id="btn-BACKWARD" onmousedown="handlePadDown('BACKWARD',event)" onmouseup="handlePadUp('BACKWARD',event)" onmouseleave="handlePadUp('BACKWARD',event)" ontouchstart="handlePadDown('BACKWARD',event)" ontouchend="handlePadUp('BACKWARD',event)" ontouchcancel="handlePadUp('BACKWARD',event)">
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
          <input id="manualPath" type="text" value="/cmd?action=FORWARD&step=2">
          <button class="btn-primary btn-sm" onclick="sendManualPath()">Send</button>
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
        <button class="btn-sm" onclick="loadLogs()">Refresh</button>
        <button class="btn-sm btn-red" onclick="clearLogs()">Clear Log</button>
      </div>
    </div>
    <div id="logBox" class="logbox">Waiting for connection...</div>
  </div>
</div>

<script>
const $ = id => document.getElementById(id);
let connected = false;
let pollTimer = null;

function baseUrl() {
  const ip = $('ipInput').value.trim() || '192.168.4.1';
  return ip.startsWith('http') ? ip.replace(/\/+$/, '') : 'http://' + ip;
}

function showNotice(msg, isErr) {
  const el = $('notice');
  el.textContent = msg;
  el.className = 'notice show ' + (isErr ? 'err' : 'ok');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 3500);
}

async function api(path, opts) {
  const url = baseUrl() + path;
  $('lastUrl').textContent = 'URL: ' + url;
  const res = await fetch(url, opts);
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(txt || ('HTTP ' + res.status));
  }
  return res;
}

async function connectBoard() {
  try {
    await refreshStatus();
    await loadScript(true);
    await loadLogs();
    connected = true;
    $('connBadge').textContent = 'Connected';
    $('connBadge').className = 'badge ok';
    showNotice('Connected to ' + baseUrl(), false);
    if (!pollTimer) {
      pollTimer = setInterval(() => {
        refreshStatus(true);
        if ($('autoLogChk').checked) loadLogs(true);
      }, 900);
    }
  } catch (e) {
    connected = false;
    $('connBadge').textContent = 'Disconnected';
    $('connBadge').className = 'badge err';
    showNotice('Connect failed: ' + e.message, true);
  }
}

async function refreshStatus(silent) {
  try {
    const res = await fetch(baseUrl() + '/api/status');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    connected = true;
    $('connBadge').textContent = 'Connected';
    $('connBadge').className = 'badge ok';

    const r = data.runner || {};
    const act = data.action || 'STOP';
    $('runBadge').textContent = r.running ? ('RUN ' + r.currentStep + '/' + r.totalSteps + ' (' + act + ')') : act;
    $('runBadge').className = 'badge ' + (r.running ? 'run' : '');

    const p = data.pins || {};
    updatePin('pinD1', 'D1 (M1+)', p.d1);
    updatePin('pinD2', 'D2 (M1-)', p.d2);
    updatePin('pinD5', 'D5 (M2+)', p.d5);
    updatePin('pinD6', 'D6 (M2-)', p.d6);

    const s = data.storage || {};
    if (s.stepMs && document.activeElement !== $('stepMsInput')) $('stepMsInput').value = s.stepMs;
    if (s.turnMs && document.activeElement !== $('turnMsInput')) $('turnMsInput').value = s.turnMs;
    const kbUsed = Math.round((s.fsUsedBytes || 0) / 1024);
    const kbTotal = Math.round((s.fsTotalBytes || 0) / 1024);
    $('flashInfo').textContent = (s.fsReady ? ('Flash FS: ' + kbUsed + '/' + kbTotal + ' KB') : 'Flash FS: off') + ' | EEPROM: ' + (s.eepromSize || 512) + 'B';
  } catch (e) {
    if (!silent) throw e;
    $('connBadge').textContent = 'Disconnected';
    $('connBadge').className = 'badge err';
  }
}

function updatePin(id, label, val) {
  const el = $(id);
  el.textContent = label + ': ' + (val ? 1 : 0);
  el.className = 'pin' + (val ? ' on' : '');
}

function addCmd(cmd) {
  const ed = $('editor');
  const st = Math.max(1, parseInt($('quickStep').value, 10) || 1);
  const line = cmd === 'STOP' ? 'STOP' : (cmd + ' ' + st);
  const prefix = ed.value.trim().length ? '\n' : '';
  ed.value = ed.value.replace(/\s+$/, '') + prefix + line;
}

function clearEditor() {
  $('editor').value = '';
}

async function saveScript() {
  try {
    const res = await api('/api/script', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: $('editor').value
    });
    const d = await res.json();
    showNotice('Saved to Flash (' + (d.count || 0) + ' commands)', false);
    loadLogs(true);
  } catch (e) {
    showNotice('Save error: ' + e.message, true);
  }
}

async function loadScript(silent) {
  try {
    const res = await api('/api/script');
    $('editor').value = await res.text();
    if (!silent) showNotice('Loaded program from Flash', false);
  } catch (e) {
    if (!silent) showNotice('Load error: ' + e.message, true);
  }
}

async function runScript() {
  try {
    await api('/api/run', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: $('editor').value
    });
    showNotice('Running steps...', false);
    refreshStatus(true);
    loadLogs(true);
  } catch (e) {
    showNotice('Run error: ' + e.message, true);
  }
}

async function stopRobot() {
  try {
    await api('/api/stop', { method: 'POST' });
    refreshStatus(true);
    loadLogs(true);
  } catch (e) {
    showNotice('Stop error: ' + e.message, true);
  }
}

async function saveConfig() {
  const stepMs = parseInt($('stepMsInput').value, 10) || 500;
  const turnMs = parseInt($('turnMsInput').value, 10) || 300;
  try {
    await api('/api/config?stepMs=' + stepMs + '&turnMs=' + turnMs, { method: 'POST' });
    showNotice('Saved EEPROM config (stepMs=' + stepMs + ', turnMs=' + turnMs + ')', false);
    loadLogs(true);
  } catch (e) {
    showNotice('EEPROM save error: ' + e.message, true);
  }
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
  $('holdModeChk').disabled = stepMode;
  if (stepMode) {
    $('modeLabel').textContent = 'โหมด Step (วิ่งตามจำนวน Step แล้วหยุด)';
  } else if (holdMode) {
    $('modeLabel').textContent = 'โหมดกดค้าง (ปล่อย = หยุด)';
  } else {
    $('modeLabel').textContent = 'โหมดหมุนตลอด (กดค้างหรือไม่ค้าง มอเตอร์จะวิ่งต่อจนกว่าจะกด หยุด / Space)';
  }
}

async function sendManualAction(dir) {
  if (dir === 'STOP') {
    $('manualPath').value = '/cmd?action=STOP';
    return stopRobot();
  }
  const isStep = $('stepModeChk').checked;
  const st = Math.max(1, parseInt($('manualStep').value, 10) || 1);
  const path = isStep ? ('/cmd?action=' + dir + '&step=' + st) : ('/cmd?action=' + dir);
  $('manualPath').value = path;
  try {
    await api(path);
    refreshStatus(true);
  } catch (e) {
    showNotice('Cmd error: ' + e.message, true);
  }
}

function handlePadDown(dir, ev) {
  if (ev && ev.type === 'touchstart') ev.preventDefault();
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

window.addEventListener('keydown', e => {
  if (isEditableTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
  const action = KEY_ACTION_MAP[e.code];
  if (!action) return;
  e.preventDefault();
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

async function sendManualPath() {
  let path = $('manualPath').value.trim();
  if (!path) return;
  if (!path.startsWith('/')) path = '/' + path;
  try {
    const res = await api(path);
    const txt = await res.text();
    showNotice('Sent ' + path + ' -> ' + txt, false);
    refreshStatus(true);
    loadLogs(true);
  } catch (e) {
    showNotice('Request failed: ' + e.message, true);
  }
}

async function loadLogs(silent) {
  try {
    const res = await fetch(baseUrl() + '/api/logs');
    if (!res.ok) return;
    const txt = await res.text();
    const box = $('logBox');
    const atBottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 24;
    box.textContent = txt || '(no logs yet)';
    if (atBottom) box.scrollTop = box.scrollHeight;
  } catch (e) {
    if (!silent) showNotice('Log error: ' + e.message, true);
  }
}

async function clearLogs() {
  try {
    await api('/api/logs/clear', { method: 'POST' });
    $('logBox').textContent = '(cleared)';
    showNotice('Logs cleared', false);
  } catch (e) {
    showNotice('Clear log error: ' + e.message, true);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  if (window.location.hostname) {
    $('ipInput').value = window.location.host;
  }
  updateModeUi();
  connectBoard();
});
</script>
</body>
</html>)rawliteral";

#endif
