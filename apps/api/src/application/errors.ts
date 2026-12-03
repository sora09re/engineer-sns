export class ApplicationError extends Error {}

export class ValidationError extends ApplicationError {}

export class NotFoundError extends ApplicationError {}

export class ForbiddenError extends ApplicationError {}

export class ConflictError extends ApplicationError {}

export const alreadyRegisteredMessage = "新規ユーザー登録は済んでいます。";

export const usernameTakenMessage = "このユーザーネームはすでに使われています。";
