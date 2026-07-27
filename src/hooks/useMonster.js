import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import useNetwork from './useNetwork';
import networkManager from '../network/NetworkManager';

// L'hôte fait autorité pour la poursuite active (useMonsterLogic.js). Pour
// les scares locaux (TriggersConditions.jsx), c'est celui qui a revendiqué
// la pièce (roomClaims) qui fait autorité et doit broadcaster - sinon
// l'autre joueur, s'il est dans la même pièce et en train de suivre au
// lieu de simuler localement, ne recevrait jamais rien.
const broadcastIfAuthoritative = (action, args, fromNetwork) => {
	if (!fromNetwork) {
		const net = useNetwork.getState();
		if (!net.isMultiplayer) return;
		const iHoldAnyClaim = Object.values(net.roomClaims || {}).includes(
			net.localId
		);
		if (net.isHost || iHoldAnyClaim) {
			networkManager.sendStoreEvent(action, args);
		}
	}
};

const useMonsterStore = create(
	subscribeWithSelector((set) => ({
		monsterState: 'hidden',
		setMonsterState: (name, fromNetwork = false) => {
			broadcastIfAuthoritative('setMonsterState', [name], fromNetwork);
			set(() => ({
				monsterState: name,
				positionAuthority: fromNetwork ? 'network' : 'local',
			}));
		},

		// Position
		// Qui a la main sur la position du monstre en ce moment précis:
		// 'network' = broadcast reçu de l'hôte (poursuite active le
		// ciblant), 'local' = sa propre logique locale (scare dans sa
		// pièce, voir TriggersConditions.jsx). Nécessaire car les DEUX
		// utilisent les mêmes noms d'état ('run'/'hiding'), impossible de
		// deviner la source sans ce flag explicite.
		positionAuthority: 'local',

		monsterPosition: [0, 10, 0],
		setMonsterPosition: (position, fromNetwork = false) => {
			broadcastIfAuthoritative('setMonsterPosition', [position], fromNetwork);
			set(() => ({
				monsterPosition: position,
				positionAuthority: fromNetwork ? 'network' : 'local',
			}));
		},
		monsterRotation: [0, 0, 0],
		setMonsterRotation: (rotation) =>
			set(() => ({ monsterRotation: rotation })),

		// Animation
		animationName: 'Idle',
		playAnimation: (name, fromNetwork = false) => {
			broadcastIfAuthoritative('playAnimation', [name], fromNetwork);
			set(() => ({ animationName: name }));
		},
		animationSpeed: 1,
		setAnimationSpeed: (speed) => set(() => ({ animationSpeed: speed })),
		animationMixSpeed: 5,
		setAnimationMixSpeed: (mixSpeed) =>
			set(() => ({ animationMixSpeed: mixSpeed })),
		useSmoothDeskTransition: false,
		setUseSmoothDeskTransition: (value) =>
			set(() => ({ useSmoothDeskTransition: value })),

		isAttacking: false,
		setIsAttacking: (isAttacking, fromNetwork = false) => {
			broadcastIfAuthoritative('setIsAttacking', [isAttacking], fromNetwork);
			set(() => ({ isAttacking }));
		},

		restart: () => {
			set(() => ({
				monsterState: 'hidden',
				monsterPosition: [0, 10, 0],
				monsterRotation: [0, 0, 0],
				isAttacking: false,
				animationName: 'Idle',
				animationSpeed: 1,
				animationMixSpeed: 5,
				useSmoothDeskTransition: false,
			}));
		},

		targetPosition: null,
		setTargetPosition: (position) => set({ targetPosition: position }),
	}))
);

export default useMonsterStore;
