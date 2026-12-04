import { api, parse, type UserValues } from "@/shared/api";

export type UserValuesSubmission = {
	imageFile: File | null;
	values: UserValues;
};

const uploadProfileImage = async (file: File): Promise<string> => {
	const target = await parse(
		await api.api.me["profile-image"].$post({
			json: { contentType: file.type, size: file.size },
		}),
	);
	const response = await fetch(target.uploadUrl, {
		method: "PUT",
		headers: { "Content-Type": file.type },
		body: file,
	});
	if (!response.ok) {
		throw new Error(`画像をアップロードできませんでした（${response.status}）。`);
	}
	return target.publicUrl;
};

export const toUserValuesBody = async ({
	imageFile,
	values,
}: UserValuesSubmission): Promise<UserValues> => {
	if (!imageFile) {
		return values;
	}
	return { ...values, profileImageUrl: await uploadProfileImage(imageFile) };
};
