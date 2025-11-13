interface PerformanceMark {
  name: string;
  startTime: number;
  duration?: number;
}

class PerformanceMonitor {
  private marks: Map<string, PerformanceMark> = new Map();
  private measurements: PerformanceMark[] = [];

  start(name: string): void {
    this.marks.set(name, {
      name,
      startTime: performance.now()
    });
  }

  end(name: string): number | null {
    const mark = this.marks.get(name);

    if (!mark) {
      console.warn(`No mark found for: ${name}`);
      return null;
    }

    const duration = performance.now() - mark.startTime;

    const measurement: PerformanceMark = {
      ...mark,
      duration
    };

    this.measurements.push(measurement);
    this.marks.delete(name);

    if (duration > 1000) {
      console.warn(`Slow operation detected: ${name} took ${duration.toFixed(2)}ms`);
    }

    return duration;
  }

  measure<T>(name: string, fn: () => T): T {
    this.start(name);
    try {
      const result = fn();
      return result;
    } finally {
      this.end(name);
    }
  }

  async measureAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
    this.start(name);
    try {
      const result = await fn();
      return result;
    } finally {
      this.end(name);
    }
  }

  getMeasurements(): PerformanceMark[] {
    return [...this.measurements];
  }

  getAverageTime(name: string): number | null {
    const filtered = this.measurements.filter(m => m.name === name && m.duration);

    if (filtered.length === 0) return null;

    const sum = filtered.reduce((acc, m) => acc + (m.duration || 0), 0);
    return sum / filtered.length;
  }

  clearMeasurements(): void {
    this.measurements = [];
  }

  report(): void {
    console.group('Performance Report');

    const groupedByName = this.measurements.reduce((acc, m) => {
      if (!acc[m.name]) {
        acc[m.name] = [];
      }
      acc[m.name].push(m.duration || 0);
      return acc;
    }, {} as Record<string, number[]>);

    Object.entries(groupedByName).forEach(([name, durations]) => {
      const avg = durations.reduce((a, b) => a + b, 0) / durations.length;
      const min = Math.min(...durations);
      const max = Math.max(...durations);

      console.log(`${name}:`, {
        count: durations.length,
        avg: `${avg.toFixed(2)}ms`,
        min: `${min.toFixed(2)}ms`,
        max: `${max.toFixed(2)}ms`
      });
    });

    console.groupEnd();
  }
}

export const performanceMonitor = new PerformanceMonitor();

export const measureRender = (componentName: string) => {
  return {
    onMount: () => performanceMonitor.start(`${componentName}:mount`),
    onUnmount: () => performanceMonitor.end(`${componentName}:mount`)
  };
};

export const debounce = <T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout | null = null;

  return (...args: Parameters<T>) => {
    if (timeout) {
      clearTimeout(timeout);
    }

    timeout = setTimeout(() => {
      func(...args);
    }, wait);
  };
};

export const throttle = <T extends (...args: unknown[]) => unknown>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean;

  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
      }, limit);
    }
  };
};

export const memoize = <T extends (...args: unknown[]) => unknown>(
  func: T,
  resolver?: (...args: Parameters<T>) => string
): T => {
  const cache = new Map<string, ReturnType<T>>();

  return ((...args: Parameters<T>) => {
    const key = resolver ? resolver(...args) : JSON.stringify(args);

    if (cache.has(key)) {
      return cache.get(key);
    }

    const result = func(...args) as ReturnType<T>;
    cache.set(key, result);

    return result;
  }) as T;
};
