import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import useNetwork from './useNetwork';
import networkManager from '../network/NetworkManager';

// Seul l'hôte fait autorité sur le monstre: il broadcast ses propres
// changements d'état, les clients ne font qu'appliquer ce qu'ils reçoivent
// (voir NetworkBridge). Sur un client, useMonsterLogic ne tourne pas
// (gardé côté useMonsterBehavior), donc ces setters n'y sont jamais appelés
// localement - pas de risque de boucle réseau.
const broadcastIfHost = (action, args, fromNetwork) => {
	if (!fromNetwork) {
		const net = useNetwork.getState();
		if (net.isMultiplayer && net.isHost) {
			networkManager.sendStoreEvent(action, args);
		}
	}
};

const useMonsterStore = create(
	subscribeWithSelector((set) => ({
		monsterState: 'hidden',
		setMonsterState: (name, fromNetwork = false) => {
			broadcastIfHost('setMonsterState', [name], fromNetwork);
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
		setMonsterPosition: (position, fromNetwork = false) =>
			set(() => ({
				monsterPosition: position,
				positionAuthority: fromNetwork ? 'network' : 'local',
			})),
		monsterRotation: [0, 0, 0],
		setMonsterRotation: (rotation) =>
			set(() => ({ monsterRotation: rotation })),

		// Animation
		animationName: 'Idle',
		playAnimation: (name, fromNetwork = false) => {
			broadcastIfHost('playAnimation', [name], fromNetwork);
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
			broadcastIfHost('setIsAttacking', [isAttacking], fromNetwork);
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
