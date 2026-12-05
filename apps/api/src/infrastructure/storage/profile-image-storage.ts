import { Effect } from "effect";
import { z } from "zod";

import type { ProfileImageStorage } from "../../application/ports";

const BUCKET = "profile_image";

const signedUploadSchema = z.object({ url: z.string() });

export type StorageConfig = {
	url: string;
	secretKey: string;
};

export const createProfileImageStorage = ({
	url,
	secretKey,
}: StorageConfig): ProfileImageStorage => {
	const storageUrl = `${url}/storage/v1`;
	const publicPrefix = `${storageUrl}/object/public/${BUCKET}/`;
	return {
		isPublicUrl: (value) => {
			return URL.canParse(value) && new URL(value).href.startsWith(publicPrefix);
		},
		createUploadTarget: (path) => {
			return Effect.promise(async () => {
				const response = await fetch(`${storageUrl}/object/upload/sign/${BUCKET}/${path}`, {
					method: "POST",
					headers: { apikey: secretKey, Authorization: `Bearer ${secretKey}` },
				});
				if (!response.ok) {
					throw new Error(
						`署名付きのアップロード URL を発行できません（${response.status}）: ${await response.text()}`,
					);
				}
				const body = signedUploadSchema.parse(await response.json());
				return {
					uploadUrl: `${storageUrl}${body.url}`,
					publicUrl: `${publicPrefix}${path}`,
				};
			});
		},
	};
};
