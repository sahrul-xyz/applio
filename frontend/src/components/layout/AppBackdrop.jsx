export default function AppBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute -left-40 bottom-[-18%] h-[62vh] w-[58vw] rounded-full bg-white/30 blur-3xl" />
      <div className="absolute right-[-18%] top-[-22%] h-[55vh] w-[55vw] rounded-full bg-white/35 blur-3xl" />
      <div className="absolute bottom-[-28%] left-[36%] h-[48vh] w-[60vw] rotate-[-7deg] rounded-[50%] bg-[#7f9fff]/35 blur-3xl" />

      <svg
        className="absolute bottom-0 right-0 h-[44vh] w-[80vw] opacity-90"
        viewBox="0 0 1280 420"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="wave-light" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#b6c8ff" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id="wave-mid" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7f9dff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#4164e8" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id="wave-deep" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5477f2" stopOpacity="0.5" />
            <stop offset="55%" stopColor="#3154dd" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#6f8ef8" stopOpacity="0.45" />
          </linearGradient>
        </defs>
        <path
          d="M0 265 C210 165 380 200 560 280 C770 374 930 360 1280 172 L1280 420 L0 420 Z"
          fill="url(#wave-light)"
        />
        <path
          d="M190 420 C420 310 590 288 770 345 C955 404 1090 380 1280 305 L1280 420 Z"
          fill="url(#wave-mid)"
        />
        <path
          d="M400 420 C610 356 790 340 955 378 C1080 406 1180 404 1280 372 L1280 420 Z"
          fill="url(#wave-deep)"
        />
        <path
          d="M0 265 C210 165 380 200 560 280 C770 374 930 360 1280 172"
          fill="none"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="1.5"
        />
        <path
          d="M190 420 C420 310 590 288 770 345 C955 404 1090 380 1280 305"
          fill="none"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  )
}
