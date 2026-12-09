import EventEmitter from 'events';

export enum EventType {
  PROJECT_STATUS_CHANGED = 'project:status_changed',
  TASK_STATUS_CHANGED = 'task:status_changed',
  TASK_COMPLETED = 'task:completed',
  PROJECT_COMPLETED = 'project:completed',
  TASK_CREATED = 'task:created',
  PROJECT_CREATED = 'project:created',
  TASK_BLOCKED = 'task:blocked',
  CLIENT_INACTIVE = 'client:inactive',
}

export interface EventPayload {
  type: EventType;
  data: {
    id: string;
    companyId: string;
    projectId?: string;
    oldStatus?: string;
    newStatus?: string;
    oldProgress?: number;
    newProgress?: number;
  };
}

export class AppEventBus extends EventEmitter {
  emitEvent(payload: EventPayload) {
    this.emit(payload.type, payload);
  }

  onEvent(type: EventType, listener: (payload: EventPayload) => void) {
    this.on(type, listener);
  }

  onceEvent(type: EventType, listener: (payload: EventPayload) => void) {
    this.once(type, listener);
  }
}

export const eventBus = new AppEventBus();

// Listeners globais iniciais (extensível)
eventBus.on(EventType.TASK_COMPLETED, (payload) => {
  console.log(`[AUTO] Task ${payload.data.id} completed in project ${payload.data.projectId}`);
});

eventBus.on(EventType.PROJECT_STATUS_CHANGED, (payload) => {
  console.log(`[AUTO] Project ${payload.data.id} status: ${payload.data.oldStatus} → ${payload.data.newStatus}`);
});

