export const DEFAULT_CALIBRATION = {
  meter: 1500,
  cm: 15,
  turn: 600,
};

export const INITIAL_PINS = {
  d1: 0,
  d2: 0,
  d5: 0,
  d6: 0,
};

export const PIN_LIST = [
  { key: 'd1', label: 'D1' },
  { key: 'd2', label: 'D2' },
  { key: 'd5', label: 'D5' },
  { key: 'd6', label: 'D6' },
];

export const ACTION_PIN_MAP = {
  FORWARD: { d1: 1, d2: 0, d5: 1, d6: 0 },
  BACKWARD: { d1: 0, d2: 1, d5: 0, d6: 1 },
  LEFT: { d1: 0, d2: 1, d5: 1, d6: 0 },
  RIGHT: { d1: 1, d2: 0, d5: 0, d6: 1 },
  STOP: { d1: 0, d2: 0, d5: 0, d6: 0 },
};

export const KEY_ACTION_MAP = {
  KeyW: 'FORWARD',
  ArrowUp: 'FORWARD',
  KeyS: 'BACKWARD',
  ArrowDown: 'BACKWARD',
  KeyA: 'LEFT',
  ArrowLeft: 'LEFT',
  KeyD: 'RIGHT',
  ArrowRight: 'RIGHT',
  Space: 'STOP',
};

export const DEFAULT_SENSORS = {
  distance: 100,
  d0: 0,
  a0: 512,
};

export const DEFAULT_SCRIPT = `// เขียนชุดคำสั่งหุ่นยนต์ที่นี่
let speedDist = 50cm;

movement.forward(2m);
movement.right(90);
wait(1s);
movement.forward(speedDist);
movement.left(90);
movement.backward(1.5s);
movement.stop();`;
