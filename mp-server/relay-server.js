const { WebSocketServer } = require('ws');
const PORT = parseInt(process.argv[2] || '7770', 10);
const wss = new WebSocketServer({ port: PORT });
const clients = new Map();
let hostId = null;
let worldState = null;
let nextId = 1;
function send(ws, obj) { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj)); }
function broadcast(obj, exceptId = null) {
	const payload = JSON.stringify(obj);
	for (const [id, ws] of clients) { if (id !== exceptId && ws.readyState === ws.OPEN) ws.send(payload); }
}
wss.on('connection', (ws) => {
	const id = nextId++;
	clients.set(id, ws);
	const isHost = hostId === null;
	if (isHost) hostId = id;
	console.log(`[+] Client ${id} connecté${isHost ? ' (HOST)' : ''}`);
	send(ws, { type: 'welcome', id, isHost, players: [...clients.keys()].filter((o) => o !== id), world: worldState });
	if (!isHost) broadcast({ type: 'player_join', id }, id);
	ws.on('message', (raw) => {
		let msg;
		try { msg = JSON.parse(raw); } catch (e) { return; }
		switch (msg.type) {
			case 'world_init':
				if (id === hostId) { worldState = msg.world; broadcast({ type: 'world_init', world: worldState }, id); }
				break;
			default:
				broadcast({ ...msg, id }, id);
		}
	});
	ws.on('close', () => {
		clients.delete(id);
		console.log(`[-] Client ${id} déconnecté`);
		broadcast({ type: 'player_leave', id });
		if (id === hostId) {
			const remaining = [...clients.keys()];
			hostId = remaining.length ? remaining[0] : null;
			if (hostId) { send(clients.get(hostId), { type: 'promoted_to_host' }); console.log(`[*] Client ${hostId} promu HOST`); }
			else worldState = null;
		}
	});
});
console.log(`Skull Hotel MP relay en écoute sur le port ${PORT}`);
