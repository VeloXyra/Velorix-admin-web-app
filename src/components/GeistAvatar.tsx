import React, { useEffect, useState } from 'react';
import { getAvatarInitials } from '../utils/velorixLogic';

export type GeistAvatarSize = 24 | 28 | 32 | 36 | 40 | 48;

const SIZE_CLASSES: Record<GeistAvatarSize, string> = {
  24: 'w-6 h-6 text-[10px]',
  28: 'w-7 h-7 text-[11px]',
  32: 'w-8 h-8 text-xs',
  36: 'w-9 h-9 text-xs',
  40: 'w-10 h-10 text-sm',
  48: 'w-12 h-12 text-base',
};

interface GeistAvatarProps {
  name: string;
  src?: string;
  size?: GeistAvatarSize;
  badgeTone?: 'emerald' | 'amber' | 'red' | 'neutral';
  className?: string;
}

export const GeistAvatar: React.FC<GeistAvatarProps> = ({
  name,
  src,
  size = 32,
  badgeTone,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const initials = getAvatarInitials(name);
  const sizeClass = SIZE_CLASSES[size];

  return (
    <span className={`relative inline-flex shrink-0 select-none ${className}`}>
      {src && !imgFailed ? (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`${sizeClass} rounded-full object-cover border border-[#DEDEDE] dark:border-[#2E2E2E] bg-[#F2F2F2] dark:bg-[#1A1A1A]`}
        />
      ) : (
        <span
          aria-label={name}
          className={`${sizeClass} inline-flex items-center justify-center rounded-full font-mono font-semibold tracking-tight bg-[#EBEBEB] dark:bg-[#1F1F1F] text-[#171717] dark:text-[#EDEDED] border border-[#DCDCDC] dark:border-[#333333]`}
        >
          {initials}
        </span>
      )}
      {badgeTone && (
        <span
          aria-hidden="true"
          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-black ${
            badgeTone === 'emerald'
              ? 'bg-emerald-500'
              : badgeTone === 'amber'
              ? 'bg-amber-500'
              : badgeTone === 'red'
              ? 'bg-red-500'
              : 'bg-[#8F8F8F] dark:bg-[#666666]'
          }`}
        />
      )}
    </span>
  );
};

interface GeistAvatarGroupProps {
  members: Array<{ id: string; name: string; src?: string }>;
  size?: GeistAvatarSize;
  limit?: number;
}

export const GeistAvatarGroup: React.FC<GeistAvatarGroupProps> = ({
  members,
  size = 24,
  limit = 4,
}) => {
  const visible = members.slice(0, limit);
  const overflow = Math.max(0, members.length - visible.length);
  const sizeClass = SIZE_CLASSES[size];

  return (
    <div className="inline-flex items-center -space-x-2">
      {visible.map((m) => (
        <span
          key={m.id}
          title={m.name}
          className="inline-flex rounded-full ring-2 ring-white dark:ring-black"
        >
          <GeistAvatar name={m.name} src={m.src} size={size} />
        </span>
      ))}
      {overflow > 0 && (
        <span
          className={`${sizeClass} inline-flex items-center justify-center rounded-full ring-2 ring-white dark:ring-black font-mono font-semibold bg-[#E6E6E6] dark:bg-[#292929] text-[#171717] dark:text-[#EDEDED] border border-[#DCDCDC] dark:border-[#3A3A3A]`}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
};

interface GeistGaugeProps {
  value: number;
  label?: string;
  tone?: 'emerald' | 'amber' | 'red' | 'neutral';
  size?: number;
}

export const GeistGauge: React.FC<GeistGaugeProps> = ({
  value,
  label,
  tone = 'emerald',
  size = 36,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const strokeWidth = 3.2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const strokeClass =
    tone === 'emerald'
      ? 'text-emerald-500'
      : tone === 'amber'
      ? 'text-amber-500'
      : tone === 'red'
      ? 'text-red-500'
      : 'text-[#171717] dark:text-[#EDEDED]';

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={label ? `${label}: ${clamped}%` : `${clamped}%`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-[#EBEBEB] dark:text-[#242424]"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          className={strokeClass}
        />
      </svg>
      <span className="absolute text-[10px] font-mono font-semibold tabular-nums text-[#171717] dark:text-[#EDEDED]">
        {clamped}
      </span>
    </div>
  );
};
