import React from 'react';
import { Wifi } from 'lucide-react';

interface IPhoneFrameProps {
  children: React.ReactNode;
  clockTime?: string;
  airplaneMode?: boolean;
  frameEnabled?: boolean;
}

export const IPhoneFrame: React.FC<IPhoneFrameProps> = ({
  children,
  clockTime = '9:41',
  airplaneMode = false,
  frameEnabled = true,
}) => {
  return (
    <div
      className={
        frameEnabled
          ? 'relative mx-auto w-full max-w-[393px] h-[852px] max-h-[92vh] sm:rounded-[54px] sm:border-[6px] sm:border-[#2a2a30] sm:shadow-[0_28px_80px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,255,255,0.12)] bg-black overflow-hidden flex flex-col select-none'
          : 'relative mx-auto w-full max-w-[460px] h-dvh sm:h-[92vh] sm:rounded-[32px] sm:border sm:border-white/10 bg-black overflow-hidden flex flex-col select-none'
      }
    >
      {/* iOS Status Bar */}
      <div className="relative z-40 flex items-center justify-between px-7 pt-3.5 pb-2 text-white shrink-0 bg-black/80 backdrop-blur-md">
        <span className="text-[15px] font-semibold tracking-tight tabular-nums">{clockTime}</span>

        {/* Dynamic Island */}
        {frameEnabled && (
          <div className="absolute left-1/2 -translate-x-1/2 top-2.5 w-[116px] h-[32px] bg-black rounded-full border border-white/[0.06] shadow-inner flex items-center justify-end pr-3">
            <div className="w-2.5 h-2.5 rounded-full bg-[#111528] ring-1 ring-white/10" />
          </div>
        )}

        {/* Signal / Wi-Fi / Battery */}
        <div className="flex items-center gap-1.5">
          {airplaneMode ? (
            <span className="text-[11px] font-medium text-amber-400 tracking-tight">✈︎</span>
          ) : (
            <div className="flex items-end gap-[2px] h-3">
              <span className="w-[3px] h-1 bg-white rounded-[1px]" />
              <span className="w-[3px] h-1.5 bg-white rounded-[1px]" />
              <span className="w-[3px] h-2 bg-white rounded-[1px]" />
              <span className="w-[3px] h-2.5 bg-white rounded-[1px]" />
            </div>
          )}
          <Wifi className={`w-3.5 h-3.5 ${airplaneMode ? 'text-white/35' : 'text-white'}`} strokeWidth={2.3} />
          {/* Battery */}
          <div className="flex items-center">
            <div className="w-[22px] h-[11px] rounded-[3.5px] border border-white/80 p-[1.5px] flex items-center">
              <div className="w-full h-full bg-white rounded-[1.5px]" />
            </div>
            <div className="w-[1.5px] h-[4px] bg-white/70 rounded-r-sm ml-[1px]" />
          </div>
        </div>
      </div>

      {/* App Content */}
      <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">{children}</div>

      {/* iOS Home Indicator */}
      <div className="relative z-40 py-2 bg-black/90 flex justify-center shrink-0">
        <div className="w-[134px] h-[4.5px] rounded-full bg-white/85" />
      </div>
    </div>
  );
};
