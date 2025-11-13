interface ErrorLog {
  message: string;
  stack?: string;
  timestamp: string;
  userAgent: string;
  url: string;
  componentStack?: string;
}

class ErrorHandler {
  private errors: ErrorLog[] = [];
  private maxErrors = 50;

  logError(error: Error, componentStack?: string): void {
    const errorLog: ErrorLog = {
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
      componentStack
    };

    this.errors.push(errorLog);

    if (this.errors.length > this.maxErrors) {
      this.errors.shift();
    }

    console.error('Error logged:', errorLog);

    if (import.meta.env.PROD) {
      this.sendToServer(errorLog);
    }
  }

  private async sendToServer(errorLog: ErrorLog): Promise<void> {
    try {
      await fetch('/api/errors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(errorLog)
      });
    } catch (err) {
      console.error('Failed to send error to server:', err);
    }
  }

  getErrors(): ErrorLog[] {
    return [...this.errors];
  }

  clearErrors(): void {
    this.errors = [];
  }
}

export const errorHandler = new ErrorHandler();

export const handleAsyncError = async <T>(
  promise: Promise<T>,
  fallback?: T
): Promise<T | undefined> => {
  try {
    return await promise;
  } catch (error) {
    errorHandler.logError(error as Error);
    return fallback;
  }
};

export const tryCatch = <T>(
  fn: () => T,
  fallback?: T
): T | undefined => {
  try {
    return fn();
  } catch (error) {
    errorHandler.logError(error as Error);
    return fallback;
  }
};
