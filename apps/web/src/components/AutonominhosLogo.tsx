export function AutonominhosSymbol({ size = 40 }: { size?: number }) {
  return (
    <span
      className="relative inline-block shrink-0"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <img
        src="/brand/sun.svg"
        alt=""
        width={28}
        height={28}
        className="absolute"
        style={{
          left: '74.22%',
          top: '13.28%',
          width: '10.94%',
          height: '10.94%',
        }}
      />
      <img
        src="/brand/sprout.svg"
        alt=""
        width={139}
        height={115}
        className="absolute"
        style={{
          left: '21.97%',
          top: '30.22%',
          width: '54.26%',
          height: '44.78%',
        }}
      />
      <img
        src="/brand/soil.svg"
        alt=""
        width={140}
        height={50}
        className="absolute"
        style={{
          left: '22.7%',
          top: '66.41%',
          width: '54.6%',
          height: '19.53%',
        }}
      />
    </span>
  );
}

export function AutonominhosLogo() {
  return (
    <div className="inline-flex items-center gap-2.5" aria-label="Autonominhos">
      <AutonominhosSymbol size={40} />
      <span className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-[28px]">
        autonom<span className="text-accent">inhos</span>
      </span>
    </div>
  );
}
