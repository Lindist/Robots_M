import React from 'react';
import { Bot } from 'lucide-react';

export default function AppHeader() {
  return (
    <header className="mb-4 text-center">
      <div className="inline-flex items-center justify-center gap-2.5">
        <Bot className="h-7 w-7 text-sky-400" />
        <h1 className="bg-gradient-to-br from-sky-400 to-indigo-400 bg-clip-text text-[1.7rem] font-bold text-transparent">
          ESP8266 Robot Web IDE
        </h1>
      </div>
      <p className="mt-0.5 text-sm text-slate-400">
        เขียนโปรแกรม + จำลอง + คอมไพล์ Bytecode ลงบอร์ดจริง | รองรับตัวแปร ลูป เงื่อนไข เซนเซอร์ คีย์บอร์ด
      </p>
    </header>
  );
}
