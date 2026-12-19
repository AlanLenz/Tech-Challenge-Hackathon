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

const WORDMARK_SIZES = {
  md: 'text-2xl sm:text-[28px]',
  /** Figma "Web · Painel / Menu": símbolo 36px, wordmark 23,4px. */
  sm: 'text-[1.4625rem]',
} as const;

export function AutonominhosLogo({ size = 'md' }: { size?: keyof typeof WORDMARK_SIZES }) {
  return (
    <div
      className={`inline-flex items-center ${size === 'sm' ? 'gap-1.5' : 'gap-2.5'}`}
      aria-label="Autonominhos"
    >
      <AutonominhosSymbol size={size === 'sm' ? 36 : 40} />
      <span
        className={`font-display font-extrabold tracking-tight text-ink ${WORDMARK_SIZES[size]}`}
      >
        autonom<span className="text-accent">inhos</span>
      </span>
    </div>
  );
}
