import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import useNetwork from '../../hooks/useNetwork';

function RemotePlayer({ id, data }) {
	const groupRef = useRef();
	const targetPos = useRef(new THREE.Vector3());
	const targetRotY = useRef(0);

	useFrame((_, delta) => {
		if (!groupRef.current || !data) return;

		targetPos.current.set(data.x ?? 0, (data.y ?? 0) - 0.9, data.z ?? 0);
		targetRotY.current = data.ry ?? 0;

		// Interpolation simple pour lisser le mouvement entre deux paquets réseau
		groupRef.current.position.lerp(targetPos.current, Math.min(delta * 10, 1));
		groupRef.current.rotation.y +=
			(targetRotY.current - groupRef.current.rotation.y) *
			Math.min(delta * 10, 1);
	});

	if (!data) return null;

	return (
		<group ref={groupRef}>
			{/* Corps temporaire - à remplacer par un vrai modèle plus tard */}
			<mesh position={[0, 0.9, 0]} visible={!data.isHidden}>
				<capsuleGeometry args={[0.3, 1.2, 4, 8]} />
				<meshStandardMaterial
					color={data.isRunning ? '#c94b4b' : '#4b7ec9'}
					transparent
					opacity={data.isHidden ? 0.15 : 1}
				/>
			</mesh>
			<Text
				position={[0, 2, 0]}
				fontSize={0.15}
				color="white"
				anchorX="center"
				anchorY="middle"
			>
				{data.name || `Joueur ${id}`}
			</Text>
		</group>
	);
}

export default function RemotePlayers() {
	const remotePlayers = useNetwork((state) => state.remotePlayers);

	return (
		<>
			{Object.entries(remotePlayers).map(([id, data]) => (
				<RemotePlayer key={id} id={id} data={data} />
			))}
		</>
	);
}
