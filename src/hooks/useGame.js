import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { seed } from '../utils/config';
import useHiding from './useHiding';
import levelData from '../components/Monster/Triggers/levelData';
import useNetwork from './useNetwork';
import networkManager from '../network/NetworkManager';

// Envoie un store_event si on est en multi ET que le changement vient
// d'une action locale (fromNetwork=false). Evite les boucles infinies
// quand on rejoue une action reçue du réseau.
const broadcastIfLocal = (action, args, fromNetwork) => {
	if (!fromNetwork && useNetwork.getState().isMultiplayer) {
		networkManager.sendStoreEvent(action, args);
	}
};

const useGameStore = create(
	subscribeWithSelector((set, get) => ({
		seedData: seed,
		deaths: 0,
		setDeaths: (state) => set(() => ({ deaths: state })),

		realDeaths: 0,
		incrementRealDeaths: () =>
			set((state) => ({ realDeaths: state.realDeaths + 1 })),

		isGameplayActive: false,
		setIsGameplayActive: (state) => set(() => ({ isGameplayActive: state })),

		gameStartTime: Date.now(),
		setGameStartTime: () => set({ gameStartTime: Date.now() }),

		gameEndTime: null,
		setGameEndTime: () => set({ gameEndTime: Date.now() }),

		disableControls: false,
		setDisableControls: (state) => set(() => ({ disableControls: state })),

		monsterAttackDisableControls: false,
		setMonsterAttackDisableControls: (state) =>
			set(() => ({ monsterAttackDisableControls: state })),

		isPlaying: false,
		setIsPlaying: (state) => set(() => ({ isPlaying: state })),

		customDeathMessage: null,
		setCustomDeathMessage: (message) => set({ customDeathMessage: message }),

		shouldRenderThreeJs: false,
		setShouldRenderThreeJs: (value) => set({ shouldRenderThreeJs: value }),

		firestoreReachable: null,
		setFirestoreReachable: (value) => set({ firestoreReachable: value }),

		setSeedData: (newSeedData, fromNetwork = false) => {
			// Seul l'hôte génère/broadcast le seed (Math.random() donnerait
			// un hôtel différent à chaque client sinon). Les clients ne font
			// qu'appliquer ce qu'ils reçoivent (fromNetwork=true).
			const net = useNetwork.getState();
			if (!fromNetwork && net.isMultiplayer && net.isHost) {
				networkManager.sendWorldInit(newSeedData);
			}
			set({ seedData: newSeedData });
		},

		isTutorialOpen: false,
		setIsTutorialOpen: (state) => set(() => ({ isTutorialOpen: state })),

		openDeathScreen: false,
		setOpenDeathScreen: (state, fromNetwork = false) => {
			// La mort locale d'un joueur (déclenchée par SA PROPRE logique
			// de scare locale, voir TriggersConditions.jsx) ne broadcast
			// jamais toute seule. Il faut le signaler explicitement, sinon
			// les autres joueurs/l'hôte n'en savent jamais rien et la partie
			// ne redémarre pas pour tout le monde.
			if (state && !fromNetwork) {
				const net = useNetwork.getState();
				if (net.isMultiplayer) {
					if (net.isHost) {
						// L'hôte est mort (ou a tué quelqu'un via sa propre
						// IA) - tout le monde doit voir l'écran de mort.
						networkManager.sendStoreEvent('setOpenDeathScreen', [true]);
					} else {
						// Un client est mort de son côté (scare local) -
						// l'hôte n'a aucun moyen de le savoir autrement.
						networkManager.sendPlayerDied();
					}
				}
			}
			set(() => ({ openDeathScreen: state }));
		},

		isEndScreen: false,
		setIsEndScreen: (state) => set(() => ({ isEndScreen: state })),

		isEndAnimationPlaying: false,
		setIsEndAnimationPlaying: (state) =>
			set(() => ({ isEndAnimationPlaying: state })),

		alternateTutorialRoom: false,
		setAlternateTutorialRoom: (state) =>
			set(() => ({ alternateTutorialRoom: state })),

		endAnimationPlaying: false,
		setEndAnimationPlaying: (state) =>
			set(() => ({ endAnimationPlaying: state })),

		// loading: true,
		loading: false,
		setLoading: (state) => set(() => ({ loading: state })),

		isMobile: false,
		setIsMobile: (value) => set({ isMobile: value }),

		deviceMode: 'keyboard',
		setDeviceMode: (mode) => set(() => ({ deviceMode: mode })),

		isLocked: false,
		setIsLocked: (locked) => set({ isLocked: locked }),

		end: false,
		setEnd: (state) => set(() => ({ end: state })),

		isFlickering: false,
		setIsFlickering: (state) => set(() => ({ isFlickering: state })),

		resetFootstepSound: true,
		setResetFootstepSound: (state) =>
			set(() => ({ resetFootstepSound: state })),

		playIntro: false,
		setPlayIntro: (value) => set({ playIntro: value }),

		introIsPlaying: false,
		setIntroIsPlaying: (value) => set({ introIsPlaying: value }),

		realPlayerPositionRoom: null,
		setRealPlayerPositionRoom: (position) =>
			set(() => ({ realPlayerPositionRoom: position })),
		playerPositionRoom: null,
		setPlayerPositionRoom: (position) =>
			set(() => ({ playerPositionRoom: position })),
		activeRadios: [],
		setActiveRadios: (radio, fromNetwork = false) =>
			set((state) => {
				broadcastIfLocal('setActiveRadios', [radio], fromNetwork);
				if (radio === null) return { activeRadios: [] };
				const newActiveRadios = [...state.activeRadios];
				const index = newActiveRadios.indexOf(radio);
				if (index !== -1) {
					newActiveRadios.splice(index, 1);
				} else {
					newActiveRadios.push(radio);
				}
				return { activeRadios: newActiveRadios };
			}),
		activeTvs: [],
		setActiveTvs: (tv, fromNetwork = false) =>
			set((state) => {
				broadcastIfLocal('setActiveTvs', [tv], fromNetwork);
				if (tv === null) return { activeTvs: [] };
				const newActiveTvs = [...state.activeTvs];
				const index = newActiveTvs.indexOf(tv);
				if (index !== -1) {
					newActiveTvs.splice(index, 1);
				} else {
					newActiveTvs.push(tv);
				}
				return { activeTvs: newActiveTvs };
			}),

		// Camera Shaking
		shakeIntensity: 0,
		setShakeIntensity: (intensity) =>
			set(() => ({ shakeIntensity: intensity })),

		// Lights
		roomLight: false,
		setRoomLight: (state) => set(() => ({ roomLight: state })),
		bathroomLight: false,
		setBathroomLight: (state) => set(() => ({ bathroomLight: state })),

		// Events
		tv: false,
		setTv: (state) => set(() => ({ tv: state })),
		radio: false,
		setRadio: (state) => set(() => ({ radio: state })),

		// Raid state tracking
		activeRaids: [],
		setActiveRaid: (room, isActive, fromNetwork = false) =>
			set((state) => {
				broadcastIfLocal('setActiveRaid', [room, isActive], fromNetwork);
				const newActiveRaids = [...state.activeRaids];
				const index = newActiveRaids.indexOf(room);

				if (isActive && index === -1) {
					newActiveRaids.push(room);
				} else if (!isActive && index !== -1) {
					newActiveRaids.splice(index, 1);
				}

				return { activeRaids: newActiveRaids };
			}),

		// Inscriptions state tracking
		activeInscriptions: [],
		setActiveInscriptions: (room, isActive, fromNetwork = false) =>
			set((state) => {
				broadcastIfLocal(
					'setActiveInscriptions',
					[room, isActive],
					fromNetwork
				);
				const newActiveInscriptions = [...state.activeInscriptions];
				const index = newActiveInscriptions.indexOf(room);

				if (isActive && index === -1) {
					newActiveInscriptions.push(room);
				} else if (!isActive && index !== -1) {
					newActiveInscriptions.splice(index, 1);
				}

				return { activeInscriptions: newActiveInscriptions };
			}),

		// Knocking
		knockedRooms: [],
		addKnockedRoom: (room, fromNetwork = false) =>
			set((state) => {
				broadcastIfLocal('addKnockedRoom', [room], fromNetwork);
				return { knockedRooms: [...state.knockedRooms, room] };
			}),

		isListening: false,
		setIsListening: (value) => set({ isListening: value }),

		jumpScare: false,
		setJumpScare: (state) => set({ jumpScare: state }),

		mannequinHidden: true,
		setMannequinHidden: (value) => set({ mannequinHidden: value }),

		mannequinTaskStatus: null,
		setMannequinTaskStatus: (status) => set({ mannequinTaskStatus: status }),

		performanceMode: false,
		setPerformanceMode: (mode) => set({ performanceMode: mode }),

		shuffleVersion: 0,
		bumpShuffleVersion: () =>
			set((state) => ({ shuffleVersion: (state.shuffleVersion || 0) + 1 })),

		cleanedFoodRooms: {},
		setCleanedFoodRoom: (room, value = true, fromNetwork = false) =>
			set((state) => {
				broadcastIfLocal('setCleanedFoodRoom', [room, value], fromNetwork);
				return {
					cleanedFoodRooms: { ...state.cleanedFoodRooms, [room]: value },
				};
			}),
		cleanedTaskRooms: {},
		setCleanedTaskRoom: (room, value = true, fromNetwork = false) =>
			set((state) => {
				broadcastIfLocal('setCleanedTaskRoom', [room, value], fromNetwork);
				return {
					cleanedTaskRooms: { ...state.cleanedTaskRooms, [room]: value },
				};
			}),

		seenFoods: {},
		addSeenFood: (name, fromNetwork = false) => {
			broadcastIfLocal('addSeenFood', [name], fromNetwork);
			set((state) => ({ seenFoods: { ...state.seenFoods, [name]: true } }));
		},
		seenTasks: {},
		addSeenTask: (name, fromNetwork = false) => {
			broadcastIfLocal('addSeenTask', [name], fromNetwork);
			set((state) => ({ seenTasks: { ...state.seenTasks, [name]: true } }));
		},

		completedObjective: null,
		completedRoom: null,

		checkObjectiveCompletion: (objective, room, fromNetwork = false) => {
			broadcastIfLocal(
				'checkObjectiveCompletion',
				[objective, room],
				fromNetwork
			);
			set((state) => ({
				completedObjective: objective,
				completedRoom: room,
				shuffleVersion: (state.shuffleVersion || 0) + 1,
			}));
		},

		resetCompletedObjective: () => {
			set({
				completedObjective: null,
				completedRoom: null,
			});
		},

		restart: (fromNetwork = false) => {
			broadcastIfLocal('restart', [], fromNetwork);
			const state = get();
			set((prevState) => ({
				deaths: prevState.deaths + 1,
				playerPositionRoom: null,
				resetFootstepSound: true,
				cameraShakingWhenLookingAtMonster: false,
				shakeIntensity: 0,
				roomLight: false,
				bathroomLight: false,
				activeRadios: [],
				activeTvs: [],
				activeRaids: [],
				activeInscriptions: [],
				playIntro: false,
				knockedRooms: [],
				jumpScare: false,
				seedData: seed,
				customDeathMessage: null,
				disableControls: false,
				monsterAttackDisableControls: false,
				completedObjective: null,
				completedRoom: null,
				endAnimationPlaying: false,
				gameEndTime: null,
				shuffleVersion: 0,
				cleanedFoodRooms: {},
				cleanedTaskRooms: {},
				seenFoods: {},
				seenTasks: {},
			}));

			useHiding.getState().restart();
		},

		resetTutorial: () => {
			set(() => ({
				alternateTutorialRoom: false,
				isListening: false,
				playIntro: false,
				mannequinHidden: true,
				mannequinTaskStatus: null,
			}));
		},

		isRunning: false,
		setIsRunning: (value) => set({ isRunning: value }),

		mobileClick: false,
		setMobileClick: (value) => set({ mobileClick: value }),

		releaseMobileClick: false,
		setReleaseMobileClick: (value) => set({ releaseMobileClick: value }),

		isCameraLocked: false,
		setCameraLocked: (state) => set(() => ({ isCameraLocked: state })),

		isCrouchLocked: false,
		setIsCrouchLocked: (value) => set({ isCrouchLocked: value }),

		temporaryDisableMouseLook: false,
		setTemporaryDisableMouseLook: (value) =>
			set({ temporaryDisableMouseLook: value }),

		// Initialize seenLevels from localStorage
		seenLevels: (() => {
			try {
				const stored = localStorage.getItem('seenLevels');
				if (stored) {
					const parsed = JSON.parse(stored);
					const seenLevelsSet = new Set(parsed);
					return seenLevelsSet;
				}
			} catch (error) {
				console.warn('Failed to load seenLevels from localStorage:', error);
			}
			return new Set();
		})(),

		addSeenLevel: (levelKey) =>
			set((state) => {
				if (levelKey.includes('_empty')) {
					return state;
				}

				const validLevelKeys = Object.keys(levelData);
				if (!validLevelKeys.includes(levelKey)) {
					return state;
				}

				const newSeenLevels = new Set(state.seenLevels);
				newSeenLevels.add(levelKey);

				localStorage.setItem(
					'seenLevels',
					JSON.stringify(Array.from(newSeenLevels))
				);

				return { seenLevels: newSeenLevels };
			}),

		resetSeenLevels: () => {
			localStorage.removeItem('seenLevels');
			set({ seenLevels: new Set() });
		},

		totalLevelTypes: Object.keys(levelData).length,
	}))
);

export default useGameStore;
