export type ApplicationErrorKind = "validation" | "notFound" | "forbidden" | "conflict";

export class ApplicationError extends Error {
	readonly kind: ApplicationErrorKind;

	constructor(kind: ApplicationErrorKind, message: string) {
		super(message);
		this.kind = kind;
	}
}

export const postNotFoundMessage = "投稿が見つかりません。";

export const userNotFoundMessage = "ユーザーが見つかりません。";

export const emptyPostContentMessage = "本文を入力してください。";

export const notRegisteredMessage = "新規ユーザー登録が済んでいません。";

export const alreadyRegisteredMessage = "新規ユーザー登録は済んでいます。";

export const usernameTakenMessage = "このユーザーネームはすでに使われています。";
