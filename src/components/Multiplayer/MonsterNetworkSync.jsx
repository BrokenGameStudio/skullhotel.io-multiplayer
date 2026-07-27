import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useNetwork from '../../hooks/useNetwork';
import useMonster from '../../hooks/useMonster';
import networkManager from '../../network/NetworkManager';

const SEND_RATE_HZ = 20;

/**
 * Le monstre bouge en mutant directement group.current.position/rotation
 * (voir runAtCamera dans useMonsterLogic.js), pas via le store zustand.
 * Donc pour le multi, on broadcast/applique directement sur la ref,
 * en parallèle du store (qui reste synchro pour monsterState/animationName).
 *
 * A rendre en DERNIER dans <Monster> (après useMonsterBehavior()) pour que
 * son useFrame s'exécute après celui de l'IA et ait le dernier mot côté client.
 */
export default function MonsterNetworkSync({ group }) {
	const lastSent = useRef(0);
	const targetPos = useRef(new THREE.Vector3());
	const targetRot = useRef(new THREE.Euler());
	const hasReceived = useRef(false);

	useEffect(() => {
		return networkManager.on('monster_transform', (msg) => {
			targetPos.current.set(msg.x, msg.y, msg.z);
			targetRot.current.set(msg.rx || 0, msg.ry || 0, msg.rz || 0);
			hasReceived.current = true;
		});
	}, []);

	useFrame((_, delta) => {
		const net = useNetwork.getState();
		if (!net.isMultiplayer || !group.current) return;

		// Autoritaire = l'hôte (poursuite active) OU celui qui a revendiqué
		// une pièce en ce moment (scare local, voir TriggersConditions.jsx).
		// Dans les deux cas, il diffuse sa position en continu pour que
		// l'observateur (l'autre joueur, s'il est dans la même pièce) voie
		// un mouvement fluide plutôt que des sauts discrets.
		const iAmClaimant = Object.values(net.roomClaims || {}).includes(
			net.localId
		);
		const isAuthoritative = net.isHost || iAmClaimant;

		if (isAuthoritative) {
			const now = performance.now();
			if (now - lastSent.current < 1000 / SEND_RATE_HZ) return;
			lastSent.current = now;

			networkManager.sendMonsterTransform({
				x: group.current.position.x,
				y: group.current.position.y,
				z: group.current.position.z,
				rx: group.current.rotation.x,
				ry: group.current.rotation.y,
				rz: group.current.rotation.z,
			});
		} else if (
			hasReceived.current &&
			useMonster.getState().positionAuthority === 'network'
		) {
			// Interpolation légère pour lisser entre deux paquets réseau
			const lerpFactor = Math.min(delta * 12, 1);
			group.current.position.lerp(targetPos.current, lerpFactor);
			group.current.rotation.y +=
				(targetRot.current.y - group.current.rotation.y) * lerpFactor;
		}
	});

	return null;
}
