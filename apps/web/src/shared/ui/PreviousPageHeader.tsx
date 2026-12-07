import { IconArrowLeft } from "@tabler/icons-react";

import { useGoBack } from "@/shared/lib";

export const PreviousPageHeader = () => {
	const goBack = useGoBack();

	return (
		<button
			type="button"
			className="flex w-full cursor-pointer items-center gap-3 border-b border-border p-4"
			onClick={goBack}
		>
			<IconArrowLeft size="1.5rem" />
			<span className="font-bold">戻る</span>
		</button>
	);
};
