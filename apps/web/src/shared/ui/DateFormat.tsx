import { format } from "date-fns";
import { ja } from "date-fns/locale";

interface DateFormatProps {
	date: string;
}

export const DateFormat = (props: DateFormatProps) => {
	const date = () => new Date(props.date);

	return (
		<time datetime={date().toISOString()}>
			{format(date(), "yyyy年MM月dd日 HH:mm", { locale: ja })}
		</time>
	);
};
