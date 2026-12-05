import { Data } from "effect";

export class ValidationError extends Data.TaggedError("ValidationError")<{ message: string }> {}

export class NotFoundError extends Data.TaggedError("NotFoundError")<{ message: string }> {}

export class ForbiddenError extends Data.TaggedError("ForbiddenError")<{ message: string }> {}

export class ConflictError extends Data.TaggedError("ConflictError")<{ message: string }> {}

export type ApplicationError = ValidationError | NotFoundError | ForbiddenError | ConflictError;

export const postNotFoundMessage = "投稿が見つかりません。";

export const userNotFoundMessage = "ユーザーが見つかりません。";

export const emptyPostContentMessage = "本文を入力してください。";

export const notRegisteredMessage = "新規ユーザー登録が済んでいません。";

export const alreadyRegisteredMessage = "新規ユーザー登録は済んでいます。";

export const usernameTakenMessage = "このユーザーネームはすでに使われています。";
