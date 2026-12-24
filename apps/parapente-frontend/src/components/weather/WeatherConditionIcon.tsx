import {
  CircleHelp,
  Cloud,
  CloudDrizzle,
  CloudRain,
  CloudSun,
  Sun,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { tv } from 'tailwind-variants';

interface WeatherConditionIconProps {
  precipitationMm?: number | null;
  cloudCoverPercent?: number | null;
  className?: string;
}

type WeatherCondition =
  | 'sunny'
  | 'partlyCloudy'
  | 'cloudy'
  | 'drizzle'
  | 'rain'
  | 'unknown';

const getWeatherCondition = (
  precipitationMm: number | null | undefined,
  cloudCoverPercent: number | null | undefined
): WeatherCondition => {
  if (precipitationMm != null && precipitationMm >= 1) return 'rain';
  if (precipitationMm != null && precipitationMm > 0) return 'drizzle';
  if (cloudCoverPercent == null) return 'unknown';
  if (cloudCoverPercent >= 80) return 'cloudy';
  if (cloudCoverPercent >= 35) return 'partlyCloudy';
  return 'sunny';
};

const CONDITION_ICONS = {
  sunny: Sun,
  partlyCloudy: CloudSun,
  cloudy: Cloud,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  unknown: CircleHelp,
} satisfies Record<WeatherCondition, typeof Sun>;

const conditionIconStyles = tv({
  base: 'inline-flex shrink-0',
  variants: {
    condition: {
      sunny: 'text-amber-500',
      partlyCloudy: 'text-sky-500',
      cloudy: 'text-slate-500 dark:text-slate-300',
      drizzle: 'text-cyan-600 dark:text-cyan-300',
      rain: 'text-blue-600 dark:text-blue-300',
      unknown: 'text-slate-400 dark:text-slate-500',
    },
  },
});

export default function WeatherConditionIcon({
  precipitationMm,
  cloudCoverPercent,
  className = 'h-5 w-5',
}: WeatherConditionIconProps) {
  const { t } = useTranslation();
  const condition = getWeatherCondition(precipitationMm, cloudCoverPercent);
  const Icon = CONDITION_ICONS[condition];
  const label = t(`weather.conditions.${condition}`);

  return (
    <span title={label} className={conditionIconStyles({ condition })}>
      <Icon className={className} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
