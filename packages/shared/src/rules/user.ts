export const BIO_MAX_LENGTH = 160;

type UserRuleValues = {
	name?: string;
	username?: string;
	email?: string;
	bio?: string | null;
	website?: string | null;
};

const requiredFields = [
	["name", "名前"],
	["username", "ユーザーネーム"],
	["email", "メールアドレス"],
] as const;

const isHttpUrl = (value: string) => {
	try {
		const { protocol } = new URL(value);
		return protocol === "http:" || protocol === "https:";
	} catch {
		return false;
	}
};

export const findUserValuesError = (values: UserRuleValues): string | null => {
	for (const [field, label] of requiredFields) {
		const value = values[field];
		if (value !== undefined && !value.trim()) {
			return `${label}を入力してください。`;
		}
	}
	if (values.bio && values.bio.length > BIO_MAX_LENGTH) {
		return `自己紹介は${BIO_MAX_LENGTH}文字以内で入力してください。`;
	}
	const website = values.website?.trim();
	if (website && !isHttpUrl(website)) {
		return "ウェブサイトは http:// か https:// で始まる URL を入力してください。";
	}
	return null;
};
