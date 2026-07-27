import { useState } from 'react';
import useNetwork from '../../hooks/useNetwork';

export default function MultiplayerMenu({ onClose }) {
	const [appId, setAppId] = useState(
		localStorage.getItem('photonAppId') || ''
	);
	const [roomName, setRoomName] = useState('skullhotel-room');
	const [error, setError] = useState(null);
	const [connecting, setConnecting] = useState(false);
	const connect = useNetwork((state) => state.connect);
	const isConnected = useNetwork((state) => state.isConnected);
	const isHost = useNetwork((state) => state.isHost);

	const handleConnect = async () => {
		setError(null);
		if (!appId.trim()) {
			setError("Il faut ton App ID Photon (dashboard.photonengine.com)");
			return;
		}
		setConnecting(true);
		try {
			localStorage.setItem('photonAppId', appId.trim());
			await connect(appId.trim(), roomName.trim() || 'skullhotel-room');
			onClose?.();
		} catch (e) {
			setError(
				`Connexion impossible: ${e.message || 'vérifie ton App ID'}`
			);
		} finally {
			setConnecting(false);
		}
	};

	if (isConnected) {
		return (
			<div style={styles.overlay}>
				<div style={styles.box}>
					<p>Connecté {isHost ? '(HOST)' : '(client)'}</p>
					<p style={{ fontSize: '0.85rem', opacity: 0.7 }}>
						Salon: {roomName}
					</p>
					<button onClick={onClose}>Fermer</button>
				</div>
			</div>
		);
	}

	return (
		<div style={styles.overlay}>
			<div style={styles.box}>
				<h2>Multijoueur (Photon)</h2>
				<p style={{ fontSize: '0.85rem', opacity: 0.8 }}>
					Crée une app "Realtime" gratuite sur{' '}
					<a
						href="https://dashboard.photonengine.com/"
						target="_blank"
						rel="noreferrer"
						style={{ color: '#8ab4f8' }}
					>
						dashboard.photonengine.com
					</a>
					, récupère ton App ID. Donne le même App ID + nom de salon à
					tes amis pour jouer ensemble - le premier connecté au salon
					devient l'hôte.
				</p>
				<label>
					App ID Photon
					<input
						value={appId}
						onChange={(e) => setAppId(e.target.value)}
						placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
					/>
				</label>
				<label>
					Nom du salon
					<input
						value={roomName}
						onChange={(e) => setRoomName(e.target.value)}
					/>
				</label>
				{error && <p style={{ color: '#ff6b6b' }}>{error}</p>}
				<button onClick={handleConnect} disabled={connecting}>
					{connecting ? 'Connexion...' : 'Se connecter'}
				</button>
				<button onClick={onClose}>Annuler</button>
			</div>
		</div>
	);
}

const styles = {
	overlay: {
		position: 'fixed',
		inset: 0,
		background: 'rgba(0,0,0,0.8)',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		zIndex: 1000,
	},
	box: {
		background: '#1a1a1a',
		color: 'white',
		padding: '2rem',
		borderRadius: '8px',
		display: 'flex',
		flexDirection: 'column',
		gap: '0.75rem',
		minWidth: '320px',
	},
};
