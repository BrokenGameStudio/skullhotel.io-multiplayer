/**
 * NetworkManager - gère la connexion WebSocket au relay server.
 * Singleton simple, utilisé via useNetwork.js (store zustand) pour l'état React.
 */

class NetworkManager {
	constructor() {
		this.ws = null;
		this.id = null;
		this.isHost = false;
		this.listeners = new Map(); // type -> Set<callback>
		this.connected = false;
	}

	connect(ip, port = 7770) {
		return new Promise((resolve, reject) => {
			const url = `ws://${ip}:${port}`;
			this.ws = new WebSocket(url);

			this.ws.onopen = () => {
				this.connected = true;
			};

			this.ws.onmessage = (event) => {
				let msg;
				try {
					msg = JSON.parse(event.data);
				} catch (e) {
					return;
				}

				if (msg.type === 'welcome') {
					this.id = msg.id;
					this.isHost = msg.isHost;
					resolve(msg);
				}

				this._emit(msg.type, msg);
			};

			this.ws.onerror = (err) => {
				if (!this.connected) reject(err);
				this._emit('error', err);
			};

			this.ws.onclose = () => {
				this.connected = false;
				this._emit('disconnected', null);
			};
		});
	}

	disconnect() {
		if (this.ws) {
			this.ws.close();
			this.ws = null;
		}
		this.connected = false;
		this.id = null;
		this.isHost = false;
	}

	on(type, callback) {
		if (!this.listeners.has(type)) this.listeners.set(type, new Set());
		this.listeners.get(type).add(callback);
		return () => this.listeners.get(type)?.delete(callback);
	}

	_emit(type, payload) {
		this.listeners.get(type)?.forEach((cb) => cb(payload));
	}

	_send(obj) {
		if (this.ws && this.ws.readyState === WebSocket.OPEN) {
			this.ws.send(JSON.stringify(obj));
		}
	}

	// --- API haut niveau utilisée par le jeu ---

	sendWorldInit(seedData) {
		if (!this.isHost) return;
		this._send({ type: 'world_init', world: { seedData } });
	}

	sendTransform(transform) {
		// transform: { x, y, z, ry, room, isRunning, isCrouching, isHidden }
		this._send({ type: 'transform', ...transform });
	}

	sendMonsterTransform(transform) {
		// Le contrôle d'autorité (hôte OU joueur ayant revendiqué une pièce)
		// se fait côté appelant (MonsterNetworkSync.jsx), pas ici.
		this._send({ type: 'monster_transform', ...transform });
	}

	sendStoreEvent(action, args = []) {
		this._send({ type: 'store_event', action, args });
	}

	sendPlayerDied() {
		this._send({ type: 'player_died' });
	}

	sendClaimRoom(room, claimantId) {
		this._send({ type: 'claim_room', room, claimantId });
	}

	sendReleaseRoom(room) {
		this._send({ type: 'release_room', room });
	}
}

const networkManager = new NetworkManager();
export default networkManager;
