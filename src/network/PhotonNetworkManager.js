/**
 * NetworkManager basé sur Photon Realtime (Photon Cloud), au lieu du relay
 * WebSocket maison. Même interface publique que network/NetworkManager.js
 * (connect, on, disconnect, sendTransform, sendMonsterTransform,
 * sendWorldInit, sendStoreEvent, sendPlayerDied, sendClaimRoom,
 * sendReleaseRoom) - rien d'autre dans le code n'a besoin de changer.
 *
 * Compte requis: https://dashboard.photonengine.com/ (gratuit) -> créer une
 * app "Realtime", récupérer l'App ID.
 *
 * npm install photon-realtime
 */

import Photon from 'photon-realtime';

// IMPORTANT: ce package force en interne require("ws") (module Node) au
// chargement, peu importe l'environnement. Dans un renderer Electron avec
// nodeIntegration:false (le cas ici, bon réflexe sécurité), ça planterait.
// On restaure le WebSocket natif du navigateur (déjà présent nativement
// dans Electron/Chromium) juste après l'import.
if (typeof window !== 'undefined' && typeof WebSocket !== 'undefined') {
	Photon.PhotonPeer.setWebSocketImpl(WebSocket);
}

const LBC = Photon.LoadBalancing.LoadBalancingClient;

// Un seul event code Photon pour tout: le vrai "type" de message est dans
// le payload lui-même (comme avant avec le JSON sur WebSocket), donc tout
// le reste du code (NetworkBridge, useGame.js, etc.) ne change pas.
const EVENT_CODE = 1;

class PhotonNetworkManager {
	constructor() {
		this.client = null;
		this.id = null;
		this.isHost = false;
		this.connected = false;
		this.listeners = new Map(); // type -> Set<callback>
		this.roomName = null;
	}

	connect(appId, roomName) {
		return new Promise((resolve, reject) => {
			this.roomName = roomName;
			this.client = new LBC(Photon.ConnectionProtocol.Wss, appId, '1.0');
			const client = this.client;

			let resolved = false;

			client.onEvent = (code, content) => {
				if (code !== EVENT_CODE) return;
				this._emit(content.type, content);
			};

			client.onActorJoin = (actor) => {
				if (actor.isLocal) return;
				this._emit('player_join', { id: actor.actorNr });
			};

			client.onActorLeave = (actor) => {
				this._emit('player_leave', { id: actor.actorNr });
				// Migration de master gérée automatiquement par Photon -
				// on revérifie juste si ça nous concerne.
				this._checkHostStatus();
			};

			client.onJoinRoom = (createdByMe) => {
				this.id = client.myActor().actorNr;
				this.connected = true;
				this._checkHostStatus();

				const players = Object.keys(client.myRoomActors())
					.map(Number)
					.filter((n) => n !== this.id);

				if (resolved) return;
				resolved = true;

				if (createdByMe) {
					resolve({ id: this.id, isHost: this.isHost, players, world: null });
				} else {
					// On rejoint une partie déjà en cours: demander l'état
					// du monde au master, qui va répondre avec world_init.
					const masterNr = client.myRoomMasterActorNr();
					client.raiseEvent(
						EVENT_CODE,
						{ type: 'request_world' },
						{ targetActors: [masterNr] }
					);
					resolve({ id: this.id, isHost: this.isHost, players, world: null });
				}
			};

			client.onError = (errorCode, errorMsg) => {
				if (!resolved) {
					resolved = true;
					reject(new Error(`Photon error ${errorCode}: ${errorMsg}`));
				}
			};

			client.onStateChange = (state) => {
				if (state === LBC.State.JoinedLobby) {
					client.joinRoom(roomName, { createIfNotExists: true });
				} else if (state === LBC.State.Disconnected) {
					this.connected = false;
					this._emit('disconnected', null);
				}
			};

			// Répond aux demandes d'état du monde (seul le master doit le
			// faire - voir aussi request_world reçu via onEvent générique
			// ci-dessus, intercepté séparément pour cette réponse ciblée).
			const originalOnEvent = client.onEvent;
			client.onEvent = (code, content, actorNr) => {
				if (code === EVENT_CODE && content.type === 'request_world') {
					if (this.isHost) {
						this._emit('world_request_received', { actorNr });
					}
					return;
				}
				originalOnEvent(code, content, actorNr);
			};

			client.connectToRegionMaster('EU');
		});
	}

	_checkHostStatus() {
		if (!this.client || !this.client.isJoinedToRoom()) return;
		const wasHost = this.isHost;
		this.isHost = this.client.myRoomMasterActorNr() === this.id;
		if (!wasHost && this.isHost) {
			this._emit('promoted_to_host', null);
		}
	}

	disconnect() {
		if (this.client) {
			this.client.disconnect();
			this.client = null;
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

	_send(typeData, targetActors) {
		if (!this.client || !this.client.isJoinedToRoom()) return;
		const options = targetActors ? { targetActors } : {};
		this.client.raiseEvent(EVENT_CODE, typeData, options);
	}

	// --- API haut niveau, identique à network/NetworkManager.js ---

	sendWorldInit(seedData, targetActorNr) {
		this._send(
			{ type: 'world_init', world: { seedData } },
			targetActorNr ? [targetActorNr] : undefined
		);
	}

	sendTransform(transform) {
		this._send({ type: 'transform', ...transform });
	}

	sendMonsterTransform(transform) {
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

const photonNetworkManager = new PhotonNetworkManager();
export default photonNetworkManager;
