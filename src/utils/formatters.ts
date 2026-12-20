export function formatWatts(watts: number): string {
  if (!Number.isFinite(watts)) return '0 W';
  if (Math.abs(watts) >= 1000) {
    return `${(watts / 1000).toFixed(2)} kW`;
  }
  return `${Math.round(watts).toLocaleString('en-IN')} W`;
}

export function formatWattsExact(watts: number): string {
  if (!Number.isFinite(watts)) return '0 W';
  return `${watts.toFixed(watts >= 100 ? 0 : 1)} W`;
}

export function formatKwh(kwh: number, decimals = 2): string {
  if (!Number.isFinite(kwh)) return '0.00 kWh';
  return `${kwh.toFixed(decimals)} kWh`;
}

export function formatInr(amount: number, decimals = 2): string {
  if (!Number.isFinite(amount)) return '₹0.00';
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatPercent(value: number, withSign = false): string {
  if (!Number.isFinite(value)) return '0.0%';
  const prefix = withSign && value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(1)}%`;
}

export function formatTimeShort(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso.slice(0, 16);
  return dt.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatDateTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function slugifyApplianceName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}
