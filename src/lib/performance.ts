import { captureMessage } from './sentry';

interface PerformanceMetric {
  name: string;
  value: number;
  timestamp: number;
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private observers: PerformanceObserver[] = [];

  constructor() {
    this.initObservers();
  }

  private initObservers() {
    // Monitora Largest Contentful Paint (LCP)
    if ('PerformanceObserver' in window) {
      try {
        const lcpObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const lastEntry = entries[entries.length - 1];
          this.recordMetric('LCP', lastEntry.startTime);

          if (lastEntry.startTime > 2500) {
            captureMessage(`Slow LCP detected: ${lastEntry.startTime.toFixed(2)}ms`, 'warning');
          }
        });
        lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
        this.observers.push(lcpObserver);

        // Monitora First Input Delay (FID)
        const fidObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          entries.forEach((entry: any) => {
            this.recordMetric('FID', entry.processingStart - entry.startTime);

            if (entry.processingStart - entry.startTime > 100) {
              captureMessage(`High FID detected: ${(entry.processingStart - entry.startTime).toFixed(2)}ms`, 'warning');
            }
          });
        });
        fidObserver.observe({ entryTypes: ['first-input'] });
        this.observers.push(fidObserver);

        // Monitora Cumulative Layout Shift (CLS)
        const clsObserver = new PerformanceObserver((list) => {
          let clsValue = 0;
          const entries = list.getEntries();
          entries.forEach((entry: any) => {
            if (!entry.hadRecentInput) {
              clsValue += entry.value;
            }
          });
          this.recordMetric('CLS', clsValue);

          if (clsValue > 0.1) {
            captureMessage(`High CLS detected: ${clsValue.toFixed(4)}`, 'warning');
          }
        });
        clsObserver.observe({ entryTypes: ['layout-shift'] });
        this.observers.push(clsObserver);

      } catch (error) {
        console.warn('Performance monitoring not fully supported:', error);
      }
    }
  }

  public recordMetric(name: string, value: number) {
    this.metrics.push({
      name,
      value,
      timestamp: Date.now(),
    });

    // Mantém apenas as últimas 100 métricas
    if (this.metrics.length > 100) {
      this.metrics = this.metrics.slice(-100);
    }
  }

  public getMetrics() {
    return [...this.metrics];
  }

  public getAverageMetric(name: string): number | null {
    const metrics = this.metrics.filter(m => m.name === name);
    if (metrics.length === 0) return null;

    const sum = metrics.reduce((acc, m) => acc + m.value, 0);
    return sum / metrics.length;
  }

  public reportMetrics() {
    const report = {
      LCP: this.getAverageMetric('LCP'),
      FID: this.getAverageMetric('FID'),
      CLS: this.getAverageMetric('CLS'),
      totalMetrics: this.metrics.length,
    };

    captureMessage(`Performance Report: ${JSON.stringify(report)}`, 'info');
    return report;
  }

  public destroy() {
    this.observers.forEach(observer => observer.disconnect());
    this.observers = [];
  }
}

// Instância singleton
export const performanceMonitor = new PerformanceMonitor();

// Funções utilitárias
export const measurePerformance = (name: string, fn: () => void) => {
  const start = performance.now();
  fn();
  const duration = performance.now() - start;

  performanceMonitor.recordMetric(name, duration);

  if (duration > 1000) {
    captureMessage(`Slow operation: ${name} took ${duration.toFixed(2)}ms`, 'warning');
  }

  return duration;
};

export const getWebVitals = () => {
  return {
    LCP: performanceMonitor.getAverageMetric('LCP'),
    FID: performanceMonitor.getAverageMetric('FID'),
    CLS: performanceMonitor.getAverageMetric('CLS'),
  };
};
