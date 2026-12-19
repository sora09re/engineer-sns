export type AccountId = string & { readonly __brand: "AccountId" };

const guid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isGuid = (value: unknown): value is string => {
	return typeof value === "string" && guid.test(value);
};

export const isAccountId = (value: unknown): value is AccountId => {
	return isGuid(value);
};
