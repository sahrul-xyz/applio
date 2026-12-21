const TONES = {
  blue: 'bg-[#d9e7ff] text-[#2b63e8]',
  purple: 'bg-[#e8dcff] text-[#7050e0]',
  sky: 'bg-[#d9ecff] text-[#2f80d8]',
  amber: 'bg-[#fff1c7] text-[#e4a008]',
  green: 'bg-[#dbf3e2] text-[#2e9d4f]',
  rose: 'bg-[#ffe0e7] text-[#ef476f]',
}

export default function StatCard({ label, value, icon: Icon, tone = 'blue' }) {
  const toneClass = TONES[tone] ?? TONES.blue

  return (
    <div className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-[22px] border border-white/70 bg-white/35 p-3 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_18px_40px_-30px_rgba(43,73,180,0.55)] backdrop-blur-md transition-[transform,background-color] duration-150 ease-out hover:-translate-y-0.5 hover:bg-white/45 sm:min-h-0 sm:flex-row sm:justify-start sm:gap-4 sm:p-6 sm:text-left">
      {Icon && (
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full sm:h-16 sm:w-16 ${toneClass}`}
        >
          <Icon size={24} weight="fill" className="sm:h-[30px] sm:w-[30px]" aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0">
        <p className="whitespace-nowrap text-sm font-bold text-ink sm:text-base">{label}</p>
        <p className="mt-1 font-display text-[26px] font-extrabold leading-none text-ink tabular-nums sm:text-[36px]">
          {value}
        </p>
      </div>
    </div>
  )
}
