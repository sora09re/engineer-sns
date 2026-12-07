import { Link } from "@tanstack/react-router";

import { buttonClass, FullScreenCenter } from "@/shared/ui";

interface CallbackErrorPageProps {
	errorDescription?: string;
}

export const CallbackErrorPage = ({ errorDescription }: CallbackErrorPageProps) => {
	return (
		<FullScreenCenter>
			<div className="flex flex-col items-center gap-4">
				<p>ログインに失敗しました。</p>
				{errorDescription && <p className="text-sm text-dimmed">{errorDescription}</p>}
				<Link to="/auth/signin" className={buttonClass({ variant: "outline" })}>
					ログインページへ戻る
				</Link>
			</div>
		</FullScreenCenter>
	);
};
