import type { TimeSeriesReading } from '../types/energy';

// Seeded pseudo-random generator for reproducible synthetic demonstration data
function createSeededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates 48 synthetic 30-minute interval readings spanning 24 hours.
 * Explicitly labeled as synthetic demonstration data across the UI.
 */
export function generateSyntheticDemoReadings(referenceDate?: Date): TimeSeriesReading[] {
  const rand = createSeededRandom(20260419);
  const now = referenceDate ? new Date(referenceDate) : new Date();
  // Round back to nearest 30 minutes
  now.setSeconds(0, 0);
  const mins = now.getMinutes();
  now.setMinutes(mins >= 30 ? 30 : 0);

  const readings: TimeSeriesReading[] = [];
  const totalPoints = 48; // 24 hours at 30-minute intervals

  for (let i = totalPoints - 1; i >= 0; i--) {
    const dt = new Date(now.getTime() - i * 30 * 60 * 1000);
    const hour = dt.getHours() + dt.getMinutes() / 60;
    const isEvening = hour >= 18 && hour <= 23;
    const isAfternoon = hour >= 12 && hour < 17;
    const isMorning = hour >= 6.5 && hour <= 9.5;
    const isNight = hour >= 0 && hour < 6;

    // Refrigerator cycles continuously (~95-175 W), with an intentional late-day anomaly spike
    let refrigerator = Math.round(115 + (Math.sin(hour * 2.1) > 0 ? 40 : -15) + rand() * 14);
    if (i >= 2 && i <= 5) {
      // Simulate unusual sustained elevated draw for Isolation Forest demo
      refrigerator = Math.round(252 + rand() * 26);
    }

    // AC peaks afternoon and late evening
    let ac = 12; // standby
    if (isAfternoon) {
      ac = Math.round(1420 + (rand() - 0.3) * 180);
    } else if (isEvening) {
      ac = Math.round(1490 + (rand() - 0.2) * 210);
    } else if (hour >= 23 || hour < 2) {
      ac = Math.round(920 + rand() * 120);
    }
    if (i === 4 || i === 3) {
      // Brief excessive AC surge for anomaly demonstration
      ac = Math.round(1960 + rand() * 120);
    }

    // Ceiling Fans (2 fans * ~70W)
    const fan =
      isNight || isAfternoon || isEvening
        ? Math.round(132 + (rand() - 0.5) * 16)
        : Math.round(68 + (rand() - 0.5) * 8);

    // Television
    const television =
      isEvening || (hour >= 13 && hour <= 15)
        ? Math.round(98 + (rand() - 0.5) * 14)
        : 6; // standby

    // Washing machine runs morning cycle
    const washing_machine =
      hour >= 8 && hour <= 9.5
        ? Math.round(470 + (rand() - 0.4) * 90)
        : 4;

    // Water heater runs morning bath window
    let water_heater =
      hour >= 7 && hour <= 8
        ? Math.round(1950 + (rand() - 0.5) * 130)
        : 4;
    if (i === 1) {
      // Unusual midday heating spike
      water_heater = Math.round(2340 + rand() * 90);
    }

    // Microwave short cooking bursts
    const microwave =
      (hour >= 7.5 && hour <= 8) || (hour >= 13 && hour <= 13.5) || (hour >= 20 && hour <= 20.5)
        ? Math.round(1040 + rand() * 110)
        : 4;

    // Lighting higher in evening/early morning
    const lighting =
      isEvening || (hour >= 5.5 && hour < 7)
        ? Math.round(88 + (rand() - 0.5) * 18)
        : isNight
          ? 10
          : 22;

    // Electric Iron (occasional morning press)
    const iron = hour >= 9.5 && hour <= 10 ? Math.round(1180 + rand() * 60) : 0;

    // Water pump (morning tank fill)
    const water_pump = hour >= 6.5 && hour <= 7 ? Math.round(740 + rand() * 45) : 0;

    // Computer & laptop
    const computer =
      hour >= 9 && hour <= 19
        ? Math.round(112 + (rand() - 0.5) * 24)
        : isEvening
          ? Math.round(78 + rand() * 18)
          : 7;

    const appliances: Record<string, number> = {
      refrigerator,
      ac,
      washing_machine,
      television,
      fan,
      water_heater,
      microwave,
      iron,
      lighting,
      water_pump,
      computer,
    };

    const totalPowerW = Object.values(appliances).reduce((sum, val) => sum + val, 0);
    const voltageV = Number((228 + (rand() - 0.5) * 8).toFixed(1));
    const powerFactor = Number((0.86 + (rand() - 0.3) * 0.08).toFixed(2));
    const currentA = Number((totalPowerW / (voltageV * powerFactor)).toFixed(2));
    const temperatureC = Number(
      (27 + (isAfternoon ? 7 : isEvening ? 4 : isNight ? -2 : 1) + (rand() - 0.5) * 1.4).toFixed(1),
    );

    readings.push({
      timestamp: dt.toISOString(),
      epochMs: dt.getTime(),
      totalPowerW,
      voltageV,
      currentA,
      powerFactor,
      temperatureC,
      appliances,
    });
  }

  return readings;
}

/**
 * Generates a realistic downloadable synthetic sample household CSV file
 * supporting Format A (wide appliance-level dataset).
 */
export function buildSampleHouseholdCsv(): string {
  const rand = createSeededRandom(987654);
  const start = new Date('2026-10-15T00:00:00');
  const lines: string[] = [
    'timestamp,refrigerator_power,ac_power,fan_power,tv_power,washing_machine_power,lighting_power,water_heater_power,voltage,current,power_factor,ambient_temp_c',
  ];

  // 7 days at 1-hour resolution = 168 records
  for (let i = 0; i < 168; i++) {
    const dt = new Date(start.getTime() + i * 3600 * 1000);
    const hour = dt.getHours();
    const isWeekend = dt.getDay() === 0 || dt.getDay() === 6;

    let ref = Math.round(118 + (hour % 3 === 0 ? 35 : -10) + rand() * 16);
    if (i >= 112 && i <= 118) ref = Math.round(258 + rand() * 28); // anomalous refrigerator stretch

    let ac = 12;
    if (hour >= 13 && hour <= 17) ac = Math.round(1450 + rand() * 180);
    else if (hour >= 19 && hour <= 23) ac = Math.round(1380 + rand() * 210);
    else if (isWeekend && hour >= 11 && hour <= 12) ac = Math.round(1320 + rand() * 150);
    if (i === 138 || i === 139) ac = Math.round(1990 + rand() * 110); // AC spike

    const fan =
      hour >= 20 || hour <= 6 || (hour >= 12 && hour <= 18)
        ? Math.round(136 + (rand() - 0.5) * 14)
        : Math.round(68 + (rand() - 0.5) * 8);

    const tv =
      (hour >= 18 && hour <= 22) || (isWeekend && hour >= 14 && hour <= 16)
        ? Math.round(98 + rand() * 12)
        : 6;

    const wm = hour === 8 && (i % 48 < 24 || isWeekend) ? Math.round(485 + rand() * 80) : 4;
    const lights = hour >= 18 && hour <= 23 ? Math.round(88 + rand() * 16) : hour < 6 ? 12 : 20;
    const wh = hour === 7 ? Math.round(1980 + rand() * 120) : i === 125 ? 2360 : 4;

    const totalW = ref + ac + fan + tv + wm + lights + wh;
    const voltage = Number((230 + (rand() - 0.5) * 7).toFixed(1));
    const pf = Number((0.88 + (rand() - 0.5) * 0.08).toFixed(2));
    const current = Number((totalW / (voltage * pf)).toFixed(2));
    const temp = Number((26 + (hour >= 12 && hour <= 16 ? 7 : hour <= 5 ? -2 : 2) + rand()).toFixed(1));

    const ts = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')} ${String(dt.getHours()).padStart(2, '0')}:00:00`;
    lines.push(`${ts},${ref},${ac},${fan},${tv},${wm},${lights},${wh},${voltage},${current},${pf},${temp}`);
  }

  return lines.join('\n');
}

/**
 * Generates a synthetic Long-Format CSV sample (Format B) for testing.
 */
export function buildSampleLongFormatCsv(): string {
  const start = new Date('2026-10-18T08:00:00');
  const lines = ['timestamp,appliance,power,energy,voltage,current'];
  const apps = [
    { name: 'Refrigerator', base: 145 },
    { name: 'Air Conditioner', base: 1520 },
    { name: 'Ceiling Fan', base: 72 },
    { name: 'Television', base: 102 },
    { name: 'Washing Machine', base: 495 },
    { name: 'Lighting', base: 86 },
  ];

  for (let h = 0; h < 24; h++) {
    const dt = new Date(start.getTime() + h * 3600 * 1000);
    const ts = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')} ${String(dt.getHours()).padStart(2, '0')}:00:00`;
    apps.forEach((a, idx) => {
      const activeFactor =
        a.name === 'Refrigerator'
          ? 0.9 + (h % 3) * 0.12
          : a.name === 'Air Conditioner'
            ? h >= 6 && h <= 14
              ? 1.05
              : 0.02
            : a.name === 'Washing Machine'
              ? h === 1 || h === 2
                ? 1.0
                : 0.01
              : 0.8 + ((h + idx) % 4) * 0.08;
      const power = Number((a.base * activeFactor).toFixed(1));
      const energy = Number((power / 1000).toFixed(4));
      const voltage = Number((229.5 + (h % 5) * 0.7).toFixed(1));
      const current = Number((power / (voltage * 0.9)).toFixed(2));
      lines.push(`${ts},${a.name},${power},${energy},${voltage},${current}`);
    });
  }
  return lines.join('\n');
}
