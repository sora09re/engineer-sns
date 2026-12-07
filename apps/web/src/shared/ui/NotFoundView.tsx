import { Link } from "@tanstack/react-router";

import { buttonClass } from "./Button";
import { FullScreenCenter } from "./FullScreenCenter";

export const NotFoundView = () => {
	return (
		<FullScreenCenter>
			<div className="flex flex-col items-center gap-4">
				<p>ページが見つかりません。</p>
				<Link to="/" className={buttonClass({ variant: "outline" })}>
					ホームへ戻る
				</Link>
			</div>
		</FullScreenCenter>
	);
};
