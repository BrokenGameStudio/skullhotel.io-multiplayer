import { create } from 'zustand';
import networkManager from '../network/PhotonNetworkManager';

const useNetwork = create((set, get) => ({
	isMultiplayer: false,
	isConnected: false,
	isHost: false,
	localId: null,
	remotePlayers: {}, // id -> { x, y, z, ry, room, isRunning, isCrouching, isHidden, name }

	// Revendication de pièce: quand un joueur déclenche un scare local dans
	// sa pièce (TriggersConditions.jsx), il la "réserve" pour que l'autre
	// joueur, s'il est dans la MÊME pièce, ne fasse pas tourner sa propre
	// simulation en parallèle (ce qui causait la désynchro: chacun voyait
	// un résultat différent, et le premier qui "gagnait la course"
	// écrasait l'autre pour tout le monde).
	roomClaims: {}, // room -> clientId
	claimRoom: (room) => {
		const { localId, roomClaims } = get();
		if (roomClaims[room] === localId) return;
		set((state) => ({
			roomClaims: { ...state.roomClaims, [room]: localId },
		}));
		networkManager.sendClaimRoom(room, localId);
	},
	releaseRoom: (room) => {
		const { localId, roomClaims } = get();
		if (roomClaims[room] !== localId) return;
		set((state) => {
			const next = { ...state.roomClaims };
			delete next[room];
			return { roomClaims: next };
		});
		networkManager.sendReleaseRoom(room);
	},

	connect: async (appId, roomName) => {
		const welcome = await networkManager.connect(appId, roomName);
		set({
			isMultiplayer: true,
			isConnected: true,
			isHost: welcome.isHost,
			localId: welcome.id,
			pendingWorld: welcome.world || null,
		});

		networkManager.on('player_join', (msg) => {
			set((state) => ({
				remotePlayers: { ...state.remotePlayers, [msg.id]: {} },
			}));
		});

		networkManager.on('player_leave', (msg) => {
			set((state) => {
				const next = { ...state.remotePlayers };
				delete next[msg.id];
				const nextClaims = { ...state.roomClaims };
				for (const room in nextClaims) {
					if (nextClaims[room] === msg.id) delete nextClaims[room];
				}
				return { remotePlayers: next, roomClaims: nextClaims };
			});
		});

		networkManager.on('transform', (msg) => {
			set((state) => ({
				remotePlayers: {
					...state.remotePlayers,
					[msg.id]: {
						x: msg.x,
						y: msg.y,
						z: msg.z,
						ry: msg.ry,
						room: msg.room,
						isRunning: msg.isRunning,
						isCrouching: msg.isCrouching,
						isHidden: msg.isHidden,
					},
				},
			}));
		});

		networkManager.on('claim_room', (msg) => {
			set((state) => ({
				roomClaims: { ...state.roomClaims, [msg.room]: msg.claimantId },
			}));
		});

		networkManager.on('release_room', (msg) => {
			set((state) => {
				const next = { ...state.roomClaims };
				delete next[msg.room];
				return { roomClaims: next };
			});
		});

		networkManager.on('promoted_to_host', () => {
			set({ isHost: true });
		});

		networkManager.on('disconnected', () => {
			set({
				isMultiplayer: false,
				isConnected: false,
				isHost: false,
				localId: null,
				remotePlayers: {},
				roomClaims: {},
			});
		});
	},

	disconnect: () => {
		networkManager.disconnect();
		set({
			isMultiplayer: false,
			isConnected: false,
			isHost: false,
			localId: null,
			remotePlayers: {},
			roomClaims: {},
		});
	},

	// Seed reçu à la connexion si une partie est déjà en cours (voir NetworkBridge)
	pendingWorld: null,
	clearPendingWorld: () => set({ pendingWorld: null }),
}));

export default useNetwork;
