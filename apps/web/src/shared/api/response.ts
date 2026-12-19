export type JsonResponse<T = unknown> = { ok: boolean; status: number; json: () => Promise<T> };

export class ApiError extends Error {
	readonly status: number;

	constructor(status: number, message: string) {
		super(message);
		this.name = "ApiError";
		this.status = status;
	}
}

const toError = async (response: JsonResponse) => {
	const body: unknown = await response.json().catch(() => null);
	if (
		typeof body === "object" &&
		body !== null &&
		"message" in body &&
		typeof body.message === "string"
	) {
		return new ApiError(response.status, body.message);
	}
	return new Error(`API がエラーを返しました（${response.status}）。`);
};

export const parse = async <T>(response: JsonResponse<T>): Promise<T> => {
	if (!response.ok) {
		throw await toError(response);
	}
	return response.json();
};

export const ensureOk = async (response: JsonResponse): Promise<void> => {
	if (!response.ok) {
		throw await toError(response);
	}
};

export const parseOrNull = async <T>(response: JsonResponse<T>): Promise<T | null> => {
	if (response.status === 404) {
		return null;
	}
	return parse(response);
};
