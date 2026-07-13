import { create } from 'zustand';
import networkManager from '../network/NetworkManager';

const useNetwork = create((set, get) => ({
	isMultiplayer: false,
	isConnected: false,
	isHost: false,
	localId: null,
	remotePlayers: {}, // id -> { x, y, z, ry, room, isRunning, isCrouching, isHidden, name }

	connect: async (ip, port) => {
		const welcome = await networkManager.connect(ip, port);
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
				return { remotePlayers: next };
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
		});
	},

	// Seed reçu à la connexion si une partie est déjà en cours (voir NetworkBridge)
	pendingWorld: null,
	clearPendingWorld: () => set({ pendingWorld: null }),
}));

export default useNetwork;
