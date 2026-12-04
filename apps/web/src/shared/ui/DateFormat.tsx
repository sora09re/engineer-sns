import { format } from "date-fns";
import { ja } from "date-fns/locale";

interface DateFormatProps {
	date: Date | string;
}

export const DateFormat = ({ date: value }: DateFormatProps) => {
	const date = new Date(value);

	return (
		<time dateTime={date.toISOString()}>
			{format(date, "yyyy年MM月dd日 HH:mm", { locale: ja })}
		</time>
	);
};
