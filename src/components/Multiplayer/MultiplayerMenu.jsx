import { useState } from 'react';
import useNetwork from '../../hooks/useNetwork';

export default function MultiplayerMenu({ onClose }) {
	const [ip, setIp] = useState('127.0.0.1');
	const [port, setPort] = useState('7770');
	const [error, setError] = useState(null);
	const connect = useNetwork((state) => state.connect);
	const isConnected = useNetwork((state) => state.isConnected);
	const isHost = useNetwork((state) => state.isHost);

	const handleConnect = async () => {
		setError(null);
		try {
			await connect(ip, parseInt(port, 10));
			onClose?.();
		} catch (e) {
			setError("Connexion impossible. Vérifie l'IP/port et que le serveur tourne.");
		}
	};

	if (isConnected) {
		return (
			<div style={styles.overlay}>
				<div style={styles.box}>
					<p>Connecté {isHost ? '(HOST)' : '(client)'}</p>
					<button onClick={onClose}>Fermer</button>
				</div>
			</div>
		);
	}

	return (
		<div style={styles.overlay}>
			<div style={styles.box}>
				<h2>Multijoueur</h2>
				<p>
					L'hôte doit lancer <code>node relay-server.js</code> et donner son
					IP locale aux autres joueurs.
				</p>
				<label>
					IP hôte
					<input value={ip} onChange={(e) => setIp(e.target.value)} />
				</label>
				<label>
					Port
					<input value={port} onChange={(e) => setPort(e.target.value)} />
				</label>
				{error && <p style={{ color: '#ff6b6b' }}>{error}</p>}
				<button onClick={handleConnect}>Se connecter</button>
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
