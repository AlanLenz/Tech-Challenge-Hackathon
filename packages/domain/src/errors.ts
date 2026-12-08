export class DomainError extends Error {
  public readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
}

export class ValidationError extends DomainError {
  constructor(message: string) {
    super('VALIDATION_ERROR', message);
  }
}

export class EntityNotFoundError extends DomainError {
  constructor(entity: string, id: string) {
    super('ENTITY_NOT_FOUND', `${entity} (${id}) not found.`);
  }
}

export class UnauthorizedActorError extends DomainError {
  constructor(message: string) {
    super('UNAUTHORIZED_ACTOR', message);
  }
}

export class InvalidStateTransitionError extends DomainError {
  constructor(from: string, to: string, reason?: string) {
    super(
      'INVALID_STATE_TRANSITION',
      reason
        ? `Cannot transition from ${from} to ${to}: ${reason}`
        : `Cannot transition from ${from} to ${to}.`,
    );
  }
}

export class DuplicateOperationError extends DomainError {
  constructor(message: string) {
    super('DUPLICATE_OPERATION', message);
  }
}

export class InsufficientBalanceError extends DomainError {
  constructor(available: number, required: number) {
    super(
      'INSUFFICIENT_BALANCE',
      `Insufficient available points: available=${available}, required=${required}.`,
    );
  }
}
