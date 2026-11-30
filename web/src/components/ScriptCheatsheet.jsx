import React from 'react';

const CODE_CHIP_CLASS = 'rounded bg-slate-800 px-1 py-0.5 font-mono text-sky-400';

export default function ScriptCheatsheet() {
  return (
    <div className="rounded-md border-l-3 border-sky-400 bg-sky-400/5 px-2.5 py-2 text-xs leading-relaxed text-slate-400">
      <b className="text-slate-200">การเคลื่อนที่ &amp; เวลา:</b>{' '}
      <code className={CODE_CHIP_CLASS}>movement.forward(2m)</code>{' '}
      <code className={CODE_CHIP_CLASS}>movement.backward(1.5s)</code>{' '}
      <code className={CODE_CHIP_CLASS}>movement.left(90)</code>{' '}
      <code className={CODE_CHIP_CLASS}>movement.right(90)</code>{' '}
      <code className={CODE_CHIP_CLASS}>movement.stop()</code>{' '}
      <code className={CODE_CHIP_CLASS}>wait(1s)</code>
      <br />
      <b className="text-slate-200">โปรแกรมมิ่ง:</b>{' '}
      <code className={CODE_CHIP_CLASS}>let x = 50cm;</code>{' '}
      <code className={CODE_CHIP_CLASS}>if (d &lt; 20) &#123; ... &#125; else &#123; ... &#125;</code>{' '}
      <code className={CODE_CHIP_CLASS}>repeat(4) &#123; ... &#125;</code>{' '}
      <code className={CODE_CHIP_CLASS}>for(let i=0; i&lt;3; i++)</code>{' '}
      <code className={CODE_CHIP_CLASS}>while(...)</code>
      <br />
      <b className="text-slate-200">เซนเซอร์ (JSON &#123;&quot;key&quot;:&quot;value&quot;&#125;) &amp; คีย์บอร์ด:</b>{' '}
      <code className={CODE_CHIP_CLASS}>sensor.get(&quot;distance&quot;)</code>{' '}
      <code className={CODE_CHIP_CLASS}>sensor.put(&quot;key&quot;, val)</code>{' '}
      <code className={CODE_CHIP_CLASS}>keyboard.isPressed(&quot;W&quot;)</code>{' '}
      <code className={CODE_CHIP_CLASS}>keyboard.wait(&quot;Space&quot;)</code>{' '}
      <code className={CODE_CHIP_CLASS}>log(x)</code>
    </div>
  );
}
