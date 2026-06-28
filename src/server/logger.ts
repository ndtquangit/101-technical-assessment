const IS_PRODUCTION = process.env.NODE_ENV === "production";

type LogLevel = "debug" | "info" | "warn" | "error";

interface LogEntry {
  level: LogLevel;
  service: string;
  message: string;
  [key: string]: unknown;
}

function log(level: LogLevel, service: string, message: string, meta?: Record<string, unknown>): void {
  if (!IS_PRODUCTION && level === "debug") {
    // eslint-disable-next-line no-console
    console.debug({ level, service, message, ...meta });
    return;
  }

  const entry: LogEntry = { level, service, message, ...meta };

  if (IS_PRODUCTION) {
    // eslint-disable-next-line no-console
    console.log(JSON.stringify(entry));
  } else {
    const prefix = `[${level.toUpperCase()}] [${service}]`;
    if (level === "error") {
      // eslint-disable-next-line no-console
      console.error(prefix, message, meta ?? "");
    } else if (level === "warn") {
      // eslint-disable-next-line no-console
      console.warn(prefix, message, meta ?? "");
    } else {
      // eslint-disable-next-line no-console
      console.log(prefix, message, meta ?? "");
    }
  }
}

export function createLogger(service: string) {
  return {
    debug: (message: string, meta?: Record<string, unknown>) =>
      log("debug", service, message, meta),
    info: (message: string, meta?: Record<string, unknown>) =>
      log("info", service, message, meta),
    warn: (message: string, meta?: Record<string, unknown>) =>
      log("warn", service, message, meta),
    error: (message: string, meta?: Record<string, unknown>) =>
      log("error", service, message, meta),
  };
}
