import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import useGameStore from '../../hooks/useGame';
import useHiding from '../../hooks/useHiding';
import useNetwork from '../../hooks/useNetwork';
import networkManager from '../../network/NetworkManager';

const SEND_RATE_HZ = 15; // ~66ms entre chaque paquet, largement suffisant pour ce jeu

/**
 * A ajouter dans Player.jsx :
 *   <NetworkSync playerPosition={playerPosition} isRunning={isRunning} isCrouchingRef={isCrouchingRef} />
 */
export default function NetworkSync({
	playerPosition,
	isRunning,
	isCrouchingRef,
}) {
	const isMultiplayer = useNetwork((state) => state.isMultiplayer);
	const playerPositionRoom = useGameStore((state) => state.playerPositionRoom);
	const playerHidden = useHiding((state) => state.isPlayerHidden);

	const lastSent = useRef(0);

	useFrame(({ camera }) => {
		if (!isMultiplayer) return;

		const now = performance.now();
		if (now - lastSent.current < 1000 / SEND_RATE_HZ) return;
		lastSent.current = now;

		networkManager.sendTransform({
			x: camera.position.x,
			y: camera.position.y,
			z: camera.position.z,
			ry: camera.rotation.y,
			room: playerPositionRoom,
			isRunning,
			isCrouching: isCrouchingRef.current,
			isHidden: playerHidden,
		});
	});

	return null;
}
