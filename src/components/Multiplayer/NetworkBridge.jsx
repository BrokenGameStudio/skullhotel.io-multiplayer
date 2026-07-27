import { useEffect } from 'react';
import useGame from '../../hooks/useGame';
import useMonster from '../../hooks/useMonster';
import useDoor from '../../hooks/useDoor';
import useInterface from '../../hooks/useInterface';
import useNetwork from '../../hooks/useNetwork';
import networkManager from '../../network/NetworkManager';

/**
 * A monter UNE FOIS, tout en haut de l'app (dans AppCanvas). Ne rend rien,
 * s'occupe uniquement de brancher les messages réseau entrants sur les
 * stores locaux (useGame / useMonster) avec fromNetwork=true pour ne pas
 * re-broadcast en boucle.
 */
export default function NetworkBridge() {
	const pendingWorld = useNetwork((state) => state.pendingWorld);
	const clearPendingWorld = useNetwork((state) => state.clearPendingWorld);

	// Applique un seed déjà en cours reçu à la connexion (rejoindre une partie en route)
	useEffect(() => {
		if (pendingWorld?.seedData) {
			useGame.getState().setSeedData(pendingWorld.seedData, true);
			clearPendingWorld();
		}
	}, [pendingWorld, clearPendingWorld]);

	// Seed broadcasté par l'hôte (nouvelle partie / reset)
	useEffect(() => {
		return networkManager.on('world_init', (msg) => {
			if (msg.world?.seedData) {
				useGame.getState().setSeedData(msg.world.seedData, true);
			}
		});
	}, []);

	// Events de store génériques (radios, tv, raids, inscriptions, tâches,
	// objectifs, restart, portes, tiroirs, rideaux, poignées,
	// interfaceObjectives = état visuel lits/bouteilles/tâches)
	useEffect(() => {
		return networkManager.on('store_event', (msg) => {
			const gameStore = useGame.getState();
			const monsterStore = useMonster.getState();
			const doorStore = useDoor.getState();
			const interfaceStore = useInterface.getState();

			if (typeof gameStore[msg.action] === 'function') {
				gameStore[msg.action](...msg.args, true);
			} else if (typeof monsterStore[msg.action] === 'function') {
				monsterStore[msg.action](...msg.args, true);
			} else if (typeof doorStore[msg.action] === 'function') {
				doorStore[msg.action](...msg.args, true);
			} else if (typeof interfaceStore[msg.action] === 'function') {
				interfaceStore[msg.action](...msg.args, true);
			}
		});
	}, []);

	// Un client est mort de son côté (scare local non-hôte, voir
	// TriggersConditions.jsx). Seul l'hôte agit dessus, et propage la mort
	// partagée à tout le monde via setOpenDeathScreen (qui broadcast déjà
	// automatiquement puisqu'appelé côté hôte).
	useEffect(() => {
		return networkManager.on('player_died', () => {
			if (useNetwork.getState().isHost) {
				useGame.getState().setOpenDeathScreen(true);
			}
		});
	}, []);

	// Un joueur qui rejoint une partie déjà en cours demande l'état actuel
	// du monde (seed) - seul l'hôte y répond, ciblé vers ce joueur
	// uniquement. (Spécifique à Photon - le relay WebSocket maison gérait
	// déjà ça côté serveur via son "worldState" mis en cache.)
	useEffect(() => {
		return networkManager.on('world_request_received', ({ actorNr }) => {
			if (useNetwork.getState().isHost) {
				const seedData = useGame.getState().seedData;
				networkManager.sendWorldInit(seedData, actorNr);
			}
		});
	}, []);

	return null;
}
