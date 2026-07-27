// Test minimal de connexion Photon - lance avec: node test-photon.js TON_APP_ID
const Photon = require('photon-realtime');

const appId = process.argv[2];
if (!appId) {
	console.error('Usage: node test-photon.js TON_APP_ID');
	process.exit(1);
}

const LBC = Photon.LoadBalancing.LoadBalancingClient;
const lbc = new LBC(Photon.ConnectionProtocol.Wss, appId, '1.0');

// Le port par défaut (19093) est parfois bloqué par les box/pare-feu.
// On force le 443 (HTTPS standard, quasi jamais bloqué).
lbc.setNameServerAddress('ns.photonengine.io:443');

lbc.onStateChange = function (state) {
	console.log('State:', LBC.StateToName(state));
	if (state === LBC.State.JoinedLobby) {
		console.log('✅ Connecté avec succès à Photon !');
		process.exit(0);
	}
};

lbc.onError = function (errorCode, errorMsg) {
	console.error('❌ Erreur:', errorCode, errorMsg);
	process.exit(1);
};

console.log('Connexion à Photon avec App ID:', appId);
lbc.connectToRegionMaster('EU');

setTimeout(() => {
	console.error('❌ Timeout après 10s, aucune réponse du serveur.');
	process.exit(1);
}, 10000);
