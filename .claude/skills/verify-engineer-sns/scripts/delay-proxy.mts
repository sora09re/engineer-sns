import net from "node:net";

const [listenPort, targetPort, oneWayMs] = process.argv.slice(2).map(Number);

const pipe = (from: net.Socket, to: net.Socket) => {
	from.on("data", (chunk) => setTimeout(() => to.writable && to.write(chunk), oneWayMs));
	from.on("end", () => setTimeout(() => to.end(), oneWayMs));
	from.on("error", () => to.destroy());
};

net
	.createServer((client) => {
		const upstream = net.connect(targetPort!, "127.0.0.1");
		pipe(client, upstream);
		pipe(upstream, client);
	})
	.listen(listenPort, "127.0.0.1");
