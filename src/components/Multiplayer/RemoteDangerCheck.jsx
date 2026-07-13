import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import useMonster from '../../hooks/useMonster';
import useNetwork from '../../hooks/useNetwork';

// Distance à laquelle le monstre attrape un joueur (même valeur que
// ATTACK_DISTANCE dans useMonsterLogic.js). Légèrement plus permissive
// pour compenser le lag réseau/l'interpolation de position.
const DANGER_DISTANCE = 2.2;
// Il faut rester en danger ce temps-là avant d'être attrapé (évite un
// kill instantané à cause d'un pic de lag ou d'un aller-retour rapide).
const DANGER_HOLD_TIME = 0.6; // secondes

// Etats du monstre où il est réellement une menace active (noms réels
// utilisés par useMonsterLogic.js - pas 'hidden', qui est l'état inactif).
const DANGEROUS_STATES = ['run', 'hiding'];

/**
 * TriggersConditions.jsx (scares scriptés, cachettes) est maintenant
 * host-only et basé sur SA propre pièce/caméra - un joueur distant qui se
 * fait piéger dans SA pièce à lui, pendant que l'hôte est ailleurs, n'a
 * aucun moyen d'être détecté par cette logique.
 *
 * Ce composant ne remplace pas ce système (trop gros, trop basé sur le
 * raycasting précis pour être répliqué de façon fiable avec juste une
 * position réseau). Il ajoute un filet de sécurité plus simple, basé
 * uniquement sur la distance réelle au monstre (déjà synchronisée) et sur
 * isHidden (déjà broadcast) : si un joueur distant reste trop près du
 * monstre sans être caché pendant que celui-ci est agressif, il se fait
 * attraper. Moins fin que le vrai système (pas de notion de "regarder au
 * bon endroit"), mais ça couvre le cas principal: se faire choper.
 */
export default function RemoteDangerCheck() {
	const dangerTimers = useRef({}); // id -> secondes cumulées en danger

	useFrame((_, delta) => {
		const net = useNetwork.getState();
		if (!net.isMultiplayer || !net.isHost) return;

		const monster = useMonster.getState();
		if (!DANGEROUS_STATES.includes(monster.monsterState)) {
			dangerTimers.current = {};
			return;
		}

		const [mx, my, mz] = monster.monsterPosition;
		const remotePlayers = net.remotePlayers;

		for (const id in remotePlayers) {
			const p = remotePlayers[id];
			if (!p || p.x === undefined) continue;

			if (p.isHidden) {
				dangerTimers.current[id] = 0;
				continue;
			}

			const dx = p.x - mx;
			const dy = (p.y ?? 0) - my;
			const dz = p.z - mz;
			const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

			if (distance <= DANGER_DISTANCE) {
				dangerTimers.current[id] = (dangerTimers.current[id] || 0) + delta;
				if (dangerTimers.current[id] >= DANGER_HOLD_TIME) {
					// Déclenche l'attaque - broadcast automatiquement via
					// playAnimation/setMonsterState (voir useMonster.js).
					// L'écran de mort suit via Animations.jsx sur tous les
					// clients (mort partagée, limite connue).
					monster.setMonsterState('run');
					monster.playAnimation('Attack');
					dangerTimers.current[id] = 0;
				}
			} else {
				dangerTimers.current[id] = 0;
			}
		}
	});

	return null;
}
